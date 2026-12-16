# /// script
# requires-python = ">=3.10"
# dependencies = ["yfinance==1.8.0"]
# ///
"""Personal FX feed. Run uv run tools/markets/quotes.py and stop with Ctrl+C.

Only the two Markets origins below may read the loopback endpoint. Prices are
the latest available one-minute closes, timestamped by Yahoo, and may lag.
"""

import atexit
import json
import math
import tempfile
import threading
import time
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


ADDRESS = ("127.0.0.1", 47865)
ORIGINS = {"https://stanleycahyono.github.io", "http://127.0.0.1:47921"}
SYMBOLS = [
    "EURUSD=X", "JPY=X", "GBPUSD=X", "EURCHF=X", "CHF=X",
    "AUDUSD=X", "SGD=X", "EURJPY=X", "CNY=X", "IDR=X",
]


def latest(frame):
    """Each series can end at a different minute, including after market close."""
    if frame is None or frame.empty or frame.index.tz is None:
        return []
    quotes = []
    for symbol in SYMBOLS:
        if ("Close", symbol) not in frame.columns:
            continue
        series = frame["Close", symbol].dropna().sort_index()
        if series.empty:
            continue
        price = float(series.iloc[-1])
        stamp = series.index[-1].timestamp()
        if math.isfinite(price) and price > 0 and 0 < stamp <= time.time() + 60:
            quotes.append({"id": symbol, "price": price, "time": round(stamp * 1000)})
    return quotes


class Feed:
    def __init__(self, download):
        self.download = download
        self.lock = threading.Lock()
        self.expires = 0
        self.quotes = []

    def read(self):
        with self.lock:
            if time.monotonic() >= self.expires:
                try:
                    # A calendar-day query can be empty around UTC midnight.
                    start = datetime.now(timezone.utc) - timedelta(hours=8)
                    self.quotes = latest(self.download(
                        SYMBOLS, start=start, interval="1m", ignore_tz=False,
                        group_by="column", auto_adjust=False, multi_level_index=True,
                        threads=4, timeout=6, progress=False,
                    ))
                except Exception as exc:
                    print(f"Yahoo Finance unavailable ({type(exc).__name__}).")
                    self.quotes = []
                # Throttle unsuccessful requests too. Never relabel an old bar.
                self.expires = time.monotonic() + 60
            return self.quotes


class Handler(BaseHTTPRequestHandler):
    def reply(self, preflight=False):
        origin = self.headers.get("Origin")
        if origin not in ORIGINS or self.headers.get("Host") != f"{ADDRESS[0]}:{ADDRESS[1]}":
            self.send_error(403)
            return
        if self.path != "/quotes":
            self.send_error(404)
            return
        if preflight:
            self.send_response(204)
            self.send_header("Access-Control-Allow-Methods", "GET")
            self.send_header("Access-Control-Allow-Private-Network", "true")
        else:
            quotes = self.server.feed.read()
            body = json.dumps({"quotes": quotes}, allow_nan=False).encode()
            self.send_response(200 if quotes else 503)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Vary", "Origin")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if not preflight:
            self.wfile.write(body)

    def do_OPTIONS(self):
        self.reply(preflight=True)

    def do_GET(self):
        self.reply()


if __name__ == "__main__":
    # Register cleanup before importing yfinance so its database handles close first.
    cache = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
    atexit.register(cache.cleanup)
    import yfinance as yf

    yf.set_tz_cache_location(cache.name)
    # Create these databases once before the four download workers compete for them.
    yf.cache.get_tz_cache().initialise()
    yf.cache.get_cookie_cache().initialise()
    with ThreadingHTTPServer(ADDRESS, Handler) as server:
        server.feed = Feed(yf.download)
        print("Personal FX feed at http://127.0.0.1:47865/quotes. Press Ctrl+C to stop.")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
