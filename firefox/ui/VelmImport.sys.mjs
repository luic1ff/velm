/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// What other browsers on this computer keep (Windows). Only reads, and only when the person asks.
// Firefox: bookmarks, history, passwords and cookies (with them one stays signed in). Browsers like Chrome: bookmarks and history, the rest they lock for themselves.
const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  Sqlite: "resource://gre/modules/Sqlite.sys.mjs", PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs", LoginHelper: "resource://gre/modules/LoginHelper.sys.mjs",
  VelmKeys: "chrome://browser/content/velm/VelmKeys.sys.mjs",
});
const LIKE_CHROME = [
  ["Google Chrome", "LOCALAPPDATA", ["Google", "Chrome", "User Data"]], ["Microsoft Edge", "LOCALAPPDATA", ["Microsoft", "Edge", "User Data"]],
  ["Brave", "LOCALAPPDATA", ["BraveSoftware", "Brave-Browser", "User Data"]], ["Vivaldi", "LOCALAPPDATA", ["Vivaldi", "User Data"]],
  ["Yandex Browser", "LOCALAPPDATA", ["Yandex", "YandexBrowser", "User Data"]], ["Opera", "APPDATA", ["Opera Software", "Opera Stable"]],
];
const readJson = async (file) => { try { return JSON.parse((await IOUtils.readUTF8(file)).replace(/^\uFEFF/, "")); } catch { return null; } };
const folders = async (dir) => { try { return (await IOUtils.getChildren(dir)).map((f) => PathUtils.filename(f)); } catch { return []; } };

// One line per address; bookmarklets and inner pages of browsers are left out.
function tidy(list) {
  const seen = new Set(), out = [];
  for (const { url, title, folder } of list) {
    const safe = /^https?:/i.test(url) && URL.parse(url)?.href;
    if (!safe || seen.has(safe)) continue;
    seen.add(safe);
    out.push({ url: safe, title: String(title || "").slice(0, 300), folder: String(folder || "").slice(0, 100) });
  }
  return out;
}

async function chromeMarks(file) {
  const roots = (await readJson(file))?.roots || {}, list = [];
  const walk = (node, folder) => {
    for (const child of Array.isArray(node?.children) ? node.children : []) {
      if (child.type == "url") list.push({ url: child.url, title: child.name, folder });
      else if (child.type == "folder") walk(child, child.name);
    }
  };
  [roots.bookmark_bar, roots.other, roots.synced].forEach((root) => walk(root, ""));
  return tidy(list);
}

// Browsers keep their files open, so a copy is read; it is gone right after that.
async function inCopy(file, use) {
  const dir = await IOUtils.createUniqueDirectory(PathUtils.tempDir, "velm-import");
  try {
    const copy = PathUtils.join(dir, "copy.sqlite");
    await IOUtils.copy(file, copy);
    await IOUtils.copy(file + "-wal", copy + "-wal").catch(() => {});
    const db = await lazy.Sqlite.openConnection({ path: copy });
    try { return await use(async (sql) => (await db.execute(sql)).map((r) => (name) => r.getResultByName(name))); } finally { await db.close(); }
  } finally { await IOUtils.remove(dir, { recursive: true, ignoreAbsent: true }).catch(() => {}); }
}

const MOST = 50000, EACH = 10; // visits; more would only make the search slower
// rows: newest first, [{ url, title, date in milliseconds, kind }] -> pages as the engine takes them
function pagesOf(rows) {
  const pages = new Map(), now = Date.now();
  for (const { url, title, date, kind } of rows) {
    const safe = /^https?:/i.test(url) && URL.parse(url)?.href;
    if (!safe || !(date > 0) || date > now) continue;
    let page = pages.get(safe);
    if (!page) pages.set(safe, (page = { url: safe, title: String(title || "").slice(0, 300) || undefined, visits: [] }));
    if (page.visits.length < EACH) page.visits.push({ date: new Date(date), transition: kind });
  }
  return [...pages.values()];
}

const firefoxMarks = (file) => inCopy(file, async (all) => tidy((await all(`SELECT p.url, b.title, f.title AS folder, f.guid, g.guid AS above FROM moz_bookmarks b
  JOIN moz_places p ON p.id = b.fk JOIN moz_bookmarks f ON f.id = b.parent LEFT JOIN moz_bookmarks g ON g.id = f.parent
  WHERE b.type = 1 ORDER BY f.guid = 'toolbar_____' DESC, b.parent, b.position`)).filter((r) => r("above") != "tags________").map((r) => ({ url: r("url"), title: r("title"), folder: /^[a-z]+_+$/.test(r("guid")) ? "" : r("folder") }))));
const firefoxHistory = (file) => inCopy(file, async (all) => pagesOf((await all(`SELECT p.url, p.title, v.visit_date AS date, v.visit_type AS kind FROM moz_historyvisits v JOIN moz_places p ON p.id = v.place_id
  WHERE p.hidden = 0 AND v.visit_type NOT IN (4, 8) ORDER BY v.visit_date DESC LIMIT ${MOST}`)).map((r) => ({ url: r("url"), title: r("title"), date: r("date") / 1000, kind: r("kind") == 2 ? 2 : 1 }))));
const chromeHistory = (file) => inCopy(file, async (all) => pagesOf((await all(`SELECT u.url, u.title, v.visit_time AS date, v.transition & 255 AS kind FROM visits v JOIN urls u ON u.id = v.url
  WHERE u.hidden = 0 ORDER BY v.visit_time DESC LIMIT ${MOST}`)).map((r) => ({ url: r("url"), title: r("title"), date: r("date") / 1000 - 11644473600000, kind: r("kind") == 1 ? 2 : 1 }))));
const countIn = (file, sql) => inCopy(file, async (all) => Number((await all(sql))[0]("n"))).catch((error) => { console.error("velm: import", error); return 0; });

const siteOf = (host) => { const bare = host.replace(/^\./, ""); try { return Services.eTLD.getBaseDomainFromHost(bare); } catch { return bare; } };
// Newer Firefox keeps passwords in logins.db, older in logins.json; after the change both can lie there, and the settings tell which one is alive.
async function firefoxLogins(dir) {
  const fresh = PathUtils.join(dir, "logins.db"), old = PathUtils.join(dir, "logins.json"), web = (l) => /^https?:/.test(l.hostname);
  const isFresh = (await IOUtils.exists(fresh)) && (!(await IOUtils.exists(old)) || /"signon\.storage\.rust\.active", true/.test(await IOUtils.readUTF8(PathUtils.join(dir, "prefs.js")).catch(() => "")));
  if (!isFresh) return ((await readJson(old))?.logins || []).filter((l) => web(l) && l.encryptedPassword);
  const FIELDS = "origin, httpRealm, formActionOrigin, usernameField, passwordField, timesUsed, timeCreated, timeLastUsed, timePasswordChanged, secFields";
  return inCopy(fresh, async (all) => (await all(`SELECT ${FIELDS} FROM loginsL WHERE is_deleted = 0 UNION ALL SELECT ${FIELDS} FROM loginsM WHERE is_overridden = 0`)).map((r) => ({
    hostname: r("origin"), httpRealm: r("httpRealm"), formSubmitURL: r("formActionOrigin"), usernameField: r("usernameField"), passwordField: r("passwordField"), both: r("secFields"),
    timesUsed: r("timesUsed"), timeCreated: r("timeCreated"), timeLastUsed: r("timeLastUsed") || r("timeCreated"), timePasswordChanged: r("timePasswordChanged"),
  })).filter((l) => web(l) && l.both));
}

// What there is in one profile of Firefox: how much of each kind, and how to get it.
async function firefoxProfile(dir) {
  const places = PathUtils.join(dir, "places.sqlite"), jar = PathUtils.join(dir, "cookies.sqlite"), has = (f) => IOUtils.exists(f);
  const items = (await has(places)) ? await firefoxMarks(places).catch((error) => { console.error("velm: import", error); return []; }) : [];
  const count = {
    marks: items.length,
    history: (await has(places)) ? await countIn(places, "SELECT COUNT(DISTINCT p.id) AS n FROM moz_historyvisits v JOIN moz_places p ON p.id = v.place_id WHERE p.hidden = 0 AND v.visit_type NOT IN (4, 8) AND p.url >= 'http' AND p.url < 'httq'") : 0,
    passwords: (await has(PathUtils.join(dir, "key4.db"))) ? (await firefoxLogins(dir)).length : 0,
    signed: (await has(jar)) ? await countIn(jar, "SELECT COUNT(DISTINCT ltrim(host, '.')) AS n FROM moz_cookies WHERE originAttributes = ''") : 0,
  };
  return {
    items, count, history: () => firefoxHistory(places),
    passwords: async (askWord) => {
      const file = PathUtils.join(dir, "key4.db"), bytes = (v) => Uint8Array.from(v);
      const rows = await inCopy(file, async (all) => {
        const [head] = await all("SELECT item1, item2 FROM metadata WHERE id = 'password'");
        return { salt: bytes(head("item1")), check: bytes(head("item2")), keys: (await all("SELECT a3, a11, a102 FROM nssPrivate WHERE a11 IS NOT NULL")).map((r) => ({ name: new TextDecoder().decode(bytes(r("a3") || [])), id: bytes(r("a102") || []), blob: bytes(r("a11")) })) };
      });
      let open = await lazy.VelmKeys.open(rows);
      for (let i = 0; !open && i < 3; i++) { const word = await askWord(i > 0); if (word === null) break; open = await lazy.VelmKeys.open(rows, word); }
      if (!open) return null;
      const out = [], kept = await firefoxLogins(dir);
      for (const l of kept) try {
        out.push({ origin: l.hostname, formActionOrigin: l.httpRealm === null || l.httpRealm === undefined ? l.formSubmitURL ?? "" : null, httpRealm: l.httpRealm ?? null, ...(l.both ? await open.both(l.both) : { username: await open(l.encryptedUsername), password: await open(l.encryptedPassword) }),
          usernameElement: l.usernameField || "", passwordElement: l.passwordField || "", timeCreated: l.timeCreated, timeLastUsed: l.timeLastUsed, timePasswordChanged: l.timePasswordChanged, timesUsed: l.timesUsed });
      } catch { console.error("velm: import: a password could not be read"); } // nothing about it goes into the log
      if (!out.length && kept.length) throw new Error("no password could be read");
      return out;
    },
    cookies: () => inCopy(jar, async (all) => {
      const now = Date.now();
      return (await all("SELECT * FROM moz_cookies WHERE originAttributes = ''")).map((r) => { // the ones of containers and of frames inside other sites stay where they are
        const get = (name) => { try { return r(name); } catch { return null; } }, end = Number(get("expiry"));
        return { host: get("host"), path: get("path") || "/", name: get("name"), value: get("value"), secure: !!get("isSecure"), http: !!get("isHttpOnly"), end: end > 1e11 ? end : end * 1000, same: get("sameSite"), scheme: get("schemeMap") || 0 };
      }).filter((c) => c.host && c.end > now);
    }),
  };
}

export const VelmImport = {
  // [{ name, items (bookmarks), count: { marks, history, passwords, signed }, history(), passwords(askWord), cookies() }], only those that have something.
  async find() {
    const found = [];
    const add = async (name, sources) => {
      const full = [];
      for (const { label, read, place } of sources) {
        const it = await read().catch((error) => { console.error("velm: import", name, error); return null; });
        if (it && Object.values(it.count).some(Boolean)) full.push({ label, it, opened: place ? await IOUtils.stat(place).then((s) => s.lastModified, () => 0) : 0 });
      }
      full.sort((a, b) => b.opened - a.opened); // the one in use comes first
      full.forEach(({ label, it, opened }, i) => found.push({ name, ...(full.length > 1 ? { number: i + 1, person: label, opened } : {}), ...it }));
    };
    if (Services.appinfo.OS != "WINNT") return found;
    const roaming = Services.env.get("APPDATA"), local = Services.env.get("LOCALAPPDATA"), mine = PathUtils.profileDir.toLowerCase(), profiles = [];
    const homes = roaming ? [PathUtils.join(roaming, "Mozilla", "Firefox", "Profiles")] : [];
    if (local) for (const pack of (await folders(PathUtils.join(local, "Packages"))).filter((d) => d.startsWith("Mozilla.Firefox"))) homes.push(PathUtils.join(local, "Packages", pack, "LocalCache", "Roaming", "Mozilla", "Firefox", "Profiles")); // from the Microsoft Store
    for (const base of homes) for (const dir of await folders(base)) {
      const place = PathUtils.join(base, dir);
      if (place.toLowerCase() != mine && (await IOUtils.exists(PathUtils.join(place, "places.sqlite")))) profiles.push({ label: "", place: PathUtils.join(place, "places.sqlite"), read: () => firefoxProfile(place) });
    }
    await add("Firefox", profiles);
    for (const [name, root, place] of LIKE_CHROME) {
      const home = Services.env.get(root);
      if (!home) continue;
      const base = PathUtils.join(home, ...place), sources = [];
      const people = (await readJson(PathUtils.join(base, "Local State")))?.profile?.info_cache || {};
      for (const dir of ["", ...(await folders(base)).filter((d) => d == "Default" || /^Profile \d+$/.test(d))]) {
        const at = dir ? PathUtils.join(base, dir) : base, marks = PathUtils.join(at, "Bookmarks"), past = PathUtils.join(at, "History"), hasPast = await IOUtils.exists(past);
        if (!hasPast && !(await IOUtils.exists(marks))) continue;
        sources.push({ label: String(people[dir]?.name || "").slice(0, 60), place: hasPast ? past : marks, read: async () => {
          const items = await chromeMarks(marks);
          return { items, count: { marks: items.length, history: hasPast ? await countIn(past, "SELECT COUNT(*) AS n FROM urls WHERE hidden = 0 AND url >= 'http' AND url < 'httq'") : 0, passwords: 0, signed: 0 }, history: () => chromeHistory(past) };
        } });
      }
      await add(name, sources);
    }
    return found;
  },
  // Each adds what is missing and never replaces what Velm already has. They give back how much is new.
  async addHistory(all) {
    const db = await lazy.PlacesUtils.promiseDBConnection(), here = new Set(); // the engine itself would write the same visit twice
    await db.execute("SELECT p.url, v.visit_date AS date FROM moz_historyvisits v JOIN moz_places p ON p.id = v.place_id", null, (r) => here.add(Math.floor(r.getResultByName("date") / 1000) + " " + r.getResultByName("url")));
    const pages = all.map((p) => ({ ...p, visits: p.visits.filter((v) => !here.has(v.date.getTime() + " " + p.url)) })).filter((p) => p.visits.length);
    for (let i = 0; i < pages.length; i += 400) await lazy.PlacesUtils.history.insertMany(pages.slice(i, i + 400)).catch((error) => console.error("velm: import: history", error.message));
    return pages.length;
  },
  async addPasswords(list) {
    return (await lazy.LoginHelper.maybeImportLogins(list)).filter((r) => r.result == "added").length;
  },
  addCookies(list) {
    const here = new Set(Services.cookies.cookies.map((c) => siteOf(c.host))), came = new Set(); // half of one visit and half of another would sign one out of both
    for (const c of list) {
      if (here.has(siteOf(c.host))) continue;
      try {
        Services.cookies.add(c.host, c.path, c.name, c.value, c.secure, c.http, false, Services.cookies.maybeCapExpiry(c.end), {}, [0, 1, 2].includes(c.same) ? c.same : Ci.nsICookie.SAMESITE_UNSET, c.scheme || (c.secure ? Ci.nsICookie.SCHEME_HTTPS : Ci.nsICookie.SCHEME_HTTP), false);
        came.add(c.host.replace(/^\./, ""));
      } catch { /* one the engine does not like */ }
    }
    return came.size;
  },
};
