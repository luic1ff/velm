// Bookmarks of other browsers on this computer (Windows). Only reads, and only when the person asks.
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { safeUrl } = require('./address');

// All of these keep bookmarks the way Chrome does.
const LIKE_CHROME = [
  ['Google Chrome', 'LOCALAPPDATA', 'Google/Chrome/User Data'], ['Microsoft Edge', 'LOCALAPPDATA', 'Microsoft/Edge/User Data'],
  ['Brave', 'LOCALAPPDATA', 'BraveSoftware/Brave-Browser/User Data'], ['Vivaldi', 'LOCALAPPDATA', 'Vivaldi/User Data'],
  ['Yandex Browser', 'LOCALAPPDATA', 'Yandex/YandexBrowser/User Data'], ['Opera', 'APPDATA', 'Opera Software/Opera Stable']
];

const readJson = (file) => fs.readFile(file, 'utf8').then((t) => JSON.parse(t.replace(/^\uFEFF/, '')), () => null);
const folders = (dir) => fs.readdir(dir, { withFileTypes: true }).then((list) => list.filter((e) => e.isDirectory()).map((e) => e.name), () => []);
const has = (file) => fs.access(file).then(() => true, () => false);

// One line per address; bookmarklets and inner pages of browsers are left out.
function tidy(list) {
  const seen = new Set(), out = [];
  for (const { url, title, folder } of list) {
    const safe = safeUrl(url);
    if (!safe || seen.has(safe)) continue;
    seen.add(safe);
    out.push({ url: safe, title: String(title || '').slice(0, 300), color: null, ...(folder ? { folder: String(folder).slice(0, 100) } : {}) });
  }
  return out;
}

async function chromeMarks(file) {
  const roots = (await readJson(file))?.roots || {}, list = [];
  const walk = (node, folder) => {
    for (const child of Array.isArray(node?.children) ? node.children : []) {
      if (child.type === 'url') list.push({ url: child.url, title: child.name, folder });
      else if (child.type === 'folder') walk(child, child.name);
    }
  };
  [roots.bookmark_bar, roots.other, roots.synced].forEach((root) => walk(root, ''));
  return tidy(list);
}

// Firefox keeps its file open, so a copy is read.
async function firefoxMarks(file) {
  const { DatabaseSync } = require('node:sqlite');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'velm-import-'));
  try {
    const copy = path.join(dir, 'places.sqlite');
    await fs.copyFile(file, copy);
    await fs.copyFile(file + '-wal', copy + '-wal').catch(() => {});
    const db = new DatabaseSync(copy);
    try {
      const rows = db.prepare(`SELECT p.url, b.title, f.title AS folder, f.guid, g.guid AS above FROM moz_bookmarks b
        JOIN moz_places p ON p.id = b.fk JOIN moz_bookmarks f ON f.id = b.parent LEFT JOIN moz_bookmarks g ON g.id = f.parent
        WHERE b.type = 1 ORDER BY f.guid = 'toolbar_____' DESC, b.parent, b.position`).all();
      return tidy(rows.filter((r) => r.above !== 'tags________').map((r) => ({ ...r, folder: /^[a-z]+_+$/.test(r.guid) ? '' : r.folder })));
    } finally { db.close(); }
  } finally { await fs.rm(dir, { recursive: true, force: true, maxRetries: 5 }).catch(() => {}); }
}

// [{ name, items }], only those that have bookmarks.
async function findBrowsers() {
  const found = [];
  const add = async (name, sources) => {
    const full = [];
    for (const { label, read } of sources) {
      const items = await read().catch((error) => { console.error('import', name, error.message); return []; });
      if (items.length) full.push({ label, items });
    }
    full.forEach(({ label, items }) => found.push({ name: full.length > 1 && label ? `${name}, ${label}` : name, items }));
  };
  if (process.platform !== 'win32') return found;
  for (const [name, root, place] of LIKE_CHROME) {
    if (!process.env[root]) continue;
    const base = path.join(process.env[root], place), sources = [];
    const people = (await readJson(path.join(base, 'Local State')))?.profile?.info_cache || {};
    for (const dir of ['', ...(await folders(base)).filter((d) => d === 'Default' || /^Profile \d+$/.test(d))]) {
      const file = path.join(base, dir, 'Bookmarks');
      if (await has(file)) sources.push({ label: String(people[dir]?.name || dir).slice(0, 60), read: () => chromeMarks(file) });
    }
    await add(name, sources);
  }
  if (process.env.APPDATA) {
    const base = path.join(process.env.APPDATA, 'Mozilla/Firefox/Profiles'), sources = [];
    for (const dir of await folders(base)) {
      const file = path.join(base, dir, 'places.sqlite');
      if (await has(file)) sources.push({ label: dir.replace(/^[^.]*\./, ''), read: () => firefoxMarks(file) });
    }
    await add('Firefox', sources);
  }
  return found;
}

module.exports = { findBrowsers };
