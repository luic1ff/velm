// Tabs: which exist, which are on screen, which sleep. Knows nothing about the UI.
const { WebContentsView } = require('electron');
const { EventEmitter } = require('node:events');
const { parseAddress, safeUrl } = require('./address');

const SLEEP_AFTER = 15 * 60 * 1000;
const HTTP_RETRY = new Set([-100, -101, -102, -107, -109, -118]);
const DARK_CSS = 'html{background:#fff!important;filter:invert(.92) hue-rotate(180deg)!important}img,video,canvas,picture>img,[style*="background-image"]{filter:invert(1) hue-rotate(180deg)!important}';
const IS_DARK = `(()=>{for(const e of [document.body,document.documentElement]){const c=e&&getComputedStyle(e).backgroundColor.match(/[\\d.]+/g);if(c&&(c[3]===undefined||+c[3]>.5))return (+c[0]*.3+ +c[1]*.59+ +c[2]*.11)<90}return false})()`;

class Tabs extends EventEmitter {
  constructor(win, session) {
    super();
    this.win = win;
    this.session = session;
    this.list = [];
    this.panes = [];
    this.active = 0;
    this.nextId = 1;
    this.closed = [];
    this.dark = false;
    this.engine = 'duckduckgo';
    this.fullscreen = 0;
    this.rects = [];
    this.timer = setInterval(() => this.sleepIdle(), 60 * 1000);
  }

  get(id) { return this.list.find((t) => t.id === id); }
  get current() { return this.get(this.active); }
  byContents(contentsId) { return this.list.find((t) => t.view && t.view.webContents.id === contentsId); }
  changed() { this.emit('change'); }

  // ---- opening and closing

  open({ url = null, title = '', color = null, asleep = false, background = false, upgraded = false } = {}) {
    const tab = { id: this.nextId++, url: url && safeUrl(url), title, color, asleep, view: null, loading: false, error: null, blocked: 0, usedAt: Date.now(), saved: null };
    const at = this.list.findIndex((t) => t.id === this.active);
    if (background && at >= 0) this.list.splice(at + 1, 0, tab);
    else this.list.push(tab);
    if (tab.url && !asleep) this.load(tab, tab.url, upgraded);
    if (!background) this.pick(tab.id);
    this.changed();
    return tab;
  }

  go(text, id = this.active) {
    const target = parseAddress(text, this.engine);
    const tab = this.get(id);
    if (target && tab) this.load(tab, target.url, target.upgraded);
  }

  load(tab, url, upgraded = false) {
    tab.asleep = false;
    tab.saved = null;
    tab.error = null;
    tab.url = url;
    tab.loading = true;
    tab.retryHttp = upgraded ? url.replace(/^https:/, 'http:') : null;
    this.ensureView(tab).webContents.loadURL(url).catch(() => {}); // reported by did-fail-load
    this.layout();
    this.changed();
  }

  close(id) {
    const at = this.list.findIndex((t) => t.id === id);
    if (at < 0 || (this.list.length === 1 && !this.list[0].url)) return; // the only empty tab: nothing to close
    const [tab] = this.list.splice(at, 1);
    if (tab.url) {
      this.closed.push({ url: tab.url, title: tab.title, color: tab.color });
      this.closed.splice(0, this.closed.length - 20);
    }
    if (this.fullscreen === id) this.setFullscreen(0);
    this.dropView(tab);
    const slot = this.panes.indexOf(id);
    if (slot >= 0 && this.panes.length > 1) {
      this.panes.splice(slot, 1);
      if (this.active === id) this.active = this.panes[0];
    } else if (slot >= 0) {
      this.panes = [];
      const next = this.list[Math.min(at, this.list.length - 1)];
      if (next) this.pick(next.id);
      else this.open();
    }
    this.layout();
    this.changed();
  }

  reopen() {
    const last = this.closed.pop();
    if (last) this.open(last);
  }

  // ---- choosing what is on screen

  pick(id) {
    const tab = this.get(id);
    if (!tab) return;
    const now = Date.now();
    if (this.current) this.current.usedAt = now;
    tab.usedAt = now;
    if (!this.panes.includes(id)) {
      const slot = Math.max(0, this.panes.indexOf(this.active));
      this.panes[slot] = id;
    }
    this.active = id;
    this.wake(tab);
    this.layout();
    this.focus();
    this.changed();
  }

  step(by) {
    const at = this.list.findIndex((t) => t.id === this.active);
    this.pick(this.list[(at + by + this.list.length) % this.list.length].id);
  }

  split() {
    if (this.panes.length > 1) this.panes = [this.active];
    else {
      const rest = this.list.filter((t) => t.id !== this.active);
      const other = rest.filter((t) => t.url).sort((a, b) => b.usedAt - a.usedAt)[0] || rest[0] || this.open({ background: true });
      this.panes = [this.active, other.id];
      this.wake(other);
    }
    this.layout();
    this.changed();
  }

  focus() {
    const tab = this.current;
    if (tab && tab.view && !tab.error) tab.view.webContents.focus();
    else this.win.webContents.focus();
  }

  // ---- history

  back() {
    const history = this.current?.view?.webContents.navigationHistory;
    if (history?.canGoBack()) history.goBack();
  }

  forward() {
    const history = this.current?.view?.webContents.navigationHistory;
    if (history?.canGoForward()) history.goForward();
  }

  reload(hard = false) {
    const tab = this.current;
    if (!tab?.url) return;
    if (tab.error || !tab.view) return this.load(tab, tab.url);
    if (hard) tab.view.webContents.reloadIgnoringCache();
    else tab.view.webContents.reload();
  }

  // ---- sleep

  sleep(tab) {
    if (!tab.view || this.panes.includes(tab.id)) return;
    const contents = tab.view.webContents;
    const history = contents.navigationHistory;
    if (!tab.error) tab.saved = { entries: history.getAllEntries(), index: history.getActiveIndex() };
    tab.asleep = true;
    tab.loading = false;
    this.dropView(tab);
    this.changed();
  }

  // Text typed into a page would be lost, a sound would stop: such tabs stay awake.
  busy(tab) { return tab.typed || tab.capture || tab.pip || tab.view.webContents.isCurrentlyAudible(); }

  sleepOthers() { this.list.forEach((t) => { if (t.view && !this.busy(t)) this.sleep(t); }); }

  sleepIdle() {
    const limit = Date.now() - SLEEP_AFTER;
    this.list.forEach((t) => {
      if (t.view && t.usedAt < limit && !this.busy(t)) this.sleep(t);
    });
  }

  wake(tab) {
    if (!tab.asleep) return;
    const saved = tab.saved;
    tab.asleep = false;
    tab.saved = null;
    if (!tab.url) return;
    if (saved && saved.entries.length) {
      tab.loading = true;
      tab.error = null;
      tab.quiet = true;
      this.ensureView(tab).webContents.navigationHistory.restore(saved).catch(() => {});
    } else this.load(tab, tab.url);
  }

  // ---- views

  ensureView(tab) {
    if (tab.view) return tab.view;
    const view = new WebContentsView({ webPreferences: { session: this.session, sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false, safeDialogs: true } });
    tab.view = view;
    view.setBorderRadius(14);
    this.win.contentView.addChildView(view, 0);
    this.listen(tab, view.webContents);
    this.emit('contents', view.webContents, tab);
    return view;
  }

  // What was going on in the page ends with it.
  silence(tab) {
    clearTimeout(tab.hush);
    Object.assign(tab, { sound: null, track: null, video: false, pip: false, capture: null });
  }

  dropView(tab) {
    const view = tab.view;
    if (!view) return;
    this.silence(tab);
    tab.view = null;
    this.win.contentView.removeChildView(view);
    if (!view.webContents.isDestroyed()) view.webContents.close();
  }

  listen(tab, contents) {
    const on = (name, run) => contents.on(name, (...args) => {
      if (tab.view?.webContents !== contents) return;
      run(...args);
      this.changed();
    });
    on('did-start-loading', () => { tab.loading = true; });
    on('did-stop-loading', () => { tab.loading = false; });
    on('page-title-updated', (event, title) => { if (tab.title === title && !tab.fresh) return; tab.fresh = false; tab.title = title; this.emit('title', tab); if (tab.sound) this.emit('media', tab); });
    on('did-start-navigation', (details) => { if (details.isMainFrame && !details.isSameDocument) tab.blocked = 0; });
    on('did-navigate', (event, url) => {
      const same = hostOf(url) === hostOf(tab.url);
      this.silence(tab);
      if (safeUrl(url)) tab.url = url;
      tab.error = null;
      tab.darkKey = null;
      tab.fresh = true;
      if (!same || !tab.title) tab.title = hostOf(url);
      if (!same) tab.color = null;
      tab.scrolled = false;
      tab.typed = false;
      if (!tab.quiet && safeUrl(url)) this.emit('visit', tab, ''); // its title comes next
      tab.quiet = false;
      this.layout();
    });
    on('did-navigate-in-page', (event, url, isMain) => {
      if (!isMain || !safeUrl(url)) return;
      const moved = url.split('#')[0] !== (tab.url || '').split('#')[0];
      tab.url = url;
      if (!moved) return;
      tab.scrolled = false;
      this.emit('visit', tab, tab.title);
    });
    on('did-fail-load', (event, code, description, url, isMain) => {
      if (!isMain || code === -3) return;
      if (tab.retryHttp && HTTP_RETRY.has(code)) return this.load(tab, tab.retryHttp);
      tab.error = { code, description };
      tab.loading = false;
      if (safeUrl(url)) tab.url = url;
      tab.title = hostOf(tab.url);
      this.layout();
    });
    on('render-process-gone', () => {
      this.silence(tab);
      tab.error = { code: 0, description: 'crashed' };
      tab.loading = false;
      this.layout();
    });
    on('audio-state-changed', () => this.emit('sound', tab));
    on('media-started-playing', () => this.emit('media', tab));
    on('did-change-theme-color', (event, color) => { tab.theme = color; });
    on('page-favicon-updated', (event, icons) => { this.emit('favicon', tab, icons); });
    on('focus', () => {
      if (this.active !== tab.id && this.panes.includes(tab.id)) this.active = tab.id;
    });
    on('dom-ready', () => { this.applyDark(tab); });
    on('enter-html-full-screen', () => this.setFullscreen(tab.id));
    on('leave-html-full-screen', () => this.setFullscreen(0));
  }

  setFullscreen(id) {
    this.fullscreen = id;
    this.win.setFullScreen(!!id);
    this.layout();
  }

  setDark(on) {
    this.dark = on;
    this.list.forEach((t) => this.applyDark(t));
    this.changed();
  }

  async applyDark(tab) {
    const contents = tab.view?.webContents;
    if (!contents) return;
    try {
      if (this.dark && !tab.darkKey && !(await contents.executeJavaScriptInIsolatedWorld(7, [{ code: IS_DARK }]))) {
        if (this.dark && !tab.darkKey) tab.darkKey = await contents.insertCSS(DARK_CSS, { cssOrigin: 'user' });
      } else if (!this.dark && tab.darkKey) {
        const key = tab.darkKey;
        tab.darkKey = null;
        await contents.removeInsertedCSS(key);
      }
    } catch { /* the page went away meanwhile */ }
  }

  // ---- geometry: the owner fills `rects`, one per pane, on "measure"

  layout() {
    this.emit('measure');
    for (const tab of this.list) {
      if (!tab.view) continue;
      const slot = this.panes.indexOf(tab.id);
      const full = this.fullscreen === tab.id;
      const show = full || (!this.fullscreen && slot >= 0 && !tab.error && this.rects[slot]);
      tab.view.setVisible(!!show);
      if (!show) continue;
      const [width, height] = this.win.getContentSize();
      tab.view.setBorderRadius(full ? 0 : 14);
      tab.view.setBounds(full ? { x: 0, y: 0, width, height } : this.rects[slot]);
    }
  }

  dispose() { clearInterval(this.timer); }
}

function hostOf(url) {
  try { return new URL(url).host.replace(/^www\./, ''); } catch { return ''; }
}

module.exports = { Tabs, hostOf };
