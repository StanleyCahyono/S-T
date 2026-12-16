// Test fixture only: makes a throwaway vault (passphrase below) and a sealed mock seed, in the format the site uses.
// Never point this at the real vault. Usage: node tools/test/make_test_vault.mjs <out-dir>
import { webcrypto as c } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const out = process.argv[2]; if (!out) { console.error("usage: make_test_vault.mjs <out-dir>"); process.exit(2); }
export const PASS = "test-passphrase-not-real-0001";
const b64 = (u) => Buffer.from(u).toString("base64"), enc = (s) => new TextEncoder().encode(s);
const curve = { name: "ECDH", namedCurve: "P-256" };
const pair = await c.subtle.generateKey(curve, true, ["deriveBits"]);
const pubRaw = await c.subtle.exportKey("raw", pair.publicKey);
const id = b64(await c.subtle.digest("SHA-256", pubRaw)).slice(0, 16);
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12)), iter = 100000;
const base = await c.subtle.importKey("raw", enc(PASS.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
const wk = await c.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = await c.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc(id) }, wk, await c.subtle.exportKey("pkcs8", pair.privateKey));
const vault = { v: 1, id, made: "2026-12-15", kdf: { name: "PBKDF2", hash: "SHA-256", iter, salt: b64(salt) }, pub: b64(pubRaw), wrapped: { iv: b64(iv), ct: b64(ct) } };
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "vault.json"), JSON.stringify(vault));

async function seal(obj, info) {
  const pub = await c.subtle.importKey("raw", pubRaw, curve, false, []), eph = await c.subtle.generateKey(curve, true, ["deriveBits"]);
  const bits = await c.subtle.deriveBits({ name: "ECDH", public: pub }, eph.privateKey, 256);
  const s = c.getRandomValues(new Uint8Array(16)), v = c.getRandomValues(new Uint8Array(12)), rev = "1";
  const hk = await c.subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
  const k = await c.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: s, info: enc(info) }, hk, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const x = await c.subtle.encrypt({ name: "AES-GCM", iv: v, additionalData: enc(id + "|" + rev) }, k, enc(JSON.stringify(obj)));
  return { v: 1, for: id, rev, epk: b64(await c.subtle.exportKey("raw", eph.publicKey)), salt: b64(s), iv: b64(v), ct: b64(x) };
}
// mock records only: invented people and a mock enrollment
const u = Date.UTC(2026, 11, 15, 12), recs = {};
[{ id: "c-mock-1", t: "contact", name: "Avery Mockperson", firmName: "Bank of America", firm: "bank-of-america", pos: "Managing Director", stage: "Thank-you sent", identified: "2026-12-09", follow: "2027-01-25", pub: "p1" },
 { id: "c-mock-2", t: "contact", name: "Jordan Testcase", firmName: "Bank of America", firm: "bank-of-america", pos: "Analyst", stage: "Thank-you sent", identified: "2026-12-09", follow: "2027-01-25", pub: "p2" },
 { id: "v-mock-1", t: "conv", contact: "c-mock-1", date: "2026-12-09", type: "Event", status: "Held", counts: false, thanks: "2026-12-10" },
 { id: "o:nomura-freshman-summit", t: "opp", status: "Enrolled", verified: "2026-12-08" }].forEach((r) => { r.u = u; recs[r.id] = r; });
fs.writeFileSync(path.join(out, "seed.enc.json"), JSON.stringify(await seal({ v: 1, recs, tomb: {} }, "s-t recruiting v1")));
console.log("test vault", id);
