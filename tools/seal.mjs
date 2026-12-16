// Seals the dossier, or the recruiting seed, for the site. Usage:
//   node tools/seal.mjs <vault.json> <plain.json> <out.json> <rev> [dossier|recruiting]
// "recruiting" seals with the recruiting store's label, for assets/recruiting-seed.enc.json; the default is the dossier.
// vault.json is the record the Dossier page saved on the "state" branch. Only its public key is used here,
// so this script can lock profiles but can never open them. Keep plain.json outside the repository folder.
import { webcrypto as c } from "node:crypto";
import fs from "node:fs";

const [vaultPath, plainPath, outPath, rev, purpose = "dossier"] = process.argv.slice(2);
const INFO = { dossier: "s-t dossier v1", recruiting: "s-t recruiting v1" }[purpose];
if (!INFO) { console.error("purpose must be dossier or recruiting"); process.exit(2); }
if (!vaultPath || !plainPath || !outPath || rev === undefined) { console.error("usage: seal.mjs <vault.json> <plain.json> <out.json> <rev>"); process.exit(2); }
const b64 = (u) => Buffer.from(u).toString("base64");
const vault = JSON.parse(fs.readFileSync(vaultPath, "utf8"));
const pubRaw = Buffer.from(vault.pub, "base64");
const id = b64(await c.subtle.digest("SHA-256", pubRaw)).slice(0, 16);
if (vault.v !== 1 || id !== vault.id) { console.error("vault record does not match its own key; nothing written"); process.exit(1); }

const text = fs.readFileSync(plainPath, "utf8");
JSON.parse(text); // refuse to seal something the page could not read
// pad to a multiple of 4 KB so the file size says little about how much is inside
let plain = Buffer.from(text, "utf8");
plain = Buffer.concat([plain, Buffer.alloc((4096 - (plain.length % 4096)) % 4096, 0x20)]);

const curve = { name: "ECDH", namedCurve: "P-256" };
const pub = await c.subtle.importKey("raw", pubRaw, curve, false, []);
const eph = await c.subtle.generateKey(curve, true, ["deriveBits"]);
const bits = await c.subtle.deriveBits({ name: "ECDH", public: pub }, eph.privateKey, 256);
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const hk = await c.subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
const key = await c.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt, info: new TextEncoder().encode(INFO) }, hk, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = await c.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(vault.id + "|" + rev) }, key, plain);
const box = { v: 1, for: vault.id, rev: String(rev), epk: b64(await c.subtle.exportKey("raw", eph.publicKey)), salt: b64(salt), iv: b64(iv), ct: b64(ct) };
fs.writeFileSync(outPath, JSON.stringify(box) + "\n");
console.log("sealed", plain.length, "bytes for vault", vault.id, "rev", String(rev), "as", purpose);
