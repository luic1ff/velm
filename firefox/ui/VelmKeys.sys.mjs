/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Opens the saved passwords of a Firefox profile for the person who moves to Velm: key4.db keeps the keys, logins.json or logins.db what they lock.
   The engine can do it only for its own profile. Nothing is written anywhere here. */
const join = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const sha1 = async (b) => new Uint8Array(await crypto.subtle.digest("SHA-1", b));
const hmac1 = async (key, b) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]), b));
const aes = async (key, iv, b) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-CBC", iv }, await crypto.subtle.importKey("raw", key, "AES-CBC", false, ["decrypt"]), b));

// ASN.1: [tag, content], where the content of a sequence is a list again.
function der(b) {
  let at = 0;
  const one = () => {
    const tag = b[at++]; let size = b[at++];
    if (size & 128) { let n = size & 127; size = 0; while (n--) size = size * 256 + b[at++]; }
    const end = at + size;
    if (!(end <= b.length)) throw new Error("der");
    if (tag == 0x30) { const list = []; while (at < end) list.push(one()); return list; }
    const body = b.subarray(at, end);
    at = end;
    return body;
  };
  return one();
}
const AES256 = "60864801650304012a", DES3 = "2a864886f70d0307", PBES2 = "2a864886f70d01050d", PBE_SHA1_DES3 = "2a864886f70d010c050103";

// ---- Triple DES: older Firefox locks with it, and WebCrypto does not know it.
const T = (s) => s.split(" ").map(Number);
const IP = [], FP = [];
for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { IP.push((r < 4 ? 58 + r * 2 : 57 + (r - 4) * 2) - c * 8); FP.push([40, 8, 48, 16, 56, 24, 64, 32][c] - r); }
const E = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) E.push(((i * 4 + j + 31) % 32) + 1);
const P = T("16 7 20 21 29 12 28 17 1 15 23 26 5 18 31 10 2 8 24 14 32 27 3 9 19 13 30 6 22 11 4 25");
const PC1 = T("57 49 41 33 25 17 9 1 58 50 42 34 26 18 10 2 59 51 43 35 27 19 11 3 60 52 44 36 63 55 47 39 31 23 15 7 62 54 46 38 30 22 14 6 61 53 45 37 29 21 13 5 28 20 12 4");
const PC2 = T("14 17 11 24 1 5 3 28 15 6 21 10 23 19 12 4 26 8 16 7 27 20 13 2 41 52 31 37 47 55 30 40 51 45 33 48 44 49 39 56 34 53 46 42 50 36 29 32");
const S = [
  "e4d12fb83a6c59070f74e2d1a6cb953841e8d62bfc973a50fc8249175b3ea06d", "f18e6b34972dc05a3d47f28ec01a69b50e7ba4d158c6932fd8a13f42b67c05e9",
  "a09e63f51dc7b428d709346a285ecbf1d6498f30b12c5ae71ad069874fe3b52c", "7de3069a1285bc4fd8b56f03472c1ae9a690cb7df13e52843f06a1d8945bc72e",
  "2c417ab6853fd0e9eb2c47d150fa3986421bad78f9c5630eb8c71e2d6f09a453", "c1af92680d34e75baf427c9561de0b389ef528c3704a1db6432c95fabe17608d",
  "4b2ef08d3c975a61d0b7491ae35c2f8614bdc37eaf6805926bd814a7950fe23c", "d2846fb1a93e50c71fd8a374c56b0e927b419ce206adf35821e74a8dfc90356b",
].map((s) => Array.from(s, (c) => parseInt(c, 16)));
const pick = (bits, table) => table.map((n) => bits[n - 1]);
const toBits = (b) => Array.from(b).flatMap((x) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (x >> i) & 1));
function schedule(key) {
  let k = pick(toBits(key), PC1); const out = [];
  for (const n of [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1]) {
    const c = k.slice(0, 28), d = k.slice(28);
    k = [...c.slice(n), ...c.slice(0, n), ...d.slice(n), ...d.slice(0, n)];
    out.push(pick(k, PC2));
  }
  return out;
}
function des(bits, keys) {
  const b = pick(bits, IP); let l = b.slice(0, 32), r = b.slice(32);
  for (const k of keys) {
    const x = pick(r, E).map((v, i) => v ^ k[i]), f = [];
    for (let i = 0; i < 8; i++) { const s = x.slice(i * 6, i * 6 + 6), v = S[i][(s[0] * 2 + s[5]) * 16 + s[1] * 8 + s[2] * 4 + s[3] * 2 + s[4]]; f.push((v >> 3) & 1, (v >> 2) & 1, (v >> 1) & 1, v & 1); }
    const next = pick(f, P).map((v, i) => v ^ l[i]);
    l = r; r = next;
  }
  return pick([...r, ...l], FP);
}
export function des3(key, iv, data) {
  const [a, b, c] = [0, 8, 16].map((i) => schedule(key.subarray(i, i + 8))), out = new Uint8Array(data.length);
  let last = iv;
  for (let at = 0; at < data.length; at += 8) {
    const block = data.subarray(at, at + 8), bits = des(des(des(toBits(block), c.toReversed()), b), a.toReversed());
    for (let i = 0; i < 8; i++) out[at + i] = bits.slice(i * 8, i * 8 + 8).reduce((n, v) => n * 2 + v, 0) ^ last[i];
    last = block;
  }
  const pad = out.at(-1);
  if (!(pad >= 1 && pad <= 8) || out.subarray(-pad).some((v) => v != pad)) throw new Error("padding");
  return out.subarray(0, -pad);
}

// What the password of the profile (mostly empty) locks inside key4.db.
async function unlock(blob, salt, password) {
  // The length of the salt tells the hash: 20 bytes in older profiles, 48 since a primary password is set in a newer one.
  const [[kind, how], body] = der(blob), hash = { 32: "SHA-256", 48: "SHA-384", 64: "SHA-512" }[salt.length] || "SHA-1";
  const first = new Uint8Array(await crypto.subtle.digest(hash, join(salt, new TextEncoder().encode(password))));
  if (hex(kind) == PBES2) {
    const [[, [grain, rounds]], [, iv]] = how;
    const base = await crypto.subtle.importKey("raw", first, "PBKDF2", false, ["deriveBits"]);
    const key = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: grain, iterations: rounds.reduce((n, v) => n * 256 + v, 0) }, base, 256));
    return aes(key, iv.length == 14 ? join([4, 14], iv) : iv, body); // NSS counts the head of the field as a part of it
  }
  if (hex(kind) == PBE_SHA1_DES3) {
    const grain = how[0], wide = join(grain, new Uint8Array(Math.max(0, 20 - grain.length))), chain = await sha1(join(first, grain));
    const k = join(await hmac1(chain, join(wide, grain)), await hmac1(chain, join(await hmac1(chain, wide), grain)));
    return des3(k.subarray(0, 24), k.subarray(-8), body);
  }
  throw new Error("an unknown lock: " + hex(kind));
}

export const VelmKeys = {
  // rows: { salt, check, keys: [{ name, id, blob }] } from key4.db. Null when the profile has a password of its own and this is not it.
  async open({ salt, check, keys }, password = "") {
    const seen = await unlock(check, salt, password).then((b) => new TextDecoder().decode(b), () => "");
    if (!seen.startsWith("password-check")) return null;
    const known = new Map();
    for (const { name, id, blob } of keys) try { const key = await unlock(blob, salt, password); known.set(name == "as-logins-key" ? name : hex(id) + key.length, key); } catch { /* not a key for passwords */ }
    const open = async (text) => {
      const [id, [kind, iv], body] = der(Uint8Array.fromBase64(text)), size = { [AES256]: 32, [DES3]: 24 }[hex(kind)], key = known.get(hex(id) + size); // both keys have the same number
      if (!key) throw new Error("no key");
      return new TextDecoder().decode(size == 32 ? await aes(key, iv, body) : des3(key, iv, body));
    };
    // logins.db: the name and the password together, in the form of JWE (AES-GCM with a key of its own).
    open.both = async (text) => {
      const [head, , iv, body, tag] = text.split("."), bin = (s) => Uint8Array.fromBase64(s, { alphabet: "base64url" });
      const key = await crypto.subtle.importKey("raw", known.get("as-logins-key").subarray(0, 32), "AES-GCM", false, ["decrypt"]);
      const both = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bin(iv), additionalData: new TextEncoder().encode(head) }, key, join(bin(body), bin(tag)))));
      return { username: both.u ?? both.username ?? "", password: both.p ?? both.password };
    };
    return open;
  },
};
