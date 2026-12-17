"""Build the Study reader's data: chapter files, figures, the manifest and its search index.
Reads study-src/*.html. Writes into <ROOT>/assets/study/. Run after restyle.py."""
import re, json, html, math, os, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/study-preview/"
OUT = os.path.join(ROOT, "assets/study/")
VER = "20261216a"

# ------------------------------------------------------------------ bond arithmetic (used by the figures and the self-check)
def price(c, y, n, f=1):
    N = int(round(n * f))
    return sum((c / f) / (1 + y / f) ** i for i in range(1, N + 1)) + 100 / (1 + y / f) ** N
def moddur(c, y, n, f=1):
    N = int(round(n * f)); P = price(c, y, n, f)
    s = sum((i / f) * (c / f) / (1 + y / f) ** (i + 1) for i in range(1, N + 1)) + n * 100 / (1 + y / f) ** (N + 1)
    return s / P

# ------------------------------------------------------------------ figures: static SVG, themed by the site's tokens
def fig(svg, cap, desc, w=440):
    return (f'<figure class="fig"><div class="fig-box" style="--figw:{w}px">{svg}</div>'
            f'<figcaption>{cap}</figcaption>'
            f'<details class="figdesc"><summary>Text description</summary><p>{desc}</p></details></figure>')

def fig_timeline():
    W, H = 440, 232; ax = 150; x0, x1, x2 = 62, 226, 390
    s = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Timeline of the two payments of a two-year 4% bond and what each is worth today">']
    s.append(f'<line class="ax" x1="40" y1="{ax}" x2="{W-22}" y2="{ax}"/>')
    for x, lab in ((x0, "Today"), (x1, "Year 1"), (x2, "Year 2")):
        s.append(f'<line class="ax" x1="{x}" y1="{ax-4}" x2="{x}" y2="{ax+4}"/><text class="mu" x="{x}" y="{ax+21}" text-anchor="middle">{lab}</text>')
    # bars to true scale: one unit of height per dollar
    s.append(f'<rect class="s1" x="{x1-13}" y="{ax-4}" width="26" height="4" rx="2"/><text x="{x1}" y="{ax-11}" text-anchor="middle" class="b">$4</text>')
    s.append(f'<path class="s1" d="M{x2-13} {ax} V{ax-104+4} a4 4 0 0 1 4 -4 h18 a4 4 0 0 1 4 4 V{ax} Z"/><text x="{x2}" y="{ax-111}" text-anchor="middle" class="b">$104</text>')
    s.append(f'<text class="mu" x="{x2-22}" y="{ax-60}" text-anchor="end">coupon and</text><text class="mu" x="{x2-22}" y="{ax-44}" text-anchor="end">principal</text>')
    s.append(f'<text class="mu" x="{x1}" y="{ax-28}" text-anchor="middle">coupon</text>')
    s.append(f'<text class="mu" x="40" y="{ax+50}">Worth today at a 4% yield</text>')
    s.append(f'<text class="b" x="{x0}" y="{ax+70}" text-anchor="middle">100.00</text><text class="mu" x="{x0+36}" y="{ax+70}">=</text>')
    s.append(f'<text x="{x1}" y="{ax+70}" text-anchor="middle">3.85</text><text class="mu" x="{(x1+x2)//2}" y="{ax+70}" text-anchor="middle">+</text><text x="{x2}" y="{ax+70}" text-anchor="middle">96.15</text>')
    s.append('</svg>')
    return fig("".join(s),
        "The two payments, drawn to the same scale. Almost all of the bond's value arrives at the end.",
        "A horizontal time axis marked Today, Year 1 and Year 2. A very short bar at Year 1 shows the $4 coupon. A bar twenty-six times taller at Year 2 shows the $104 of coupon and principal. Beneath the axis, the value today of each payment at a 4% yield: 3.85 for the first and 96.15 for the second, which add to a price of 100.00.")

def fig_tangent():
    W, H = 440, 312; L, R, T, B = 52, 20, 34, 46
    ys = [1 + i * 0.1 for i in range(61)]
    def X(y): return L + (y - 1) / 6 * (W - L - R)
    def Y(p): return T + (135 - p) / (135 - 70) * (H - T - B)
    md = moddur(4, .04, 10, 2)
    curve = " ".join(f'{"M" if i == 0 else "L"}{X(y):.1f} {Y(price(4, y/100, 10, 2)):.1f}' for i, y in enumerate(ys))
    def lin(y): return 100 - md * (y - 4)
    s = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Price of a ten-year 4% bond against yield, with the straight-line estimate drawn through the 4% point">']
    for p in (80, 100, 120):
        s.append(f'<line class="gr" x1="{L}" y1="{Y(p):.1f}" x2="{W-R}" y2="{Y(p):.1f}"/><text class="mu" x="{L-8}" y="{Y(p)+4:.1f}" text-anchor="end">{p}</text>')
    for y in (1, 2, 3, 4, 5, 6, 7):
        s.append(f'<text class="mu" x="{X(y):.1f}" y="{H-B+18}" text-anchor="middle">{y}%</text>')
    s.append(f'<line class="ax" x1="{L}" y1="{H-B}" x2="{W-R}" y2="{H-B}"/>')
    s.append(f'<text class="mu" x="{(L+W-R)/2:.0f}" y="{H-6}" text-anchor="middle">Yield</text>')
    s.append(f'<text class="mu" x="12" y="14">Price per $100 of face</text>')
    s.append(f'<path class="l2" d="M{X(1):.1f} {Y(lin(1)):.1f} L{X(7):.1f} {Y(lin(7)):.1f}"/>')
    s.append(f'<path class="l1" d="{curve}"/>')
    s.append(f'<circle class="dot" cx="{X(4):.1f}" cy="{Y(100):.1f}" r="5"/>')
    s.append(f'<text class="b" x="{X(4)+10:.1f}" y="{Y(100)-9:.1f}">Today: 4%, price 100</text>')
    s.append(f'<text x="{X(1.75):.1f}" y="{Y(price(4,.0175,10,2))-10:.1f}" class="k1">Exact price (solid)</text>')
    s.append(f'<text x="{X(5.75):.1f}" y="{Y(lin(5.75))+30:.1f}" text-anchor="end" class="k2">Straight-line estimate (dashed)</text>')
    p7, l7 = price(4, .07, 10, 2), lin(7); p1, l1 = price(4, .01, 10, 2), lin(1)
    s.append('</svg>')
    return fig("".join(s),
        "Drawn for the ten-year bond of the next section over a very wide range of yields, so the bend is large enough to see. The two-year bond behaves the same way on a smaller scale.",
        f"A chart of price against yield from 1% to 7%. A solid curve, the exact price, falls from {p1:.1f} at a 1% yield through 100 at 4% to {p7:.1f} at 7%, and bends upward. A dashed straight line touches the curve at 4% and runs from {l1:.1f} at 1% to {l7:.1f} at 7%. The curve is above the line everywhere except where they touch, by {p1-l1:.1f} points at 1% and {p7-l7:.1f} points at 7%.")

def fig_two(b2, b10, a2, a10, aria, cap, desc):
    W, H = 440, 250; xa, xb = 120, 330; T, B = 30, 60
    lo, hi = min(b2, b10, a2, a10) - 0.1, max(b2, b10, a2, a10) + 0.12
    def Y(v): return T + (hi - v) / (hi - lo) * (H - T - B)
    s = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="{aria}">']
    v = math.ceil(lo * 5) / 5
    while v < hi:
        s.append(f'<line class="gr" x1="20" y1="{Y(v):.1f}" x2="{W-16}" y2="{Y(v):.1f}"/>'); v = round(v + 0.2, 2)
    for x, lab in ((xa, "Two-year"), (xb, "Ten-year")):
        s.append(f'<text class="mu" x="{x}" y="{H-B+26}" text-anchor="middle">{lab}</text>')
    s.append(f'<path class="l1 dash" d="M{xa} {Y(b2):.1f} L{xb} {Y(b10):.1f}"/><path class="l1" d="M{xa} {Y(a2):.1f} L{xb} {Y(a10):.1f}"/>')
    s.append(f'<circle class="hollow" cx="{xa}" cy="{Y(b2):.1f}" r="5"/><circle class="hollow" cx="{xb}" cy="{Y(b10):.1f}" r="5"/>')
    s.append(f'<circle class="dot" cx="{xa}" cy="{Y(a2):.1f}" r="5"/><circle class="dot" cx="{xb}" cy="{Y(a10):.1f}" r="5"/>')
    u2, u10 = a2 >= b2, a10 >= b10
    s.append(f'<text x="{xa-12}" y="{Y(b2)+(16 if u2 else -9):.1f}" text-anchor="end">Before {b2:.2f}%</text><text class="b" x="{xa-12}" y="{Y(a2)+(-9 if u2 else 16):.1f}" text-anchor="end">After {a2:.2f}%</text>')
    s.append(f'<text x="{xb+12}" y="{Y(b10)+(17 if u10 else -9):.1f}">Before {b10:.2f}%</text><text class="b" x="{xb+12}" y="{Y(a10)+(-9 if u10 else 17):.1f}">After {a10:.2f}%</text>')
    s.append(f'<text class="mu" x="{(xa+xb)//2}" y="{H-10}" text-anchor="middle">Gap between them: {round((b10-b2)*100)} bp before, {round((a10-a2)*100)} bp after</text>')
    s.append('</svg>')
    return fig("".join(s), cap, desc)

def fig_steepen():
    return fig_two(4.20, 4.50, 4.00, 4.45, "Two-year and ten-year yields before and after a bull steepening",
        "A bull steepening with illustrative starting yields. Each line joins two observed points and says nothing about the maturities in between.",
        "Two maturities on the horizontal axis, two-year and ten-year, with yield on the vertical axis. Before the move, shown with hollow markers and a dashed line, the two-year yields 4.20% and the ten-year 4.50%. After, shown with filled markers and a solid line, the two-year yields 4.00% and the ten-year 4.45%. Both points moved down, the two-year by 20 basis points and the ten-year by 5, so the line is lower and steeper: the gap widened from 30 to 45 basis points.")

def fig_cpi():
    return fig_two(4.20, 4.50, 4.30, 4.44, "Two-year and ten-year yields before the inflation report and one hour after",
        "The levels at Fact 2, all hypothetical. Each line joins two observed points only.",
        "Two maturities on the horizontal axis, two-year and ten-year, with yield on the vertical axis. Before the report, shown with hollow markers and a dashed line, the two-year yields 4.20% and the ten-year 4.50%. An hour after, shown with filled markers and a solid line, the two-year yields 4.30% and the ten-year 4.44%. The two-year point moved up by 10 basis points and the ten-year point moved down by 6, so the line is flatter: the gap narrowed from 30 to 14 basis points.")

def fig_roll():
    W, H = 440, 214; x0, x1, x2 = 70, 240, 410
    s = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Two ways to invest 100 for two years: one two-year loan, or a one-year loan followed by a second one-year loan at an unknown rate">']
    s.append('<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="s1"/></marker></defs>')
    for x, lab in ((x0, "Today"), (x1, "Year 1"), (x2, "Year 2")):
        s.append(f'<text class="mu" x="{x}" y="{H-8}" text-anchor="middle">{lab}</text><line class="gr" x1="{x}" y1="20" x2="{x}" y2="{H-26}"/>')
    y1 = 62
    s.append(f'<text class="b" x="16" y="34">Route one</text>')
    s.append(f'<path class="l1" marker-end="url(#ah)" d="M{x0} {y1} L{x2-4} {y1}"/><circle class="dot" cx="{x0}" cy="{y1}" r="5"/>')
    s.append(f'<text x="{(x0+x2)//2}" y="{y1-10}" text-anchor="middle">two years at 4.50%</text><text class="b" x="{x0-8}" y="{y1+22}" text-anchor="middle">100</text><text class="b" x="{x2}" y="{y1+22}" text-anchor="end">109.2025</text>')
    y2 = 142
    s.append(f'<text class="b" x="16" y="114">Route two</text>')
    s.append(f'<path class="l1" marker-end="url(#ah)" d="M{x0} {y2} L{x1-8} {y2}"/><circle class="dot" cx="{x0}" cy="{y2}" r="5"/>')
    s.append(f'<path class="l1 dash" marker-end="url(#ah)" d="M{x1+6} {y2} L{x2-4} {y2}"/><circle class="hollow" cx="{x1}" cy="{y2}" r="5"/>')
    s.append(f'<text x="{(x0+x1)//2}" y="{y2-10}" text-anchor="middle">one year at 4.00%</text><text x="{(x1+x2)//2}" y="{y2-10}" text-anchor="middle">one year at f</text>')
    s.append(f'<text class="b" x="{x0-8}" y="{y2+22}" text-anchor="middle">100</text><text class="b" x="{x1}" y="{y2+22}" text-anchor="middle">104.00</text><text class="b" x="{x2}" y="{y2+22}" text-anchor="end">104 × (1 + f)</text>')
    s.append('</svg>')
    return fig("".join(s), "The forward rate f is the second-year rate at which both routes end with 109.2025.",
        "Two horizontal timelines from Today through Year 1 to Year 2. On the first, route one, a single solid arrow runs from 100 today to 109.2025 at year two, labelled two years at 4.50%. On the second, route two, a solid arrow runs from 100 today to 104.00 at year one, labelled one year at 4.00%, and a dashed arrow continues from year one to year two, labelled one year at f, ending at 104 times one plus f. The dashed arrow marks the part that is not known today.")

def fig_month():
    W, H = 440, 196; sq, gap, x0 = 22, 5.5, 14
    s = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="A 30-day month: 15 days at 4.00% before the decision and 15 days at an unknown rate after it">']
    s.append(f'<text class="b" x="{x0}" y="18">Days 1 to 15</text><text class="mu" x="{x0+92}" y="18">the rate you can see: 4.00%</text>')
    for i in range(15): s.append(f'<rect class="s1" x="{x0+i*(sq+gap):.1f}" y="28" width="{sq}" height="{sq}" rx="5"/>')
    s.append(f'<text class="b" x="{x0}" y="88">Days 16 to 30</text><text class="mu" x="{x0+100}" y="88">after the decision: r, unknown</text>')
    for i in range(15): s.append(f'<rect class="hollow" x="{x0+i*(sq+gap)+1:.1f}" y="99" width="{sq-2}" height="{sq-2}" rx="5"/>')
    s.append(f'<line class="ax" x1="{x0}" y1="140" x2="{W-x0}" y2="140"/>')
    s.append(f'<text x="{x0}" y="162">The contract settles on the average of all 30 days.</text><text class="b" x="{x0}" y="182">Price 95.90 → average 4.10%</text>')
    s.append('</svg>')
    return fig("".join(s), "Each square is one calendar day. The filled days are already known; the outlined days depend on the decision.",
        "Two rows of fifteen squares. The first row, filled, is days 1 to 15 at the rate you can see, 4.00%. The second row, outlined, is days 16 to 30, after the decision, at an unknown rate r. Beneath them: the contract settles on the average of all 30 days, and a price of 95.90 means that average is 4.10%.")

def fig_ladder():
    W, H = 440, 300; T, B = 26, 22
    def Y(v): return T + (4.31 - v) / (4.31 - 3.94) * (H - T - B)
    s = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Illustrative overnight rates: the target range, the rates the Fed sets and the rates measured in the market">']
    s.append(f'<rect class="band" x="18" y="{Y(4.25):.1f}" width="{W-36}" height="{Y(4.00)-Y(4.25):.1f}" rx="8"/>')
    s.append(f'<text class="mu b" x="30" y="14">Set by the Fed</text><text class="mu b" x="268" y="14">Measured from trades</text>')
    for v, lab in ((4.25, "Standing repo, discount rate"), (4.15, "IORB"), (4.00, "ON RRP")):
        s.append(f'<line class="l1" x1="30" y1="{Y(v):.1f}" x2="78" y2="{Y(v):.1f}"/><text x="86" y="{Y(v)+4.5:.1f}"><tspan class="b">{v:.2f}%</tspan> {lab}</text>')
    s.append(f'<circle class="dot2" cx="278" cy="{Y(4.10):.1f}" r="5"/><text x="290" y="{Y(4.10)-3:.1f}"><tspan class="b">4.10%</tspan> SOFR</text>')
    s.append(f'<circle class="dot2" cx="278" cy="{Y(4.08):.1f}" r="5"/><text x="290" y="{Y(4.08)+15:.1f}"><tspan class="b">4.08%</tspan> EFFR</text>')
    s.append(f'<text class="mu" x="{W-28}" y="{Y(4.215):.1f}" text-anchor="end">Target range</text><text class="mu" x="{W-28}" y="{Y(4.215)+16:.1f}" text-anchor="end">4.00% to 4.25%</text>')
    s.append('</svg>')
    return fig("".join(s),
        "Illustrative levels. Lines are rates the Fed sets; dots are rates computed from the previous day's trades. The shaded band is the target range.",
        "A vertical scale of interest rates with a shaded band from 4.00% to 4.25%, the target range. On the left, three rates the Fed sets, drawn as short lines: the standing repo facility and the discount rate at 4.25%, the top of the band; interest on reserve balances at 4.15%; and the overnight reverse repo rate at 4.00%, the bottom of the band. On the right, two rates measured from trades, drawn as dots: SOFR at 4.10% and the effective federal funds rate at 4.08%, both inside the band, between the reverse repo rate and interest on reserves.")

# ------------------------------------------------------------------ equities and options: shared Black-Scholes arithmetic for the figures
def _N(x): return 0.5 * (1 + math.erf(x / math.sqrt(2)))
def _bs(S, K, T, sig, r=0.04):
    d1 = (math.log(S / K) + (r + sig * sig / 2) * T) / (sig * math.sqrt(T)); d2 = d1 - sig * math.sqrt(T)
    c = S * _N(d1) - K * math.exp(-r * T) * _N(d2)
    g = math.exp(-d1 * d1 / 2) / math.sqrt(2 * math.pi) / (S * sig * math.sqrt(T))
    th = (-S * math.exp(-d1 * d1 / 2) / math.sqrt(2 * math.pi) * sig / (2 * math.sqrt(T)) - r * K * math.exp(-r * T) * _N(d2)) / 365
    return c, g, th

def _frame(W, H, L, R, T, B, xs, ys, xlab, ylab, fx, fy):
    """Grid, axis and labels for an x-y figure. xs, ys: tick values. fx, fy: value -> pixel."""
    s = []
    for v in ys:
        s.append(f'<line class="gr" x1="{L}" y1="{fy(v):.1f}" x2="{W-R}" y2="{fy(v):.1f}"/><text class="mu" x="{L-8}" y="{fy(v)+4:.1f}" text-anchor="end">{ylab(v)}</text>')
    for v in xs:
        s.append(f'<text class="mu" x="{fx(v):.1f}" y="{H-B+18}" text-anchor="middle">{xlab(v)}</text>')
    s.append(f'<line class="ax" x1="{L}" y1="{H-B}" x2="{W-R}" y2="{H-B}"/>')
    return s

def fig_eqrate():
    W, H = 440, 312; L, R, T, B = 52, 20, 34, 46
    lo, hi = 0.065, 0.11
    def X(r): return L + (r - lo) / (hi - lo) * (W - L - R)
    def Y(p): return T + (210 - p) / (210 - 40) * (H - T - B)
    P = lambda r: 3 / (r - 0.05)
    s = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Share price against the required return, for a dividend of 3 growing at 5% a year, with the straight-line estimate through 8%">']
    s += _frame(W, H, L, R, T, B, (0.07, 0.08, 0.09, 0.10, 0.11), (50, 100, 150, 200), lambda v: f"{v*100:.0f}%", lambda v: f"{v}", X, Y)
    s.append(f'<text class="mu" x="{(L+W-R)/2:.0f}" y="{H-6}" text-anchor="middle">Required return r</text><text class="mu" x="12" y="14">Price per share</text>')
    lin = lambda r: 100 - 3 / 0.03 ** 2 * (r - 0.08)
    s.append(f'<path class="l2" d="M{X(0.069):.1f} {Y(lin(0.069)):.1f} L{X(0.098):.1f} {Y(lin(0.098)):.1f}"/>')
    rs = [lo + i * (hi - lo) / 120 for i in range(121)]
    s.append('<path class="l1" d="' + " ".join(f'{"M" if i == 0 else "L"}{X(r):.1f} {Y(P(r)):.1f}' for i, r in enumerate(rs)) + '"/>')
    s.append(f'<circle class="dot" cx="{X(0.08):.1f}" cy="{Y(100):.1f}" r="5"/><text class="b" x="{X(0.08)+10:.1f}" y="{Y(100)-10:.1f}">Today: 8%, price 100</text>')
    s.append(f'<circle class="hollow" cx="{X(0.085):.1f}" cy="{Y(lin(0.085)):.1f}" r="4"/><circle class="dot" cx="{X(0.085):.1f}" cy="{Y(P(0.085)):.1f}" r="5"/>')
    s.append(f'<text x="{X(0.0858):.1f}" y="{Y(152):.1f}"><tspan class="b">At 8.5%:</tspan> 85.71 exact,</text><text x="{X(0.0858):.1f}" y="{Y(152)+17:.1f}">83.33 on the line</text>')
    s.append(f'<text class="k1" x="{X(0.0665):.1f}" y="{Y(P(0.0665))+4:.1f}" dx="14">Exact price (solid)</text>')
    s.append(f'<text class="k2" x="{X(0.0662):.1f}" y="{Y(62):.1f}">Straight-line</text><text class="k2" x="{X(0.0662):.1f}" y="{Y(62)+17:.1f}">estimate (dashed)</text>')
    s.append('</svg>')
    return fig("".join(s),
        "The same shape as a bond's price-yield curve, much steeper: this share behaves like a bond with a duration of about 33 years.",
        "A chart of share price against the required return, from 6.5% to 11%. A solid curve, the exact price of a dividend of 3 growing at 5% a year, falls steeply from 200 at 6.5% through 100 at 8% to 50 at 11%, and bends upward. A dashed straight line touches it at 8% and has the same slope there. At 8.5% the curve gives 85.71 and the line 83.33, so the line overstates the fall; the gap grows the further the rate moves.")

def fig_collar():
    W, H = 440, 300; L, R, T, B = 52, 18, 30, 46
    lo, hi = 70, 140
    def X(v): return L + (v - lo) / (hi - lo) * (W - L - R)
    def Y(v): return T + (40 - v) / (40 - (-30)) * (H - T - B)
    s = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Profit at expiry per share: the stock alone, and the stock with a 90 put bought and a 120 call sold">']
    s += _frame(W, H, L, R, T, B, (70, 80, 90, 100, 110, 120, 130, 140), (-30, -20, -10, 0, 10, 20, 30, 40), lambda v: f"{v}", lambda v: f"{v:+d}" if v else "0", X, Y)
    s.append(f'<line class="ax" x1="{L}" y1="{Y(0):.1f}" x2="{W-R}" y2="{Y(0):.1f}"/>')
    s.append(f'<text class="mu" x="{(L+W-R)/2:.0f}" y="{H-6}" text-anchor="middle">Share price at expiry</text><text class="mu" x="12" y="14">Profit per share</text>')
    s.append(f'<path class="l2" d="M{X(lo):.1f} {Y(lo-100):.1f} L{X(hi):.1f} {Y(hi-100):.1f}"/>')
    col = lambda v: min(max(v, 90), 120) - 100 + 0.47
    s.append(f'<path class="l1" d="M{X(lo):.1f} {Y(col(lo)):.1f} L{X(90):.1f} {Y(col(90)):.1f} L{X(120):.1f} {Y(col(120)):.1f} L{X(hi):.1f} {Y(col(hi)):.1f}"/>')
    s.append(f'<circle class="dot" cx="{X(90):.1f}" cy="{Y(col(90)):.1f}" r="5"/><text x="{X(90)+8:.1f}" y="{Y(col(90))+20:.1f}"><tspan class="b">−9.53</tspan> floor below 90</text>')
    s.append(f'<circle class="dot" cx="{X(120):.1f}" cy="{Y(col(120)):.1f}" r="5"/><text x="{X(120)-8:.1f}" y="{Y(col(120))-12:.1f}" text-anchor="end"><tspan class="b">+20.47</tspan> cap above 120</text>')
    s.append(f'<text class="k2" x="{X(136):.1f}" y="{Y(36)-12:.1f}" text-anchor="end">Stock alone (dashed)</text>')
    s.append(f'<text class="k1" x="{X(72):.1f}" y="{Y(col(72))-10:.1f}">Collar (solid)</text>')
    s.append('</svg>')
    return fig("".join(s),
        "Premiums from the dealer's screen above. The collar gives up everything above 120 to pay for protection below 90, with 0.47 left over.",
        "A chart of profit per share at expiry against the share price at expiry, from 70 to 140. A dashed diagonal line, the stock alone, runs from minus 30 at 70 to plus 40 at 140, crossing zero at 100. A solid line, the stock with the 90 put bought and the 120 call sold, is flat at minus 9.53 below 90, rises one for one between 90 and 120, and is flat at plus 20.47 above 120. Between 90 and 120 the solid line sits 0.47 above the dashed one, the net premium received.")

def fig_gamma():
    W, H = 440, 300; L, R, T, B = 60, 18, 30, 46
    c, g, th = _bs(100, 100, 1, 0.2); n = 100000
    f = lambda m: 0.5 * g * m * m * n + th * n
    def X(m): return L + (m + 3) / 6 * (W - L - R)
    def Y(v): return T + (8000 - v) / (8000 - (-3000)) * (H - T - B)
    s = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="One day&#39;s profit on a delta-hedged long call position against the size of the stock&#39;s move">']
    s += _frame(W, H, L, R, T, B, (-3, -2, -1, 0, 1, 2, 3), (-2000, 0, 2000, 4000, 6000, 8000), lambda v: f"{v:+d}" if v else "0", lambda v: (f"{v/1000:+.0f}k" if v else "0").replace("-", "−"), X, Y)
    s.append(f'<line class="ax" x1="{L}" y1="{Y(0):.1f}" x2="{W-R}" y2="{Y(0):.1f}"/>')
    s.append(f'<text class="mu" x="{(L+W-R)/2:.0f}" y="{H-6}" text-anchor="middle">Stock move over the day, in dollars</text><text class="mu" x="12" y="14">Profit for the day, $</text>')
    be = math.sqrt(-2 * th / g)
    s.append(f'<rect class="band" x="{X(-be):.1f}" y="{T}" width="{X(be)-X(-be):.1f}" height="{H-T-B}" rx="6"/>')
    ms = [-3 + i * 0.05 for i in range(121)]
    s.append('<path class="l1" d="' + " ".join(f'{"M" if i == 0 else "L"}{X(m):.1f} {Y(f(m)):.1f}' for i, m in enumerate(ms)) + '"/>')
    s.append(f'<circle class="dot" cx="{X(0):.1f}" cy="{Y(f(0)):.1f}" r="5"/><text x="{X(0)}" y="{Y(f(0))+22:.1f}" text-anchor="middle"><tspan class="b">−$1,613</tspan> if nothing moves</text>')
    s.append(f'<circle class="dot" cx="{X(2):.1f}" cy="{Y(f(2)):.1f}" r="5"/><text x="{X(2)-10:.1f}" y="{Y(f(2))-10:.1f}" text-anchor="end"><tspan class="b">+$2,201</tspan> on a $2 move</text>')
    s.append(f'<text class="mu" x="{X(0)}" y="{T+16}" text-anchor="middle">loses inside ±${be:.2f}</text>')
    s.append('</svg>')
    return fig("".join(s),
        "1,000 one-year calls at the money, hedged to zero delta at the start of the day. Gamma earns on any move, in either direction; theta is paid every day.",
        f"A chart of one day's profit against the stock's move from minus 3 to plus 3 dollars. The curve is a U-shaped parabola, symmetric about zero. With no move it sits at minus 1,613 dollars, the day's time decay. It crosses zero at plus and minus {be:.2f} dollars, marked by a shaded band in which the position loses. A move of 2 dollars in either direction earns about 2,201 dollars; a move of 3 earns about 6,968.")

def fig_earn():
    W, H = 440, 300; L, R, T, B = 52, 18, 30, 46
    pre = _bs(100, 100, 7 / 365, 0.60)[0]
    val = lambda m: _bs(100 * (1 + m / 100), 100, 6 / 365, 0.25)[0]
    lo, hi = -4, 8
    def X(m): return L + (m - lo) / (hi - lo) * (W - L - R)
    def Y(v): return T + (9 - v) / 9 * (H - T - B)
    s = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="The call&#39;s value the morning after earnings against the stock&#39;s move, with the premium paid the night before">']
    s += _frame(W, H, L, R, T, B, (-4, -2, 0, 2, 4, 6, 8), (0, 3, 6, 9), lambda v: f"{v:+d}%" if v else "0", lambda v: f"{v}", X, Y)
    s.append(f'<text class="mu" x="{(L+W-R)/2:.0f}" y="{H-6}" text-anchor="middle">Stock move overnight</text><text class="mu" x="12" y="14">Call value per share</text>')
    s.append(f'<path class="l2" d="M{X(lo):.1f} {Y(pre):.1f} L{X(hi):.1f} {Y(pre):.1f}"/><text class="k2" x="{X(lo)+4:.1f}" y="{Y(pre)+20:.1f}">Paid: {pre:.2f} (dashed)</text>')
    ms = [lo + i * 0.1 for i in range(121)]
    s.append('<path class="l1" d="' + " ".join(f'{"M" if i == 0 else "L"}{X(m):.1f} {Y(val(m)):.1f}' for i, m in enumerate(ms)) + '"/>')
    s.append(f'<circle class="dot" cx="{X(2):.1f}" cy="{Y(val(2)):.1f}" r="5"/><text x="{X(2)+10:.1f}" y="{Y(val(2))+18:.1f}"><tspan class="b">+2%: worth {val(2):.2f}</tspan></text>')
    s.append(f'<circle class="hollow" cx="{X(2.98):.1f}" cy="{Y(pre):.1f}" r="5"/><text x="{X(2.98)-8:.1f}" y="{Y(pre)-10:.1f}" text-anchor="end">break-even +2.98%</text>')
    s.append(f'<text class="k1" x="{X(7.6):.1f}" y="{Y(val(7.6))-10:.1f}" text-anchor="end">Value next morning (solid)</text>')
    s.append('</svg>')
    return fig("".join(s),
        "Hypothetical stock and option. The call is priced the night before at 60% implied volatility and the morning after at 25%, with one day gone.",
        f"A chart of the call's value the morning after earnings against the stock's overnight move, from minus 4% to plus 8%. A dashed horizontal line marks the {pre:.2f} paid the night before. The solid curve, the call's value next morning, starts near zero for falls, rises through 1.31 at no change and {val(2):.2f} at plus 2%, crosses the dashed line at plus 2.98%, and reaches about 8.07 at plus 8%. Every move below plus 2.98%, including every rise smaller than that, leaves the buyer with a loss.")

FIGS = {"timeline": fig_timeline, "tangent": fig_tangent, "steepen": fig_steepen, "ladder": fig_ladder, "roll": fig_roll, "month": fig_month, "cpi": fig_cpi,
        "eqrate": fig_eqrate, "collar": fig_collar, "gamma": fig_gamma, "earn": fig_earn}

# ------------------------------------------------------------------ the book
RATES = [
 dict(id="overnight-rates", n=0, kind="Primer", title="Who sets overnight rates?",
      question="If overnight loans are privately negotiated, why do their rates land inside the Fed's range?",
      aliases=["IORB", "EFFR", "ON RRP", "SOFR", "discount rate", "fed funds rate", "federal funds", "reverse repo", "repo", "floor and ceiling", "who sets interest rates", "standing repo facility", "ample reserves", "administered rates", "overnight rates refresher"]),
 dict(id="price-and-yield", n=1, kind="Chapter", title="Why does a bond lose value when yields rise?", short="How much can a bond lose?",
      question="Yields move a quarter point this afternoon. What did that cost the holder of a two-year bond, in dollars?",
      aliases=["price and yield", "discounting", "present value", "par premium discount", "yield to maturity", "how much can a bond lose", "why do bond prices fall when rates rise", "bond price", "spot rate", "reinvestment", "coupon"]),
 dict(id="dv01", n=2, kind="Chapter", title="How much is one basis point worth?",
      question="Two positions of the same size, a two-year and a ten-year. Which loses more for one basis point, and by how many times?",
      aliases=["DV01", "BPV", "PV01", "duration", "modified duration", "Macaulay duration", "convexity", "basis point value", "zero coupon", "dollar duration", "interest rate risk"]),
 dict(id="curve-risk", n=3, kind="Chapter", title="How can a hedged book still lose money?",
      question="You matched the risk on both legs and both yields fell. Why is the book down $123,000?",
      aliases=["Why did my hedge lose money?", "hedge ratio", "hedging a long bond", "steepener", "flattener", "2s10s", "bull steepening", "bear flattening", "bear steepening", "bull flattening", "curve trade", "basis risk", "spread risk", "DV01 neutral", "$123,000 hedge", "what is left after a rate hedge"]),
 dict(id="forwards", n=4, kind="Chapter", title="What does the curve already price?",
      question="One-year money pays 4.00% and two-year money 4.50%. What rate for the second year is already locked into those two numbers?",
      aliases=["forward rate", "forwards", "spot rate", "term premium", "expectations", "break-even rate", "rolling down the curve", "roll down", "inverted curve", "inversion", "what is priced in", "5y5y", "implied rate", "cuts priced", "does the curve forecast rates"]),
 dict(id="futures-probability", n=5, kind="Chapter", title="What probability is in the futures price?",
      question="A contract on this month's federal funds rate trades at 95.90. Is a rate rise 40% priced or 80% priced?",
      aliases=["fed funds futures", "federal funds futures", "FedWatch", "probability of a hike", "implied probability", "meeting month", "rate hike odds", "market-implied", "what is priced for the meeting", "risk-neutral", "probability of a cut", "30-day fed funds"]),
 dict(id="cpi-case", n=6, kind="Case", title="A hot CPI print and a bond rally",
      question="Inflation came in well above the forecast and the ten-year bond went up in price. Which link in the usual chain broke?",
      aliases=["CPI", "inflation report", "inflation surprise", "hot CPI", "bear flattening", "why did bonds rally", "client note", "market wrap", "positioning", "already priced", "policy mistake", "data release"]),
 dict(id="carry-roll", n=7, kind="Chapter", title="What does it cost to do nothing?",
      question="A month passes and no yield moves. Did the matched book make money, lose money or break even?",
      aliases=["carry", "roll-down", "roll down", "carry and roll", "repo", "repo financing", "repurchase agreement", "haircut", "special", "general collateral", "break-even", "negative carry", "cost of carry", "financing a bond", "term repo"]),
 dict(id="swaps-real", n=8, kind="Chapter", title="How do you shed rate risk without selling the bond?",
      question="To offset a bond you own with a swap, do you pay fixed or receive it, and what risk is left afterwards?",
      aliases=["swap", "interest rate swap", "pay fixed", "receive fixed", "swap rate", "swap spread", "SOFR futures", "floating rate", "floater", "real yield", "breakeven inflation", "TIPS", "inflation-linked", "basis risk", "hedging a floating loan", "collateral"]),
]

MACRO = [
 dict(id="balance-sheet", n=1, kind="Chapter", title="Where do reserves come from, and where do they go?",
      question="The central bank buys $100 billion of bonds from a pension fund. Whose balance sheet changes, and can the banks lend the new reserves out?",
      aliases=["QE", "QT", "quantitative easing", "quantitative tightening", "reserves", "central bank balance sheet", "T-account", "Treasury general account", "TGA", "money printing", "do banks lend out reserves", "reserve scarcity", "repo operations", "balance sheet runoff", "deposits"]),
 dict(id="data-release", n=2, kind="Chapter", title="What counts as a surprise?",
      question="Payrolls beat the forecast by 30,000 and the two-year yield fell. Which number was the market actually reading?",
      aliases=["payrolls", "nonfarm payrolls", "jobs report", "consensus", "revisions", "event sheet", "economic calendar", "surprise", "base effect", "annualized", "month on month", "year on year", "unemployment rate", "PMI", "PCE", "how to read a data release"]),
]
MACRO.append(dict(id="reaction-functions", n=3, kind="Chapter", title="Why do central banks react differently to the same news?",
      question="Oil rises 20% and the dollar gains 3%. Which central bank does nothing, which defends its currency, and which sets no interest rate at all?",
      aliases=["reaction function", "Taylor rule", "real rate", "mandate", "dual mandate", "Bank Indonesia", "MAS", "Monetary Authority of Singapore", "S$NEER", "basket band crawl", "Bank of Japan", "ECB", "pass-through", "imported inflation", "look through", "emerging market central bank", "rupiah"]))
STRUCT = [
 dict(id="order-to-settlement", n=1, kind="Chapter", title="What happens between \"done\" and owning the bond?",
      question="A client sells $50 million of bonds to a dealer at 10:02. What has the dealer made, when does the cash move, and what can still go wrong?",
      aliases=["trade lifecycle", "settlement", "T+1", "clearing", "clearing house", "delivery versus payment", "fail", "32nds", "thirty-seconds", "sales and trading roles", "principal", "edge", "bid offer", "middle office", "confirmation", "what does a trader do"]),
 dict(id="venues", n=2, kind="Chapter", title="Who sees your order before it trades?",
      question="You buy 5,000 shares at the market with the offer at 100.02 and pay 100.032 on average. Why, and what would five dealers have learned instead?",
      aliases=["order book", "limit order", "market order", "RFQ", "request for quote", "agency", "principal", "broker", "price time priority", "queue", "market impact", "information leakage", "winner's curse", "iceberg", "implementation shortfall", "walking the book"]),
 dict(id="dealer-pnl", n=3, kind="Chapter", title="How does a dealer earn the spread and still lose money?",
      question="Five client trades, each at the dealer's own bid or offer, and a loss of $17,000 at the close. What happened?",
      aliases=["adverse selection", "inventory risk", "spread", "bid-ask spread", "market maker P&L", "informed trader", "toxic flow", "front running", "skew", "why are spreads wide", "blotter", "edge", "round trip", "high yield spread"]),
]
MATH = [
 dict(id="units", n=0, kind="Chapter", title="How big is one basis point?",
      question="A rate goes from 4.00% to 4.25%. Is that a quarter of a percent, 25 basis points or more than six percent, and what is it worth on $10 million?",
      aliases=["basis point", "bp", "percent", "percentage point", "decimal", "day count", "360", "compounding", "rule of 72", "mental math", "units", "annualized", "percent change", "how much is a basis point worth"]),
 dict(id="quotes", n=0, kind="Chapter", title="How do you read a price on a screen?",
      question="Three screens show 99-16+, 1.0850 and 95.875. Which is a bond, which a currency and which a rate, and what is the smallest move on each worth?",
      aliases=["32nds", "thirty-seconds", "tick", "point", "pip", "base currency", "quote currency", "bid", "offer", "spread", "EUR/USD", "USD/JPY", "USD/IDR", "face value", "price per 100", "how to read a bond price", "100 minus rate"]),
 dict(id="fast-checks", n=0, kind="Drill", title="Can you size a move in ten seconds?",
      question="A $20 million ten-year position: the price is down twelve ticks, then the yield is up six basis points. How many dollars is each, and why are the two sums different?",
      aliases=["mental math", "DV01 per million", "ticks to dollars", "basis points to ticks", "notional", "market value", "face value", "fast check", "order of magnitude", "sanity check", "risk per million", "how many ticks is a basis point"]),
]
FX = [
 dict(id="fx-quotes", n=0, kind="Chapter", title="Which way does a currency price run?",
      question="A dealer shows EUR/USD 1.0850/52 and a client sells five million euros. Which number, how many dollars, and what does the round trip cost?",
      aliases=["base currency", "quote currency", "terms currency", "pip", "pips", "big figure", "FX bid offer", "cross rate", "invert a quote", "EUR/JPY", "USD/IDR", "USD/SGD", "how to read an FX quote", "pip value", "currency pair", "yours mine FX"]),
 dict(id="fx-forwards", n=0, kind="Chapter", title="Why is the euro dearer three months from now?",
      question="Spot EUR/USD is 1.0850, dollars earn 4.10% and euros 2.00%. What is the three-month forward, and why is it not a forecast?",
      aliases=["FX forward", "forward points", "covered interest parity", "CIP", "interest rate parity", "FX swap", "outright forward", "hedged yield", "hedging cost", "forward premium", "forward discount", "is a forward a forecast"]),
 dict(id="fx-invoice", n=0, kind="Chapter", title="An importer owes $2 million in 90 days. Hedge it or not?",
      question="An Indonesian importer has sold goods for Rp 37.8 billion and owes USD 2 million in 90 days. What does each choice cost if the rupiah moves?",
      aliases=["USD/IDR hedge", "rupiah", "importer hedge", "exporter hedge", "break-even exchange rate", "NDF", "non-deliverable forward", "DNDF", "JISDOR", "hedge ratio", "currency option for a company", "roll a forward", "corporate FX hedging", "underlying document"]),
 dict(id="fx-carry", n=0, kind="Chapter", title="What does a carry trade earn, and when does it pay it all back?",
      question="Sell $10 million against rupiah three months forward at 17,884 with spot at 17,800. What do you earn if nothing moves, and how far can the rupiah fall?",
      aliases=["carry trade", "yen carry trade", "uncovered interest parity", "UIP", "forward premium puzzle", "cross-currency basis", "dollar funding", "August 2024", "carry unwind", "intervention", "triple intervention", "FX reserves", "carry to volatility", "funding currency"]),
]
CREDIT = [
 dict(id="credit-spread", n=0, kind="Chapter", title="What does a credit spread pay for?",
      question="A BBB five-year bond yields 6.10% against a 4.30% Treasury. What default rate does that imply, and why is it not the market's forecast?",
      aliases=["credit spread", "credit triangle", "probability of default", "recovery rate", "loss given default", "CS01", "spread duration", "credit spread puzzle", "investment grade", "high yield", "fallen angel", "ratings", "plus 180", "G-spread", "spread widening"]),
 dict(id="default-recovery", n=0, kind="Chapter", title="Who gets paid when a company defaults?",
      question="A company worth $600 million owes $900 million in three layers of debt. Who recovers what, and who ends up owning it?",
      aliases=["capital structure", "absolute priority", "waterfall", "recovery", "fulcrum security", "distressed debt", "restructuring", "bankruptcy", "secured", "senior unsecured", "subordinated", "structural subordination", "holding company", "trading at 40", "enterprise value"]),
 dict(id="cds-basis", n=0, kind="Chapter", title="How do you hedge a company's credit without selling the bond?",
      question="You own $10 million of a BBB bond at +180. What does single-name protection pay in a default, and what does an index of 125 names cover?",
      aliases=["CDS", "credit default swap", "protection buyer", "protection seller", "upfront", "standard coupon", "risky annuity", "CDS auction", "credit event", "negative basis trade", "CDS bond basis", "CDX", "iTraxx", "index hedge", "basis risk"]),
]
EQUITY = [
 dict(id="equity-value", n=0, kind="Chapter", title="Why does a share fall when nothing changed at the company?",
      question="A company earns $5 a share and trades at 100. Real rates rise half a point and its outlook is unchanged. Roughly how far should the shares fall?",
      aliases=["equity valuation", "dividend discount model", "Gordon growth", "P/E", "price to earnings", "multiple", "earnings yield", "equity duration", "discount rate", "equity risk premium", "growth stocks and rates", "index weights", "market cap weighted", "dividends", "ex-dividend", "total return"]),
 dict(id="option-payoffs", n=0, kind="Chapter", title="What does an option pay, and what does it cost?",
      question="A share is at 100. You can buy a one-year call at 100 for 9.93. How far must the stock rise before you make money, and what do you hold if you also sell the put?",
      aliases=["equity forward", "index futures", "cost of carry", "call option", "put option", "payoff", "profit at expiry", "break-even", "premium", "strike", "synthetic forward", "collar", "zero-cost collar", "covered call", "protective put", "long call short put", "option contract 100 shares"]),
 dict(id="parity-greeks", n=0, kind="Chapter", title="Why does a call move only half as much as the stock?",
      question="A one-year call at the money has a delta of 0.62. You own 1,000 contracts. How many shares do you sell to hedge, and why does the hedge make money on a big move either way?",
      aliases=["put-call parity", "delta", "gamma", "theta", "vega", "the Greeks", "delta hedging", "gamma scalping", "implied volatility", "realized volatility", "rule of 16", "volatility skew", "Black-Scholes", "break-even move", "long gamma", "short gamma"]),
 dict(id="earnings-call", n=0, kind="Chapter", title="How can you be right about the stock and still lose on the call?",
      question="The night before earnings you buy a call. The stock rises 2% the next morning. Why is the call worth less than you paid?",
      aliases=["earnings options", "implied move", "event volatility", "volatility crush", "IV crush", "straddle", "expected move", "gap risk", "short straddle", "event variance", "weekly options", "buying calls before earnings"]),
]
ALL = {c["id"]: c for c in MATH + RATES + MACRO + STRUCT + FX + CREDIT + EQUITY}
# The reading path: one numbered sequence. Each step relies only on steps before it.
PATH = [
 ("Numbers and quotes", "Start here. The units and price conventions every later step assumes.",
  ["units", "quotes"]),
 ("Bonds and rate risk", "What a bond is worth, how much it moves, and what a hedge leaves behind.",
  ["price-and-yield", "dv01", "fast-checks", "curve-risk"]),
 ("How a trade gets done", "Who is on the other side of a trade, who sees it, and what a dealer is paid for.",
  ["order-to-settlement", "venues", "dealer-pnl"]),
 ("Central banks and what the curve prices", "From the overnight rate to forwards, the next meeting, and how to read the data that moves them.",
  ["overnight-rates", "forwards", "futures-probability", "cpi-case", "data-release", "reaction-functions"]),
 ("Holding, financing and hedging", "What a position costs to keep, other ways to shed rate risk, and where reserves come from.",
  ["carry-roll", "swaps-real", "balance-sheet"]),
 ("Currencies", "How a pair is quoted, how a forward comes from two interest rates, and what a company or a carry trader does with both.",
  ["fx-quotes", "fx-forwards", "fx-invoice", "fx-carry"]),
 ("Credit", "What a company's spread pays for, who is paid when it defaults, and how the risk is hedged.",
  ["credit-spread", "default-recovery", "cds-basis"]),
 ("Equities and options", "What a share is worth, what an option pays, how its risk is measured, and how a right view can still lose.",
  ["equity-value", "option-payoffs", "parity-greeks", "earnings-call"]),
]
assert sorted(i for _, _, ids in PATH for i in ids) == sorted(ALL), "every chapter must be on the path exactly once"
STEP = {}
for _, _, ids in PATH:
    for i in ids: STEP[i] = len(STEP) + 1
def steps(src):
    """{{S:id}} -> step N, {{CS:id}} -> Step N, from the path above."""
    src = re.sub(r"\{\{(C?)S:([\w-]+)\}\}", lambda m: ("Step " if m.group(1) else "step ") + str(STEP[m.group(2)]), src)
    assert "{{" not in src
    return src

BOOK = [
 (1, "Market structure", ["@order-to-settlement", "@venues", "@dealer-pnl"], "k-1-market-structure-and-the-trading-floor"),
 (2, "Mental math", ["@units", "@quotes", "@fast-checks"], None),
 (3, "Macroeconomics", ["@overnight-rates", "@balance-sheet", "@data-release", "@reaction-functions"], "k-3-macro-data-and-central-banks"),
 (4, "Rates and fixed income", ["@price-and-yield", "@dv01", "@curve-risk", "@forwards", "@futures-probability", "@cpi-case", "@carry-roll", "@swaps-real"], "k-4-rates-and-fixed-income"),
 (5, "FX", ["@fx-quotes", "@fx-forwards", "@fx-invoice", "@fx-carry"], "k-5-fx"),
 (6, "Credit", ["@credit-spread", "@default-recovery", "@cds-basis"], "k-6-credit"),
 (7, "Equities and derivatives", ["@equity-value", "@option-payoffs", "@parity-greeks", "@earnings-call"], "k-7-options-and-derivatives"),
 (8, "Structuring and securitized products", ["A note as a bond plus an option", "Pools, waterfalls and subordination", "Prepayment, extension and negative convexity"], "k-8-structuring-and-securitized-products"),
 (9, "Market making", ["Fair value, width, size and skew", "Toxic flow and the cost of hedging", "A five-round quoting game, marked each round"], "k-9-market-making"),
 (10, "Risk management", ["Position against factor exposure", "Attributing a day's profit and loss", "Margin, liquidity and which limit binds first", "What VaR leaves out"], "k-10-risk-management"),
 (11, "Decision-making", ["Base rates and conditional probability", "Expectation, median and skew", "Updating on noisy news and sizing a bet"], "k-11-probability-and-decision-making"),
 (12, "Trade ideas", ["From an observation to a trade with an exit", "One view through rates, FX and options", "The no-trade alternative"], "k-12-and-13-trade-ideas-and-client-communication"),
 (13, "Client communication", ["Mandate first, then the quote", "A 150-word wrap and a 60-second explanation", "A weak answer, annotated"], "k-12-and-13-trade-ideas-and-client-communication"),
 (14, "Economic cause and effect", ["Stocks, flows and balance sheets", "Credit, spending and income as a loop", "A dollar shock in two countries"], "k-14-to-16-economic-cause-and-effect-written-views-and-debate"),
 (15, "Written views", ["Claims that can be checked", "Evidence, inference and assumption", "A 500-word memo and its postmortem"], "k-14-to-16-economic-cause-and-effect-written-views-and-debate"),
 (16, "Debate and disagreement", ["Define the terms and isolate the claim", "The other side's best case", "Update one premise and say what still holds"], "k-14-to-16-economic-cause-and-effect-written-views-and-debate"),
 (17, "Python and data", ["Where a number comes from: units, dates and revisions", "A simple event study", "Testing a rule without fooling yourself"], "k-17-python-and-data"),
]
CASES = ["One overnight market, several rates", "The meeting-month trap", "USD/IDR on a real invoice", "AI, wealth and welfare",
         "Market history as an investigation: Indonesia 1997, the 2013 taper tantrum, UK gilts in 2022, regional banks in 2023, the yen carry unwind in 2024",
         "Commodities across desks: an energy importer exposed to oil and USD/IDR"]

TAG = re.compile(r"<[^>]+>")
def text_of(h):
    h = re.sub(r"<details\b.*?</details>", " ", h, flags=re.S)       # hints, setups and solutions stay out of search
    h = re.sub(r"<svg\b.*?</svg>", " ", h, flags=re.S)
    h = re.sub(r'<div class="eq"[^>]*>.*?</div>', " ", h, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", h))).strip()

def build():
    if os.path.isdir(OUT): shutil.rmtree(OUT)
    os.makedirs(OUT + "ch")
    know = open(os.path.join(ROOT, "know.html"), encoding="utf-8").read()
    chapters, index = [], []
    for gname, gsub, gids in PATH:
        for cid in gids:
            c = ALL[cid]
            e = dict(id=c["id"], n=STEP[cid], kind=c["kind"], title=c["title"], group=gname)
            if "planned" in c:
                e.update(written=False, planned=c["planned"]); chapters.append(e); continue
            src = steps(open(os.path.join(HERE, "study-src", c["id"] + ".html"), encoding="utf-8").read())
            for k in re.findall(r"<!--FIG:(\w+)-->", src): src = src.replace(f"<!--FIG:{k}-->", FIGS[k]())
            assert "<!--FIG" not in src
            secs = re.findall(r'<section id="([\w-]+)" data-nav="([^"]+)">(.*?)</section>', src, flags=re.S)
            assert secs and len(secs) == src.count("<section "), c["id"]
            ids = [s[0] for s in secs]; assert len(set(ids)) == len(ids)
            words = len(text_of(src).split()) + len(re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", src))).split()) * 0  # reading text only
            allwords = len(re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", re.sub(r"<svg\b.*?</svg>", " ", src, flags=re.S)))).split())
            e.update(written=True, question=c["question"], aliases=c["aliases"], short=c.get("short", ""),
                     minutes=int(math.ceil(words / 150 / 5.0) * 5), words=allwords, problems=src.count('class="prob"'),
                     sections=[dict(id=i, t=t) for i, t, _ in secs])
            chapters.append(e)
            for i, t, body in secs:
                h = re.search(r"<h2>(.*?)</h2>", body, flags=re.S)
                index.append(dict(c=c["id"], s=i, h=html.unescape(TAG.sub("", h.group(1))) if h else t, t=text_of(re.sub(r"<h2>.*?</h2>", "", body, count=1, flags=re.S))))
            open(OUT + "ch/" + c["id"] + ".js", "w", encoding="utf-8").write(
                "window.STUDY_CH=window.STUDY_CH||{};window.STUDY_CH[" + json.dumps(c["id"]) + "]=" + json.dumps(src, ensure_ascii=False).replace("</", "<\\/") + ";\n")
    book = []
    for n, name, chs, anchor in BOOK:
        if anchor: assert f'id="{anchor}"' in know, anchor
        book.append(dict(n=n, name=name, know=("know.html#" + anchor) if anchor else "", chapters=[dict(id=x[1:]) if x.startswith("@") else dict(t=x) for x in chs]))
    man = dict(v=VER, groups=[dict(name=g, sub=s) for g, s, _ in PATH], chapters=chapters, book=book, cases=CASES, index=index)
    open(OUT + "manifest.js", "w", encoding="utf-8").write("window.STUDY=" + json.dumps(man, ensure_ascii=False).replace("</", "<\\/") + ";\n")
    for f in ("study.js", "study.css"):
        shutil.copy(os.path.join(HERE, f), OUT + f)
    for c in chapters:
        if c["written"]: print(f'{c["id"]:18} {c["words"]:5} words  {c["minutes"]:3} min  {c["problems"]} problems  {len(c["sections"])} sections')
    print("index entries", len(index), "manifest bytes", os.path.getsize(OUT + "manifest.js"))

if __name__ == "__main__":
    build()
