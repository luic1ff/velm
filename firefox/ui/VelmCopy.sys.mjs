/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// A copy of what a person has gathered in Velm: bookmarks, settings, the shelf, and the passwords if a password for the copy was given.
// One file in Documents\Velm, by hand or by itself once a week. The last three are kept.
Cu.importGlobalProperties(["crypto"]);
const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
  VelmLater: "chrome://browser/content/velm/VelmLater.sys.mjs",
  setInterval: "resource://gre/modules/Timer.sys.mjs",
});
const ON = "velm.copy.on", AT = "velm.copy.at", LOCK = "velm.copy.lock", DIR = "velm.copy.dir"; // the last one is only for the checks
const WEEK = 7 * 864e5, OURS = /^Velm \d{4}-\d\d-\d\d\.json$/, MOST = 60e6, ROUNDS = 600000;
// Nothing else is taken from a file: it may have come from someone else.
const KEPT = ["accent.dark", "accent.light", "accent.mix", "ai", "apps", "dark", "engine", "engine.own", "equal", "favourites", "google", "hints", "keys", "language", "layout", "live", "motion", "pass", "pet", "pet.wear", "pins", "quick", "saver", "shelf", "side.narrow", "side.width", "size", "snap.key", "tabs.mark", "theme.from", "theme.time", "theme.to", "translate.always", "update.auto"].map((n) => "velm." + n);

const P = Services.prefs, code = new TextEncoder(), read = new TextDecoder();
const pack = (bytes) => { let s = ""; bytes = new Uint8Array(bytes); for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s); };
const open = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const dir = () => P.getStringPref(DIR, "") || PathUtils.join(Services.dirsvc.get("Docs", Ci.nsIFile).path, "Velm");

// The weekly copy is made when nobody is there to type a password. So it is locked with a public key, and the private one lies in the file under the password.
async function keyFrom(password, salt) {
  const base = await crypto.subtle.importKey("raw", code.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ROUNDS }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
const RSA = { name: "RSA-OAEP", hash: "SHA-256" };
async function newLock(password) {
  const pair = await crypto.subtle.generateKey({ ...RSA, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["encrypt", "decrypt"]);
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const own = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFrom(password, salt), await crypto.subtle.exportKey("pkcs8", pair.privateKey));
  return { open: pack(await crypto.subtle.exportKey("spki", pair.publicKey)), own: pack(own), salt: pack(salt), iv: pack(iv) };
}
async function shut(lock, text) {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]), iv = crypto.getRandomValues(new Uint8Array(12));
  const to = await crypto.subtle.importKey("spki", open(lock.open), RSA, false, ["encrypt"]);
  return { own: lock.own, salt: lock.salt, iv: lock.iv, key: pack(await crypto.subtle.encrypt(RSA, to, await crypto.subtle.exportKey("raw", key))), at: pack(iv), data: pack(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, code.encode(text))) };
}
async function unlock(box, password) {
  const own = await crypto.subtle.decrypt({ name: "AES-GCM", iv: open(box.iv) }, await keyFrom(password, open(box.salt)), open(box.own)); // a wrong password stops here
  const mine = await crypto.subtle.importKey("pkcs8", own, RSA, false, ["decrypt"]);
  const key = await crypto.subtle.importKey("raw", await crypto.subtle.decrypt(RSA, mine, open(box.key)), "AES-GCM", false, ["decrypt"]);
  return read.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: open(box.at) }, key, open(box.data)));
}

const slim = (node) => (node.uri ? { title: node.title || "", url: node.uri } : node.typeCode == 2 ? { title: node.title || "", inside: (node.children || []).map(slim).filter(Boolean) } : null);
const readPref = (name) => ({ [P.PREF_STRING]: () => P.getStringPref(name), [P.PREF_BOOL]: () => P.getBoolPref(name), [P.PREF_INT]: () => P.getIntPref(name) })[P.getPrefType(name)]?.();
let busy = null, started = false;

export const VelmCopy = {
  async state() {
    const files = await this.files();
    return { on: P.getBoolPref(ON, true), locked: !!P.getStringPref(LOCK, ""), last: files[0]?.time || 0, dir: dir() };
  },
  async files() {
    const all = (await IOUtils.getChildren(dir(), { ignoreAbsent: true }).catch(() => [])).filter((f) => OURS.test(PathUtils.filename(f))).sort().reverse();
    return Promise.all(all.map(async (path) => ({ path, time: (await IOUtils.stat(path)).lastModified })));
  },
  set(on) { P.setBoolPref(ON, !!on); },
  async lock(password) { if (password) P.setStringPref(LOCK, JSON.stringify(await newLock(password))); else P.clearUserPref(LOCK); },

  make() { return (busy ||= this.reallyMake().finally(() => { busy = null; })); },
  async reallyMake() {
    const { bookmarks } = lazy.PlacesUtils, marks = [];
    for (const guid of [bookmarks.toolbarGuid, bookmarks.menuGuid, bookmarks.mobileGuid, bookmarks.unfiledGuid]) marks.push(...(slim({ typeCode: 2, children: (await lazy.PlacesUtils.promiseBookmarksTree(guid))?.children }).inside));
    await lazy.VelmLater.load();
    const it = { velm: 1, made: new Date().toISOString(), marks, later: lazy.VelmLater.list, settings: Object.fromEntries(KEPT.filter((n) => P.prefHasUserValue(n)).map((n) => [n, readPref(n)])) };
    const lock = P.getStringPref(LOCK, "");
    if (lock && Services.logins.isLoggedIn) { // with a main password of the engine not given yet the copy goes without the passwords
      const logins = (await Services.logins.getAllLogins()).map((l) => ({ origin: l.origin, action: l.formActionOrigin, realm: l.httpRealm, user: l.username, password: l.password }));
      it.passwords = await shut(JSON.parse(lock), JSON.stringify(logins));
    }
    const d = new Date(), name = `Velm ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`, path = PathUtils.join(dir(), name);
    await IOUtils.makeDirectory(dir(), { ignoreExisting: true });
    await IOUtils.writeUTF8(path, JSON.stringify(it), { tmpPath: path + ".tmp" });
    P.setIntPref(AT, Math.floor(Date.now() / 1000));
    for (const old of (await this.files()).slice(3)) await IOUtils.remove(old.path);
    return path;
  },

  // Adds what is missing and takes nothing away. Returns how much came back; "password" asks for the password of the copy, "file" is not a copy at all.
  async bring(path, password = "") {
    let it;
    try { if ((await IOUtils.stat(path)).size > MOST) return "file"; it = JSON.parse(await IOUtils.readUTF8(path)); } catch { return "file"; }
    if (it?.velm !== 1 || !Array.isArray(it.marks)) return "file";
    let logins = [];
    if (it.passwords && password !== null) {
      if (!password) return "password";
      try { logins = JSON.parse(await unlock(it.passwords, password)); } catch { return "wrong"; }
    }
    const { bookmarks } = lazy.PlacesUtils, got = { marks: 0, later: 0, passwords: 0, settings: 0 };
    const known = new Set((await (await lazy.PlacesUtils.promiseDBConnection()).executeCached("SELECT h.url FROM moz_bookmarks b JOIN moz_places h ON h.id = b.fk")).map((r) => r.getResultByName("url")));
    const web = (url) => { try { return typeof url == "string" && /^(https?|file):/.test(url) ? Services.io.newURI(url).spec : ""; } catch { return ""; } };
    const lay = async (parentGuid, list, deep) => {
      if (deep > 20) return;
      for (const m of list) {
        if (Array.isArray(m?.inside)) {
          const fresh = (l) => l.some((x) => (Array.isArray(x?.inside) ? fresh(x.inside) : web(x?.url) && !known.has(web(x.url))));
          if (!fresh(m.inside)) continue;
          const title = String(m.title || "").slice(0, 300), near = [];
          const tree = await lazy.PlacesUtils.promiseBookmarksTree(parentGuid); near.push(...(tree?.children || []));
          const same = near.find((n) => n.typeCode == 2 && (n.title || "") == title);
          await lay(same?.guid || (await bookmarks.insert({ type: bookmarks.TYPE_FOLDER, parentGuid, title })).guid, m.inside, deep + 1);
        } else if (web(m?.url) && !known.has(web(m.url))) { await bookmarks.insert({ parentGuid, url: web(m.url), title: String(m.title || "").slice(0, 1000) }); got.marks++; }
      }
    };
    await lay(bookmarks.unfiledGuid, it.marks, 0);
    await lazy.VelmLater.load();
    const shelf = new Set(lazy.VelmLater.list.map((i) => i.url));
    for (const i of (Array.isArray(it.later) ? it.later : []).slice(0, 200).reverse()) if (lazy.VelmLater.clean(i) && !shelf.has(i.url)) { await lazy.VelmLater.add(i); got.later++; }
    for (const name of KEPT) {
      const v = it.settings?.[name], type = P.getPrefType(name);
      if (v === undefined || (type && typeof v != { [P.PREF_STRING]: "string", [P.PREF_BOOL]: "boolean", [P.PREF_INT]: "number" }[type])) continue;
      if (typeof v == "string") P.setStringPref(name, v); else if (typeof v == "boolean") P.setBoolPref(name, v); else if (Number.isInteger(v)) P.setIntPref(name, v); else continue;
      got.settings++;
    }
    if (logins.length) {
      const all = await Services.logins.getAllLogins();
      for (const l of logins) {
        if (typeof l?.origin != "string" || typeof l.password != "string" || !l.password || all.some((a) => a.origin == l.origin && a.username == l.user && a.httpRealm == l.realm)) continue;
        const login = Cc["@mozilla.org/login-manager/loginInfo;1"].createInstance(Ci.nsILoginInfo);
        login.init(l.origin, l.realm == null ? l.action ?? "" : null, l.realm ?? null, String(l.user ?? ""), l.password, "", "");
        await Services.logins.addLoginAsync(login).then(() => got.passwords++, () => {});
      }
    }
    return got;
  },

  // Looks once an hour. A new Velm has nothing to copy yet, its first week begins at the first start.
  start() {
    if (started) return;
    started = true;
    if (!P.getIntPref(AT, 0)) P.setIntPref(AT, Math.floor(Date.now() / 1000));
    lazy.setInterval(() => { if (P.getBoolPref(ON, true) && Date.now() - P.getIntPref(AT, 0) * 1000 > WEEK) this.make().catch((e) => console.error("velm: copy", e?.message)); }, 36e5);
  },
};
