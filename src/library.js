// What Velm remembers: history, bookmarks, downloads. Plain JSON files in the profile folder.
const { app, dialog, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { say } = require('./lang');
const { readableAddress, safeUrl } = require('./address');

const SHOWN = 20 * 1000; // how long a ready file stays on the island
const MAX_HISTORY = 5000, MAX_DOWNLOADS = 200;
const RUNS_CODE = /\.(exe|msi|msix|appx|bat|cmd|com|scr|pif|ps1|vbs|vbe|js|jse|wsf|wsh|hta|cpl|jar|reg|lnk|url|dll|iso|img|vhdx?)$/i;

class Store {
  constructor(file) {
    this.file = file;
    this.timer = null;
    this.items = [];
    if (!file) return; // a private window remembers nothing
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch { return; }
    try {
      const items = JSON.parse(text);
      if (Array.isArray(items)) this.items = items;
    } catch {
      try { fs.renameSync(file, file + '.bad'); } catch { /* nothing to keep */ }
    }
  }

  save() { if (this.file && !this.frozen) this.timer ??= setTimeout(() => this.write(), 5000); }

  // The usual way: the disk works in the background and pages do not wait for it.
  async write() {
    this.timer = null;
    this.version = (this.version || 0) + 1;
    const { version } = this, draft = this.file + '.draft';
    try {
      await fs.promises.writeFile(draft, JSON.stringify(this.items));
      if (version === this.version) await fs.promises.rename(draft, this.file);
    } catch (error) { console.error('Не удалось сохранить', path.basename(this.file), error.message); }
  }

  // On exit and after clearing: at once.
  flush(force = false) {
    if (!this.file || this.frozen || (!this.timer && !force)) return;
    clearTimeout(this.timer);
    this.timer = null;
    this.version = (this.version || 0) + 1;
    try {
      fs.writeFileSync(this.file + '.new', JSON.stringify(this.items));
      fs.renameSync(this.file + '.new', this.file);
    } catch (error) { console.error('Не удалось сохранить', path.basename(this.file), error.message); }
  }
}

const texts = new WeakMap(); // item → what is searched in; reading addresses anew for each letter typed is slow
function textOf(item) {
  let text = texts.get(item);
  if (!text) texts.set(item, text = `${item.title} ${readableAddress(item.url)} ${item.folder || ''}`.toLowerCase());
  return text;
}
const matches = (item, q) => !q || textOf(item).includes(q);
const day = (time) => new Date(time).toDateString();

const hosts = new WeakMap(); // item → [host, origin]
function hostOfItem(item) {
  let host = hosts.get(item);
  if (!host) {
    try { const u = new URL(item.url); host = [u.host.replace(/^www\./, ''), u.origin + '/']; } catch { host = ['', '']; }
    hosts.set(item, host);
  }
  return host;
}

class History extends Store {
  // The site visited most whose name starts like this.
  site(q, more = []) {
    const seen = new Map();
    for (const item of [...more, ...this.items]) {
      const [host, url] = hostOfItem(item);
      if (!host.startsWith(q)) continue;
      const known = seen.get(host);
      if (known) known.count++;
      else seen.set(host, { host, url, color: item.color, count: 1 });
    }
    return [...seen.values()].sort((a, b) => b.count - a.count)[0] || null;
  }

  // One line per page per day, newest first.
  visit(url, title, color) {
    const time = Date.now(), today = day(time);
    const old = this.items.findIndex((i) => i.url === url && day(i.time) === today);
    if (old >= 0) this.items.splice(old, 1);
    this.items.unshift({ url, title, color, time });
    this.items.length = Math.min(this.items.length, MAX_HISTORY);
    this.save();
  }

  // The title and the colour arrive after the visit itself.
  update(url, change) {
    const item = this.items.slice(0, 50).find((i) => i.url === url);
    if (!item || Object.entries(change).every(([key, value]) => item[key] === value)) return;
    Object.assign(item, change);
    texts.delete(item);
    this.save();
  }

  // Prepares the search a little at a time, while nothing else happens.
  warm(at = 0) {
    this.items.slice(at, at + 200).forEach((item) => { textOf(item); hostOfItem(item); });
    if (at + 200 < this.items.length) setTimeout(() => this.warm(at + 200), 30).unref?.();
  }

  find(q, limit) {
    const found = [];
    for (const item of this.items) {
      if (matches(item, q)) found.push(item);
      if (found.length === limit) break;
    }
    return found;
  }

  forget({ url, time }) { this.items = this.items.filter((i) => i.url !== url || i.time !== time); this.save(); }
  clear() { this.items = []; this.flush(true); }
}

class Bookmarks extends Store {
  has(url) { return this.items.some((i) => i.url === url); }
  toggle({ url, title, color }) {
    if (this.has(url)) this.remove(url);
    else { this.items.unshift({ url, title, color }); this.save(); }
  }
  remove(url) { this.items = this.items.filter((i) => i.url !== url); this.save(); }
  // From another browser: one's own come first and stay as they are. Returns how many were new.
  add(list) {
    const known = new Set(this.items.map((i) => i.url)), fresh = list.filter((i) => !known.has(i.url));
    this.items.push(...fresh);
    if (fresh.length) this.save();
    return fresh.length;
  }
  find(q) { return this.items.filter((i) => matches(i, q)); }
}

class Downloads extends Store {
  constructor(file, { getWindow, askPlace, changed }) {
    super(file);
    Object.assign(this, { getWindow, askPlace, changed });
    this.live = new Map(); // id → DownloadItem
    this.nextId = Math.max(0, ...this.items.map((i) => i.id)) + 1;
    this.last = null; // what has just ended: { id, until, icon }
    this.fresh = false; // something was downloaded since the list was last opened
    this.items.forEach((i) => { if (i.state === 'going') i.state = 'failed'; });
  }

  add(item) {
    const entry = { id: this.nextId++, name: path.basename(item.getFilename()) || say('файл'), url: item.getURL(), file: '', state: 'going', paused: false, got: 0, total: item.getTotalBytes(), time: Date.now() };
    if (!safeUrl(entry.url)) entry.url = '';
    if (this.askPlace()) item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), entry.name) });
    else {
      entry.file = this.freeName(entry.name);
      item.setSavePath(entry.file);
    }
    this.live.set(entry.id, item);
    this.items.unshift(entry);
    this.items.length = Math.min(this.items.length, MAX_DOWNLOADS);
    this.fresh = true;
    const read = () => {
      entry.got = item.getReceivedBytes();
      entry.total = item.getTotalBytes();
      entry.paused = item.isPaused();
      entry.file = item.getSavePath() || entry.file;
      if (entry.file) entry.name = path.basename(entry.file);
    };
    item.on('updated', () => { read(); this.changed(); });
    item.once('done', (event, state) => {
      read();
      entry.paused = false;
      entry.state = { completed: 'done', cancelled: 'cancelled' }[state] || 'failed';
      this.live.delete(entry.id);
      if (state === 'completed') this.mark(entry.file);
      if (state !== 'cancelled') {
        const last = this.last = { id: entry.id, until: Date.now() + SHOWN, icon: null };
        if (state === 'completed') app.getFileIcon(entry.file).then((icon) => { last.icon = icon; }, () => {});
        setTimeout(() => this.changed(), SHOWN + 50).unref?.();
      }
      this.save();
      this.changed();
    });
    this.save();
    this.changed();
  }

  // Never replaces a file that is already there.
  freeName(name) {
    const dir = app.getPath('downloads'), { name: base, ext } = path.parse(name);
    const busy = new Set(this.items.filter((i) => i.state === 'going').map((i) => i.file));
    for (let n = 0; ; n++) {
      const file = path.join(dir, n ? `${base} (${n})${ext}` : name);
      if (!busy.has(file) && !fs.existsSync(file)) return file;
    }
  }

  // Tells Windows the file came from the internet, so SmartScreen checks it.
  mark(file) {
    if (process.platform === 'win32') fs.writeFile(file + ':Zone.Identifier', '[ZoneTransfer]\r\nZoneId=3\r\n', () => {});
  }

  get going() { return this.items.filter((i) => i.state === 'going'); }

  // For the island: what is being downloaded, then for a while the ready file.
  get latest() {
    const [entry] = this.going, last = this.last;
    const show = entry || (last && Date.now() < last.until && this.items.find((i) => i.id === last.id));
    if (!show) return null;
    return { id: show.id, title: show.name, state: show.state, paused: show.paused, progress: entry ? this.progress : 1, more: Math.max(0, this.going.length - 1) };
  }

  get progress() {
    const going = this.going, total = going.reduce((sum, i) => sum + i.total, 0);
    if (!going.length) return null;
    return total ? Math.min(1, going.reduce((sum, i) => sum + i.got, 0) / total) : 0;
  }

  async act(id, name) {
    const entry = this.items.find((i) => i.id === id), item = this.live.get(id);
    if (!entry) return;
    if (name === 'pause' && item) { if (item.isPaused()) item.resume(); else item.pause(); entry.paused = item.isPaused(); }
    if (name === 'cancel') item?.cancel();
    if (name === 'hide') this.last = null;
    if (name === 'remove' && !item) this.items = this.items.filter((i) => i !== entry);
    if (name === 'folder' && entry.file) shell.showItemInFolder(entry.file);
    if (name === 'open' && entry.state === 'done') await this.open(entry);
    this.save();
    this.changed();
  }

  async open({ file, name }) {
    const win = this.getWindow();
    if (!fs.existsSync(file)) return dialog.showMessageBox(win, { type: 'info', title: 'Velm', message: say('Файла больше нет'), detail: say('Его удалили или переместили.'), buttons: [say('Понятно')] });
    if (RUNS_CODE.test(name)) {
      const { response } = await dialog.showMessageBox(win, {
        type: 'warning', title: 'Velm', noLink: true, message: say('Запустить «{name}»?', { name }),
        detail: say('Это программа. Запускайте её, только если доверяете сайту, с которого она скачана.'),
        buttons: [say('Не запускать'), say('Запустить')], defaultId: 0, cancelId: 0
      });
      if (response !== 1) return;
    }
    shell.openPath(file);
  }
}

module.exports = { History, Bookmarks, Downloads };
