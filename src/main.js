const { app, BrowserWindow, WebContentsView, Menu, clipboard, ipcMain, dialog, shell, nativeImage, nativeTheme, protocol, screen, session } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { domainToUnicode } = require('node:url');
const { Tabs, hostOf } = require('./tabs');
const { Shield, setupPermissions } = require('./privacy');
const { ENGINES, safeUrl, readableAddress } = require('./address');
const Lang = require('./lang');
const { say } = Lang;
const { History, Bookmarks, Downloads } = require('./library');
const Live = require('./live');
const Voice = require('./voice');
const { findBrowsers } = require('./import');

// A private window is a Velm of its own: sites, history and downloads live in its memory only and go with it.
// It reads the settings and the bookmarks of the usual Velm and never writes them.
const HOME = process.argv.find((a) => a.startsWith('--velm-private='))?.slice(15) || null;
const VEIL = 'velm-private-';
if (HOME) {
  const dir = path.join(os.tmpdir(), VEIL + process.pid);
  fs.mkdirSync(dir, { recursive: true });
  app.setPath('userData', dir);
}

// Velm's interface lives at its own address, which exists only in the default session: sites cannot open it.
const UI_URL = 'velm://ui/index.html';
const FONT = path.dirname(require.resolve('@fontsource-variable/onest/wght.css'));
protocol.registerSchemesAsPrivileged([{ scheme: 'velm', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };

async function serveUi(request) {
  const name = new URL(request.url).pathname.slice(1);
  let file;
  if (/^(index\.html|ui\.css|ui\.js|sites\.js|motion\.js|apps\.js)$/.test(name)) file = path.join(__dirname, 'ui', name);
  else if (name === 'address.js' || name === 'lang.js') file = path.join(__dirname, name);
  else if (/^font\/(wght\.css|files\/[\w-]+\.woff2)$/.test(name)) file = path.join(FONT, name.slice(5));
  if (!file) return new Response('', { status: 404 });
  // Node reads the file: Chromium's own loader fails on Windows paths longer than 260 characters.
  return new Response(await fs.promises.readFile(file), { headers: { 'content-type': TYPES[path.extname(file)] + '; charset=utf-8' } });
}
const PRELOAD = path.join(__dirname, 'preload.js');
// The glass is drawn by Windows 11 22H2 and newer.
const GLASS = process.platform === 'win32' && Number(os.release().split('.')[2]) >= 22621;
const ICON = path.join(__dirname, process.platform === 'win32' ? 'icon.ico' : 'icon.png');
const BAR = 48, GAP = 8, SIDE = 216, STRIP = 12;

let win, tabs, shield, overlay, settings, settingsFile, history, bookmarks, downloads;
let hideTimer = null;
let popup = null; // what the overlay shows: one of POPUPS
const POPUPS = ['palette', 'menu', 'guard', 'tabs', 'library', 'google', 'ai'];

// "Without panels": the island at the bottom, and window buttons that come out of the top edge.
let island, corner; // made when first needed
let placed = '', islandBox = null, islandKey = '', islandUntil = 0, cornerUntil = 0, near = false, cornerOn = false, cornerShown = false, cornerTimer = null, cursorTimer = null;
let pushing = false;
let live = [], liveUntil = 0, finding = null, finds = 0, revoke = null, browsers = [];

// Sites see an ordinary Chromium: no app name in the user agent.
app.userAgentFallback = app.userAgentFallback.replace(/\s(velm|Velm|Electron)\/\S+/g, '');

// The ad blocker's page scripts may fail on some sites; that is harmless.
process.on('unhandledRejection', (error) => {
  if (!/Script failed to execute|Render frame was disposed/.test(error?.message)) console.error(error);
});

// The taskbar shows Velm as Velm, not as Electron.
app.setAppUserModelId('Velm.Browser');

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(start);

// Names of the colours; the colours themselves are in ui.js.
const ACCENTS = ['auto', 'mint', 'sea', 'sky', 'lavender', 'rose', 'peach', 'sand', 'graphite'];
const CHOICES = { language: ['auto', ...Object.keys(Lang.LANGUAGES)], accentLight: ACCENTS, accentDark: ACCENTS, layout: ['side', 'top', 'none'], theme: ['system', 'light', 'dark'], engine: Object.keys(ENGINES), live: [true, false], shield: [true, false], dark: [true, false], ask: [true, false], hints: [true, false], motion: [true, false], google: [true, false], ai: [true, false] };

function readSettings() {
  const defaults = { language: 'auto', layout: 'side', live: true, shield: true, dark: false, theme: 'system', engine: 'duckduckgo', ask: false, hints: true, motion: true, google: true, ai: true, favourites: ['account', 'search', 'maps', 'youtube', 'play', 'mail', 'meet', 'contacts', 'drive'], tabs: [], active: 0, accentLight: 'auto', accentDark: 'auto', bounds: null, maximized: false };
  let read = defaults;
  // Before there were languages Velm spoke Russian: it stays so for those who already use it.
  try { read = { ...defaults, language: 'ru', ...JSON.parse(fs.readFileSync(settingsFile, 'utf8')) }; } catch { /* first start */ }
  for (const [key, values] of Object.entries(CHOICES)) if (!values.includes(read[key])) read[key] = defaults[key];
  if (!goodNames(read.favourites)) read.favourites = defaults.favourites;
  if (HOME) Object.assign(read, { tabs: [], active: 0, bounds: null, maximized: false, hints: false, theme: 'dark', accentDark: 'lavender' });
  return read;
}
const goodNames = (list) => Array.isArray(list) && list.length < 50 && list.every((n) => /^[a-z]{1,20}$/.test(n));

const language = () => (settings.language === 'auto' ? Lang.best(app.getPreferredSystemLanguages()) : settings.language);

// Sites are asked for the same language, then for those of the system.
function speakTo(web) {
  const list = [...new Set([...(settings.language === 'auto' ? [] : [settings.language]), ...app.getPreferredSystemLanguages(), 'en'])];
  web.setUserAgent(app.userAgentFallback, list.join(','));
}

function saveSettings() {
  if (HOME) return;
  const open = tabs.list.filter((t) => t.url);
  settings.tabs = open.map(({ url, title, color }) => ({ url, title, color }));
  settings.active = open.findIndex((t) => t.id === tabs.active);
  settings.bounds = win.getNormalBounds();
  settings.maximized = win.isMaximized();
  try {
    fs.writeFileSync(settingsFile + '.new', JSON.stringify(settings));
    fs.renameSync(settingsFile + '.new', settingsFile);
  } catch (error) { console.error('Не удалось сохранить настройки:', error.message); }
}

// Tabs are saved as they change: a crash or a power cut must not lose them.
let saveTimer = null;
function saveSoon() { saveTimer ??= setTimeout(() => { saveTimer = null; if (!win.isDestroyed()) saveSettings(); }, 5000); }

// The monitor the window was on may be gone.
function visibleBounds(b) {
  if (!b || ![b.x, b.y, b.width, b.height].every(Number.isFinite)) return {};
  const seen = screen.getAllDisplays().some(({ workArea: a }) => b.x + b.width > a.x + 80 && b.x < a.x + a.width - 80 && b.y >= a.y - 10 && b.y < a.y + a.height - 40);
  return seen ? b : { width: b.width, height: b.height };
}

async function start() {
  const home = HOME || app.getPath('userData');
  settingsFile = path.join(home, 'velm.json');
  settings = readSettings();
  Lang.use(language());
  nativeTheme.themeSource = settings.theme;
  Menu.setApplicationMenu(null);
  protocol.handle('velm', serveUi);

  const web = session.fromPartition(HOME ? 'private' : 'persist:web');
  speakTo(web);
  revoke = setupPermissions(web, () => win, (contents, origin, types) => {
    const tab = tabs.byContents(contents.id);
    if (!tab) return;
    tab.capture = { origin, audio: types.includes('audio') || !!tab.capture?.audio, video: types.includes('video') || !!tab.capture?.video };
    push();
  });
  web.registerPreloadScript({ type: 'frame', filePath: path.join(__dirname, 'page.js') });
  const own = (name) => (HOME ? null : path.join(home, name));
  history = new History(own('history.json'));
  bookmarks = new Bookmarks(path.join(home, 'bookmarks.json'));
  bookmarks.frozen = !!HOME;
  downloads = new Downloads(own('downloads.json'), {
    getWindow: () => win, askPlace: () => settings.ask,
    changed: () => { push(); if (popup?.kind === 'library' && section === 'downloads') showSoon(); }
  });
  web.on('will-download', (event, item, contents) => {
    downloads.add(item);
    const tab = contents && tabs.byContents(contents.id);
    // The address turned out to be a file: the tab goes back to its page, or closes if it has none.
    if (tab) setImmediate(() => {
      const url = !contents.isDestroyed() && safeUrl(contents.getURL());
      if (url) { tab.url = url; tab.loading = contents.isLoading(); push(); } else tabs.close(tab.id);
    });
  });

  // Reading the filters takes a while, so it starts before the window is built.
  shield = new Shield(web, home, (contentsId) => {
    const tab = tabs.byContents(contentsId);
    if (tab) { tab.blocked++; push(); }
  });
  const loaded = shield.load();

  win = new BrowserWindow({
    width: 1280, height: 800, ...visibleBounds(settings.bounds), minWidth: 640, minHeight: 440, show: false, title: 'Velm', icon: ICON,
    titleBarStyle: 'hidden', backgroundColor: background(),
    ...(GLASS ? { backgroundMaterial: 'acrylic' } : {}),
    webPreferences: uiPreferences()
  });
  overlay = uiView();
  overlay.setVisible(false);
  win.contentView.addChildView(overlay);
  overlay.webContents.loadURL(UI_URL + '#overlay');
  [win.webContents, overlay.webContents].forEach(guardUi);
  nativeTheme.on('updated', () => { win.setBackgroundColor(background()); push(); });

  tabs = new Tabs(win, web);
  tabs.dark = settings.dark;
  tabs.engine = settings.engine;
  tabs.on('visit', (tab, title) => history.visit(tab.url, title, tab.color || tab.theme));
  tabs.on('title', (tab) => history.update(tab.url, { title: tab.title }));
  tabs.on('change', () => {
    if (finding && (tabs.active !== finding.tab || !tabs.current?.view || tabs.current.error)) closeFind(false);
    push();
  });
  tabs.on('sound', listenTo);
  tabs.on('media', learn);
  tabs.on('measure', measure);
  tabs.on('favicon', sendFavicon);
  tabs.on('contents', setupPage);

  win.on('resize', () => tabs.layout());
  win.on('maximize', push);
  win.on('unmaximize', push);
  win.on('leave-full-screen', () => { tabs.fullscreen = 0; tabs.layout(); });
  win.on('app-command', (event, command) => {
    if (command === 'browser-backward') tabs.back();
    if (command === 'browser-forward') tabs.forward();
  });
  win.on('close', (event) => {
    if (downloads.going.length && dialog.showMessageBoxSync(win, {
      type: 'question', title: 'Velm', noLink: true, message: say('Загрузка ещё не закончена'), detail: say('Если закрыть Velm, она прервётся.'),
      buttons: [say('Остаться'), say('Закрыть Velm')], defaultId: 0, cancelId: 0
    }) !== 1) return event.preventDefault();
    clearInterval(cursorTimer);
    saveSettings();
    [history, bookmarks, downloads].forEach((store) => store.flush());
    tabs.dispose();
  });
  win.on('session-end', () => { saveSettings(); [history, bookmarks, downloads].forEach((store) => store.flush()); }); // Windows shuts down
  win.on('closed', () => app.quit());

  await win.loadURL(UI_URL + '#main');
  setupIsland();
  settings.tabs.forEach((t) => tabs.open({ ...t, asleep: true, background: true }));
  const wanted = argUrl(process.argv);
  // Filters come first, so the very first page is protected too. Slow network must not hold the window.
  if (settings.maximized) win.maximize();
  win.show();
  tabs.layout();
  push();
  const ready = loaded.then(() => { shield.set(settings.shield); push(); });
  await Promise.race([ready, new Promise((done) => setTimeout(done, 4000))]);
  if (wanted) tabs.open({ url: wanted });
  else if (!tabs.list.length) tabs.open();
  else tabs.pick((tabs.list[settings.active] || tabs.list[0]).id);
  tabs.on('change', saveSoon);
  setTimeout(() => history.warm(), 3000);
  setTimeout(() => { if (!win.isDestroyed()) { ensureIsland(); sweep(); } }, 2500); // ready before it is needed
}

app.on('second-instance', (event, argv) => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
  const url = argUrl(argv);
  if (url && tabs) tabs.open({ url });
});

function argUrl(argv) { return argv.slice(1).map((a) => /^https?:\/\//i.test(a) && safeUrl(a)).find(Boolean); }

// ---- Velm's own interface

function uiPreferences() { return { preload: PRELOAD, sandbox: true, contextIsolation: true, nodeIntegration: false }; }

function uiView() {
  const view = new WebContentsView({ webPreferences: uiPreferences() });
  view.setBackgroundColor('#00000000');
  return view;
}

function background() { return GLASS ? '#00000000' : nativeTheme.shouldUseDarkColors ? '#1a2428' : '#d3e0e4'; }

const fresh = new WeakSet(); // parts of the interface that have just loaded and know nothing yet
const uiContents = () => [win, overlay, island, corner].filter(Boolean).map((v) => v.webContents).filter((c) => c && !c.isDestroyed());

function guardUi(contents) {
  contents.on('will-navigate', (event) => event.preventDefault());
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('before-input-event', shortcuts);
  contents.on('did-finish-load', () => {
    fresh.add(contents);
    push();
    // A popup was asked for while its part was still loading: without this an empty overlay would take every click.
    if (contents === overlay.webContents && popup && lastState) {
      contents.send('velm:state', JSON.parse(lastState));
      contents.send('velm:popup', popup);
    }
  });
  contents.on('render-process-gone', () => { if (!win.isDestroyed() && !contents.isDestroyed()) contents.reload(); });
}

function measure() {
  const [width, height] = win.getContentSize();
  const side = settings.layout === 'side', none = settings.layout === 'none';
  const x = side ? GAP + SIDE + GAP : GAP;
  const y = none ? STRIP : BAR;
  const area = { x, y, width: Math.max(50, width - x - GAP), height: Math.max(50, height - y - GAP) };
  const half = Math.floor((area.width - GAP) / 2);
  tabs.rects = tabs.panes.length > 1
    ? [{ ...area, width: half }, { ...area, x: x + half + GAP, width: area.width - half - GAP }]
    : [area];
  overlay.setBounds({ x: 0, y: 0, width, height });
  placeIsland();
}

// ---- the island

// These parts are for the mouse only. A view takes the keyboard when it loads or is clicked: it goes back at once, unless one types in it.
function mousePart(part) {
  const view = uiView();
  view.setVisible(false);
  guardUi(view.webContents);
  view.webContents.on('focus', () => setImmediate(() => {
    if (win.isDestroyed()) return;
    if (popup) overlay.webContents.focus();
    else if (!(finding && part === 'island')) tabs.focus();
  }));
  view.webContents.loadURL(UI_URL + '#' + part);
  win.contentView.addChildView(view);
  win.contentView.addChildView(overlay); // popups stay on top
  return view;
}

const ensureIsland = () => { island ??= mousePart('island'); };

function setupIsland() {
  const on = settings.layout === 'none';
  clearInterval(cursorTimer);
  if (on) {
    ensureIsland();
    corner ??= mousePart('corner');
    cursorTimer = setInterval(watchCursor, 100);
  }
  near = false;
  showCorner(false);
  tabs.layout();
}

// The buttons slide back over the edge before their view goes.
function showCorner(on) {
  cornerOn = on;
  clearTimeout(cornerTimer);
  if (on) cornerShown = true;
  else cornerTimer = setTimeout(() => { cornerShown = false; if (!win.isDestroyed()) placeIsland(); }, settings.motion ? 220 : 0);
}

const isCompact = () => !!tabs.current?.scrolled && !near && !popup && !finding;

// Without panels the island is always there; otherwise it comes when there is something to tell.
const islandWanted = () => settings.layout === 'none' || !!finding || live.length > 0;

// A view takes every click inside its bounds, so they hug the island: wide while it changes, tight once it rests.
function placeIsland() {
  if (!island) return;
  const [width, height] = win.getContentSize();
  const none = settings.layout === 'none', shown = (islandWanted() || Date.now() < liveUntil) && !tabs.fullscreen;
  const box = islandBox || { width: (finding ? 460 : none ? 420 : 60) + live.length * 330, height: 46 };
  let w = Math.min(box.width + 32, width - 16);
  w += (width - w) % 2;
  const h = box.height + 28;
  const next = [w, h, width, height, shown && !(none && popup?.kind === 'palette'), none && !tabs.fullscreen && cornerShown];
  if (next.join() === placed) return; // moving a view costs a repaint
  placed = next.join();
  island.setBounds({ x: (width - w) / 2, y: height - h, width: w, height: h });
  island.setVisible(next[4]);
  corner?.setBounds({ x: width - 126, y: 0, width: 126, height: 38 });
  corner?.setVisible(next[5]);
}

// ---- what the island tells about

function liveNow() {
  const list = [], heard = tabs.list.filter((t) => t.capture);
  if (heard.length) {
    const tab = heard.find((t) => t.id === tabs.active) || heard[0];
    list.push({ kind: 'capture', id: tab.id, title: showHost(tab.capture.origin), audio: tab.capture.audio, video: tab.capture.video, more: heard.length - 1 });
  }
  if (timer.on) list.push({ kind: 'timer', ...timer.view });
  if (settings.live) {
    const tab = tabs.list.filter((t) => t.sound && !tabs.panes.includes(t.id)).sort((a, b) => (a.sound === 'paused') - (b.sound === 'paused') || b.soundAt - a.soundAt)[0];
    if (tab) list.push({ kind: 'media', id: tab.id, title: tab.track?.title || tab.title, more: tab.track?.artist || showHost(tab.url), color: tab.color || tab.theme || null, paused: tab.sound !== 'playing', video: !!tab.video });
    if (downloads.latest) list.push({ kind: 'download', ...downloads.latest });
  }
  return list.slice(0, 3);
}

const timer = new Live.Timer(push, () => { if (!win.isFocused()) win.flashFrame(true); });

// A tab with sound. Silence between songs is not the end of music.
function listenTo(tab) {
  const contents = tab.view?.webContents;
  clearTimeout(tab.hush);
  if (contents?.isCurrentlyAudible()) {
    if (tab.sound !== 'playing') { tab.sound = 'playing'; tab.soundAt = Date.now(); learn(tab); }
  } else if (tab.sound === 'playing') tab.hush = setTimeout(() => { if (tab.sound === 'playing') { tab.sound = null; push(); } }, 4000);
}

// What is playing: pages tell it a moment after the sound starts.
async function learn(tab) {
  await new Promise((done) => setTimeout(done, 400));
  const contents = tab.view?.webContents;
  const { title, artist, video } = await Live.about(contents);
  if (!contents || tab.view?.webContents !== contents) return;
  tab.track = { title, artist };
  tab.video = video || tab.video;
  push();
}

async function mediaAct(tab, act) {
  const contents = tab.view?.webContents;
  if (!contents) return;
  if (act === 'pip') { tab.pip = (await Live.pip(contents)) === 'in'; return; }
  if (tab.sound === 'playing') {
    tab.sound = 'paused';
    push();
    // Sound made without a player can only be muted.
    if (!(await Live.pause(contents))) { tab.muted = true; contents.setAudioMuted(true); }
  } else {
    tab.sound = 'playing';
    push();
    if (tab.muted) { tab.muted = false; contents.setAudioMuted(false); } else await Live.play(contents);
    setTimeout(() => { if (tab.view) listenTo(tab); }, 1500); // did it really start?
  }
}

const liveActs = {
  capture: ({ id, act }) => {
    const tab = tabs.get(id);
    if (act === 'open') commands.pick(id);
    // Only a reload surely cuts the page off. The next time it has to ask again.
    if (act === 'stop' && tab?.capture) { revoke(tab.capture.origin); tab.view?.webContents.reload(); }
  },
  timer: ({ act }) => { if (act === 'toggle') timer.toggle(); if (act === 'stop') timer.stop(); },
  media: ({ id, act }) => { const tab = tabs.get(id); if (act === 'open') commands.pick(id); else if (tab) mediaAct(tab, act); },
  download: ({ id, act }) => { if (act === 'list') openPopup('library', 'downloads'); else downloads.act(id, act); }
};

// ---- find on the page: the island turns into the field

function openFind() {
  const tab = tabs.current;
  if (!tab?.view || tab.error) return;
  closePopup();
  ensureIsland();
  finding = { tab: tab.id, text: finding?.text || '', at: 0, total: 0, n: ++finds };
  placeIsland();
  island.webContents.focus();
  push();
  if (finding.text) seek({ text: finding.text, anew: true });
}

function closeFind(focus = true) {
  if (!finding) return;
  tabs.get(finding.tab)?.view?.webContents.stopFindInPage('keepSelection');
  finding = null;
  if (focus) tabs.focus();
  push();
}

function seek({ text, by = 1, anew = false }) {
  const contents = finding && tabs.get(finding.tab)?.view?.webContents;
  if (!contents) return;
  text = String(text).slice(0, 200);
  const first = anew || text !== finding.text;
  finding.text = text;
  if (text) contents.findInPage(text, { forward: by !== -1, findNext: first });
  else { contents.stopFindInPage('clearSelection'); finding.at = finding.total = 0; push(); }
}

// ---- private windows

function openPrivate(url) {
  const child = spawn(process.execPath, [...(app.isPackaged ? [] : [app.getAppPath()]), '--velm-private=' + (HOME || app.getPath('userData')), ...(url ? [url] : [])], { detached: true, stdio: 'ignore' });
  child.on('error', (error) => console.error('private window:', error.message));
  child.once('exit', () => setTimeout(sweep, 1500));
  child.unref();
}

// A private window cannot remove its own folder (it holds Velm's caches, no sites): the usual one does it afterwards.
async function sweep() {
  if (HOME) return;
  for (const name of await fs.promises.readdir(os.tmpdir()).catch(() => [])) {
    const pid = name.startsWith(VEIL) && Number(name.slice(VEIL.length));
    if (!Number.isInteger(pid) || !pid) continue;
    try { process.kill(pid, 0); } catch (error) { // no such process
      if (error.code === 'ESRCH') fs.promises.rm(path.join(os.tmpdir(), name), { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
    }
  }
}

// Views cover the window, so the cursor is watched from here: it opens the island and brings out the window buttons.
function watchCursor() {
  if (win.isDestroyed()) return;
  const now = Date.now();
  if (win.isFocused()) {
    const cursor = screen.getCursorScreenPoint(), area = win.getContentBounds();
    const x = cursor.x - area.x, y = cursor.y - area.y;
    if (x >= 0 && y >= 0 && x < area.width && y < area.height) {
      const i = island.getBounds();
      if (x >= i.x && x < i.x + i.width && y >= i.y) islandUntil = Math.max(islandUntil, now + 500);
      if (y <= STRIP || (cornerOn && y < 50 && x > area.width - 160)) cornerUntil = now + 400;
    }
  }
  if (near !== now < islandUntil || cornerOn !== now < cornerUntil) {
    near = now < islandUntil;
    if (cornerOn !== now < cornerUntil) showCorner(now < cornerUntil);
    push();
  }
}

ipcMain.on('velm:typed', (event) => {
  const tab = tabs?.byContents(event.sender.id);
  if (tab) tab.typed = true;
});

ipcMain.on('velm:scroll', (event, down) => {
  const tab = tabs?.byContents(event.sender.id);
  if (!tab || !!tab.scrolled === !!down) return;
  tab.scrolled = !!down;
  push();
});

// ---- popups

function openPopup(kind, text = '') {
  if (popup?.kind === kind) return closePopup();
  closeFind(false);
  popup = { kind, text };
  if (lastState && lastSent.get(overlay.webContents) !== lastState) {
    lastSent.set(overlay.webContents, lastState);
    overlay.webContents.send('velm:state', JSON.parse(lastState));
  }
  overlay.webContents.send('velm:popup', popup);
  clearTimeout(hideTimer);
  overlay.setVisible(true);
  overlay.webContents.focus();
  push();
}

function closePopup() {
  if (!popup) return;
  popup = null;
  overlay.webContents.send('velm:popup', null);
  // The popup is drawn back into its button, then the overlay goes.
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { if (!popup && !win.isDestroyed()) overlay.setVisible(false); }, settings.motion ? 170 : 0);
  tabs.focus();
  push();
}

function editAddress() { openPopup('palette', readableAddress(tabs.current?.url || '')); }

// The first change is shown at once; a busy page that changes hundreds of times a second is shown at most 20.
let pushedAt = 0, lastState = '';
const lastSent = new WeakMap();

function push() {
  if (pushing || !tabs) return;
  pushing = true;
  setTimeout(() => {
    pushing = false;
    pushedAt = Date.now();
    if (win.isDestroyed()) return;
    const current = tabs.current;
    const steps = current?.view?.webContents.navigationHistory;
    const wanted = islandWanted();
    live = liveNow();
    // The last drop sinks before its view goes.
    if (wanted && !islandWanted()) { liveUntil = Date.now() + 450; setTimeout(() => { if (!win.isDestroyed()) placeIsland(); }, 470); }
    if (islandWanted()) ensureIsland();
    const cramped = win.getContentSize()[0] < (settings.layout === 'none' ? 400 : 40) + live.length * 250;
    const key = [tabs.active, current?.url && hostOf(current.url), isCompact(), cramped, finding?.n, settings.layout, ...live.map((i) => [i.kind, i.id, i.title, i.state, i.paused, i.ringing])].join();
    if (key !== islandKey) { islandKey = key; islandBox = null; }
    placeIsland();
    const state = {
      private: !!HOME, video: !!current?.video, live, cramped, finding: finding && { text: finding.text, at: finding.at, total: finding.total, n: finding.n }, liveOn: settings.live, voice: Voice.able,
      language: settings.language, lang: Lang.current, version: app.getVersion(), layout: settings.layout, dark: tabs.dark, maximized: win.isMaximized(),
      shield: settings.shield, shieldReady: !!shield?.blocker, shieldFailed: !!shield?.failed,
      active: tabs.active, panes: tabs.panes, canBack: !!steps?.canGoBack(), popup: popup?.kind || null,
      accentLight: settings.accentLight, accentDark: settings.accentDark, theme: settings.theme, engine: settings.engine, ask: settings.ask, hints: settings.hints, motion: settings.motion, google: settings.google, ai: settings.ai, favourites: settings.favourites, corner: cornerOn, field: current?.url ? null : field, compact: isCompact(), islandKey,
      starred: !!current?.url && bookmarks.has(current.url), marks: bookmarks.items.slice(0, 8),
      downloads: { shown: downloads.fresh, progress: downloads.progress },
      tabs: tabs.list.map((t) => ({
        id: t.id, url: t.url, host: showHost(t.url), title: t.title, color: t.color, theme: t.theme || null, asleep: t.asleep, loading: t.loading, error: t.error, blocked: t.blocked
      }))
    };
    lastState = JSON.stringify(state);
    for (const contents of uiContents()) {
      // A closed popup and a hidden island are told later, when they show.
      if (contents === overlay.webContents && !popup && !fresh.has(contents)) continue;
      if (contents === corner?.webContents && settings.layout !== 'none') continue;
      if (contents === island?.webContents && !islandWanted() && Date.now() > liveUntil) continue;
      if (lastSent.get(contents) === lastState && !fresh.has(contents)) continue;
      lastSent.set(contents, lastState);
      fresh.delete(contents);
      contents.send('velm:state', state);
    }
    const title = (current?.title ? current.title + ' — ' : '') + (HOME ? 'Velm, ' + say('Приватное окно') : 'Velm');
    if (win.getTitle() !== title) win.setTitle(title);
  }, Math.max(0, pushedAt + 50 - Date.now()));
}

function showHost(url) {
  if (!url) return '';
  const host = hostOf(url);
  // Cyrillic .рф names are readable; other international names stay encoded, since they can imitate known sites.
  const readable = domainToUnicode(host.split(':')[0]);
  const name = /^[а-яё0-9.-]+\.рф$/i.test(readable) ? readable : host;
  return url.startsWith('http:') && !/^(localhost|127\.)/.test(host) ? `${say('Не защищено')} · ${name}` : name;
}

const apply = {
  layout: (name) => { settings.layout = name; setupIsland(); },
  language: (code) => { settings.language = code; Lang.use(language()); speakTo(tabs.session); },
  theme: (name) => { settings.theme = name; nativeTheme.themeSource = name; },
  engine: (name) => { settings.engine = name; tabs.engine = name; },
  live: (on) => { settings.live = on; },
  shield: (on) => { settings.shield = on; shield.set(on); tabs.reload(); },
  dark: (on) => { settings.dark = on; tabs.setDark(on); },
  ask: (on) => { settings.ask = on; },
  hints: (on) => { settings.hints = on; },
  motion: (on) => { settings.motion = on; },
  google: (on) => { settings.google = on; },
  ai: (on) => { settings.ai = on; },
  accentLight: (name) => { settings.accentLight = name; },
  accentDark: (name) => { settings.accentDark = name; }
};

function set({ key, value }) {
  if (!Object.hasOwn(CHOICES, key) || !CHOICES[key].includes(value)) return;
  apply[key](value);
  saveSettings();
  push();
}

// Search suggestions. A separate session without cookies: the search engine gets the words, not who asks.
let hinting = null;

async function hint(text) {
  hinting?.abort();
  const q = text.trim();
  // Addresses, paths and anything with a password in it are nobody's business.
  if (!settings.hints || q.length < 2 || q.length > 80 || /[/:@\\]/.test(q) || /^(localhost|\d+(\.\d*)+)$/.test(q)) return;
  const mine = hinting = new AbortController();
  try {
    await new Promise((done) => setTimeout(done, 90));
    if (mine.signal.aborted) return;
    const reply = await session.fromPartition('hints').fetch(ENGINES[settings.engine].hints + encodeURIComponent(q), { signal: AbortSignal.any([mine.signal, AbortSignal.timeout(2500)]), credentials: 'omit' });
    const body = reply.ok ? await reply.text() : '';
    if (mine.signal.aborted || body.length > 50000) return;
    const items = JSON.parse(body)[1].filter((i) => typeof i === 'string' && i.length < 120).slice(0, 7);
    if (popup?.kind === 'palette') overlay.webContents.send('velm:hints', { text, items });
  } catch { /* offline or changed its mind: there are other suggestions */ }
}

let field = null; // where the search field of the new tab is, so that the search opens right in it

let section = '', showTimer = null; // what the open library shows
function showSoon() { showTimer ??= setTimeout(() => { showTimer = null; if (popup?.kind === 'library' && section === 'downloads') showLibrary({ section }); }, 100); }

function showLibrary({ section: name, q = '' }) {
  section = name;
  q = String(q).trim().toLowerCase().slice(0, 200);
  const items = section === 'history' ? history.find(q, 300) : section === 'bookmarks' ? bookmarks.find(q).slice(0, 300)
    : section === 'downloads' ? downloads.items.map(({ id, name, state, paused, got, total, url }) => ({ id, name, state, paused, got, total, host: hostOf(url) })) : [];
  if (section === 'downloads' && !downloads.going.length && popup?.kind === 'library') { downloads.fresh = false; push(); }
  overlay.webContents.send('velm:library', { section, q, items: items.map((i) => (i.url ? { ...i, host: showHost(i.url) } : i)) });
}

const commands = {
  set,
  find: (text) => {
    text = String(text).slice(0, 4000);
    hint(text);
    const q = text.trim().toLowerCase().slice(0, 200);
    const site = q.length > 1 && !/\s/.test(q) ? history.site(q, bookmarks.items) : null;
    const open = new Set(tabs.list.map((t) => t.url)), seen = new Set();
    const items = [...bookmarks.find(q).slice(0, 4).map((i) => ({ ...i, kind: 'star' })), ...history.find(q, 40).map((i) => ({ ...i, kind: 'clock' }))]
      .filter((i) => !open.has(i.url) && !seen.has(i.url) && seen.add(i.url)).slice(0, q ? 4 : 6);
    overlay.webContents.send('velm:found', { text, site, items: items.map(({ url, title, kind }) => ({ url, title: title || showHost(url), host: showHost(url), kind })) });
  },
  field: (rect) => {
    const good = rect && ['x', 'y', 'width'].every((k) => Number.isFinite(rect[k]) && rect[k] >= 0 && rect[k] < 10000);
    field = good ? { x: rect.x, y: rect.y, width: rect.width } : null;
    push();
  },
  library: showLibrary,
  visit: ({ url, fresh }) => {
    if (!safeUrl(url)) return;
    closePopup();
    if (fresh || !tabs.current) tabs.open({ url });
    else tabs.load(tabs.current, safeUrl(url));
    tabs.focus();
  },
  favourites: (list) => { if (goodNames(list)) { settings.favourites = list; saveSettings(); push(); } },
  star: () => {
    if (HOME) return;
    const tab = tabs.current;
    if (tab?.url && !tab.error) bookmarks.toggle({ url: tab.url, title: tab.title, color: tab.color || tab.theme });
    if (popup?.kind !== 'library') closePopup();
    push();
  },
  unstar: (url) => { if (!HOME) bookmarks.remove(String(url)); push(); },
  forget: (item) => history.forget(item || {}),
  clearHistory: () => { history.clear(); push(); },
  clearSites: async () => {
    const { response } = await dialog.showMessageBox(win, {
      type: 'question', title: 'Velm', noLink: true, message: say('Удалить cookie и данные всех сайтов?'), detail: say('Вы выйдете из аккаунтов на сайтах. История и закладки останутся.'),
      buttons: [say('Отмена'), say('Удалить')], defaultId: 0, cancelId: 0
    });
    if (response !== 1) return;
    await Promise.all([tabs.session.clearStorageData(), tabs.session.clearCache(), tabs.session.clearAuthCache()]);
    closePopup();
    tabs.reload();
  },
  openFind,
  closeFind: () => closeFind(),
  seek,
  private: () => { closePopup(); openPrivate(); },
  pip: () => { closePopup(); if (tabs.current) mediaAct(tabs.current, 'pip'); },
  timer: (seconds) => { closePopup(); timer.start(Number(seconds)); },
  live: ({ kind, ...what }) => { if (Object.hasOwn(liveActs, kind)) liveActs[kind](what); },
  drag: (id) => {
    const file = downloads.items.find((i) => i.id === id && i.state === 'done')?.file;
    if (file && fs.existsSync(file)) island.webContents.startDrag({ file, icon: downloads.last?.icon || nativeImage.createFromPath(ICON).resize({ width: 32, height: 32 }) });
  },
  imports: async () => {
    if (HOME) return;
    browsers = await findBrowsers();
    overlay.webContents.send('velm:imports', browsers.map(({ name, items }) => ({ name, count: items.length })));
  },
  import: (at) => {
    if (HOME || !browsers[at]) return;
    overlay.webContents.send('velm:imported', { at, added: bookmarks.add(browsers[at].items) });
    push();
  },
  licence: (name) => {
    const beside = path.dirname(app.getPath('exe'));
    const file = { velm: path.join(__dirname, 'licenses.txt'), electron: path.join(__dirname, 'licenses.txt'), chromium: path.join(beside, 'LICENSES.chromium.html') }[name];
    if (file) shell.openPath(file);
  },
  download: ({ id, act }) => downloads.act(Number(id), act),
  step: (by) => tabs.step(by > 0 ? 1 : -1),
  expand: () => { islandUntil = Date.now() + 2500; watchCursor(); },
  island: ({ key, width, height }) => {
    if (key !== islandKey || !(width > 0 && width < 2000 && height > 0 && height < 200)) return;
    islandBox = { width: Math.ceil(width), height: Math.ceil(height) };
    placeIsland();
  },
  pick: (id) => { closePopup(); tabs.pick(Number(id)); },
  close: (id) => tabs.close(Number(id)),
  new: () => { closePopup(); tabs.open(); },
  go: (text) => { closePopup(); tabs.go(String(text).slice(0, 4000)); tabs.focus(); },
  goNew: (text) => { closePopup(); tabs.open(); tabs.go(String(text).slice(0, 4000)); tabs.focus(); },
  back: () => tabs.back(),
  reload: () => { closePopup(); tabs.reload(); },
  split: () => { closePopup(); tabs.split(); },
  sleepOthers: () => { closePopup(); tabs.sleepOthers(); },
  reopen: () => { closePopup(); tabs.reopen(); },
  dark: () => { closePopup(); set({ key: 'dark', value: !settings.dark }); },
  shield: () => set({ key: 'shield', value: !settings.shield }),
  layout: (name) => { closePopup(); set({ key: 'layout', value: name }); },
  address: editAddress,
  voiceSoon: () => Voice.warm(),
  // The cursor has to be in the field first: Windows types where it is.
  voice: () => {
    if (!Voice.able) return;
    Voice.warm();
    const opening = popup?.kind !== 'palette';
    if (opening) editAddress();
    setTimeout(() => {
      if (win.isDestroyed() || popup?.kind !== 'palette' || !win.isFocused()) return;
      overlay.webContents.focus();
      Voice.press();
    }, opening ? 300 : 30);
  },
  popup: (kind) => {
    const [name, section] = String(kind).split(':');
    if (POPUPS.includes(name)) openPopup(name, section);
  },
  closePopup,
  color: ({ id, color }) => {
    const tab = tabs.get(Number(id));
    if (tab && /^#[0-9a-f]{6}$/.test(color)) { tab.color = color; if (tab.url) history.update(tab.url, { color }); push(); }
  },
  minimize: () => win.minimize(),
  maximize: () => (win.isMaximized() ? win.unmaximize() : win.maximize()),
  quit: () => win.close()
};

ipcMain.on('velm', (event, name, value) => {
  const ours = uiContents().includes(event.sender);
  if (!ours || !event.senderFrame?.url.startsWith(UI_URL) || !Object.hasOwn(commands, name)) return;
  commands[name](value);
});

// ---- web pages

function setupPage(contents) {
  contents.on('before-input-event', shortcuts);
  contents.on('context-menu', (event, params) => pageMenu(contents, params));
  contents.on('found-in-page', (event, result) => {
    if (!finding?.text || tabs.get(finding.tab)?.view?.webContents !== contents || !(result.finalUpdate || result.matches)) return;
    finding.at = result.activeMatchOrdinal;
    finding.total = result.matches;
    push();
  });
  contents.on('did-navigate', () => { if (finding && tabs.get(finding.tab)?.view?.webContents === contents) closeFind(false); });
  contents.on('zoom-changed', (event, direction) => zoomBy(contents, direction === 'in' ? 0.5 : -0.5)); // Ctrl + wheel
  // Without this a page with unsaved changes silently refuses to be left.
  contents.on('will-prevent-unload', (event) => {
    const leave = dialog.showMessageBoxSync(win, {
      type: 'question', title: 'Velm', noLink: true, message: say('Уйти с этой страницы?'), detail: say('Несохранённые изменения пропадут.'),
      buttons: [say('Остаться'), say('Уйти')], defaultId: 0, cancelId: 0
    }) === 1;
    if (leave) event.preventDefault();
    else { const tab = tabs.byContents(contents.id); if (tab) { tab.loading = false; tab.url = safeUrl(contents.getURL()) || tab.url; push(); } }
  });
  contents.setWindowOpenHandler(({ url, disposition }) => {
    if (disposition === 'new-window' && (url === 'about:blank' || safeUrl(url))) {
      // Sign-in popups need a real window that can talk to the page that opened it.
      return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, icon: ICON, parent: win, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } } };
    }
    if (safeUrl(url)) setImmediate(() => tabs.open({ url, background: disposition === 'background-tab' }));
    return { action: 'deny' };
  });
  contents.on('did-create-window', (child) => {
    const title = () => child.setTitle(`${hostOf(child.webContents.getURL())} — ${child.webContents.getTitle()}`);
    child.on('page-title-updated', (event) => { event.preventDefault(); title(); });
    child.webContents.on('did-navigate', title);
    child.webContents.setWindowOpenHandler(({ url }) => {
      if (safeUrl(url)) tabs.open({ url });
      return { action: 'deny' };
    });
  });
}

function pageMenu(contents, p) {
  const link = safeUrl(p.linkURL), image = p.mediaType === 'image' && safeUrl(p.srcURL);
  const text = p.selectionText.trim();
  const history = contents.navigationHistory;
  const items = [];
  if (link) items.push(
    { label: say('Открыть в новой вкладке'), click: () => tabs.open({ url: link, background: true }) },
    { label: say('Открыть в приватном окне'), click: () => openPrivate(link) },
    { label: say('Скопировать ссылку'), click: () => clipboard.writeText(link) }, { type: 'separator' });
  if (image) items.push(
    { label: say('Сохранить картинку'), click: () => contents.downloadURL(image) },
    { label: say('Скопировать картинку'), click: () => contents.copyImageAt(p.x, p.y) }, { type: 'separator' });
  if (p.mediaType === 'video') items.push({ label: say('Видео поверх окон'), click: () => mediaAct(tabs.byContents(contents.id) || {}, 'pip') }, { type: 'separator' });
  if (p.isEditable) items.push(
    { label: say('Вырезать'), role: 'cut', enabled: p.editFlags.canCut }, { label: say('Копировать'), role: 'copy', enabled: p.editFlags.canCopy },
    { label: say('Вставить'), role: 'paste', enabled: p.editFlags.canPaste }, { label: say('Выделить всё'), role: 'selectAll' }, { type: 'separator' });
  else if (text) items.push(
    { label: say('Копировать'), role: 'copy' },
    { label: say('Найти «{text}»', { text: text.length > 24 ? text.slice(0, 24) + '…' : text }), click: () => commands.goNew(text) }, { type: 'separator' });
  if (!link && !image && !text && !p.isEditable) items.push(
    { label: say('Назад'), enabled: history.canGoBack(), click: () => history.goBack() },
    { label: say('Вперёд'), enabled: history.canGoForward(), click: () => history.goForward() },
    { label: say('Обновить'), click: () => contents.reload() }, { type: 'separator' });
  items.push({ label: say('Посмотреть код'), click: () => contents.inspectElement(p.x, p.y) });
  Menu.buildFromTemplate(items).popup({ window: win });
}

function zoomBy(contents, by) { contents?.setZoomLevel(by === 0 ? 0 : Math.max(-4, Math.min(5, contents.getZoomLevel() + by))); }

// Physical keys (code), so shortcuts work in the Russian layout too.
// F10 hides the panels and brings back the ones there were.
let panels = 'side';
function togglePanels() {
  const { layout } = settings;
  if (layout !== 'none') panels = layout;
  commands.layout(layout === 'none' ? panels : 'none');
}
function showKeys() { popup = null; openPopup('library', 'keys'); }

function shortcuts(event, input) {
  if (input.type !== 'keyDown') return;
  const mod = process.platform === 'darwin' ? input.meta : input.control;
  const contents = tabs.current?.view?.webContents;
  const zoom = (by) => zoomBy(contents, by);
  let run;
  if (mod && !input.alt) {
    if (input.shift) run = { Space: () => commands.voice(), KeyO: () => openPopup('library', 'bookmarks'), KeyN: () => openPrivate(), KeyP: commands.pip, KeyG: () => { if (finding) seek({ text: finding.text, by: -1 }); }, KeyT: commands.reopen, KeyR: () => tabs.reload(true), Tab: () => tabs.step(-1), KeyI: () => contents?.toggleDevTools() }[input.code];
    else run = {
      Backslash: () => commands.split(), KeyF: openFind, KeyG: () => { if (finding) seek({ text: finding.text }); else openFind(); }, KeyD: commands.star, KeyH: () => openPopup('library', 'history'), KeyJ: () => openPopup('library', 'downloads'), Comma: () => openPopup('library', 'settings'),
      KeyK: () => openPopup('palette'), KeyL: editAddress, KeyT: commands.new, KeyW: () => tabs.close(tabs.active), KeyR: () => tabs.reload(),
      Tab: () => tabs.step(1), Digit0: () => zoom(0), Minus: () => zoom(-0.5), NumpadSubtract: () => zoom(-0.5), NumpadAdd: () => zoom(0.5)
    }[input.code];
    if (input.code === 'Equal') run = () => zoom(0.5);
    const digit = !input.shift && /^Digit([1-9])$/.exec(input.code);
    if (digit) run = () => { const t = digit[1] === '9' ? tabs.list.at(-1) : tabs.list[digit[1] - 1]; if (t) commands.pick(t.id); };
  } else if (input.alt && !mod) run = { ArrowLeft: () => tabs.back(), ArrowRight: () => tabs.forward() }[input.code];
  else if (input.code === 'F3') run = () => { if (finding) seek({ text: finding.text, by: input.shift ? -1 : 1 }); else openFind(); };
  else if (input.code === 'F1') run = showKeys;
  else if (input.code === 'F10' && !input.shift) run = togglePanels;
  else if (input.code === 'F5') run = () => tabs.reload();
  else if (input.code === 'F11') run = () => win.setFullScreen(!win.isFullScreen());
  else if (input.code === 'F12') run = () => contents?.toggleDevTools();
  else if (input.code === 'Escape' && popup) run = closePopup;
  else if (input.code === 'Escape' && finding) run = () => closeFind();
  if (run) { event.preventDefault(); run(); }
}

// The UI picks the site's colour from its icon.
async function sendFavicon(tab, icons) {
  const host = hostOf(tab.url), url = icons.find((i) => /^https?:|^data:image\//.test(i));
  if (!url) return;
  try {
    let data = url;
    if (!url.startsWith('data:')) {
      const reply = await tabs.session.fetch(url, { signal: AbortSignal.timeout(8000), credentials: 'omit' });
      const type = (reply.headers.get('content-type') || '').split(';')[0];
      if (!reply.ok || !/^image\/[\w.+-]+$/.test(type)) return;
      const bytes = Buffer.from(await reply.arrayBuffer());
      if (bytes.length > 300000) return;
      data = `data:${type};base64,${bytes.toString('base64')}`;
    }
    // The icon may come when the tab is already on another site.
    if (!win.isDestroyed() && hostOf(tab.url) === host) win.webContents.send('velm:favicon', { id: tab.id, data });
  } catch { /* no icon, no colour */ }
}
