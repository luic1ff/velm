// Runs the real app with a throwaway profile. `npm test`: tabs; `npm test -- library`: history, bookmarks, downloads,
// settings, island; `care`: unsaved text, crashes, colours; `search`: suggestions; `motion`: animations; `apps`: closing tabs, services, icon; `lang`: languages, privacy, licences; `live`: the living island, find on page, import, private window; `web`: real sites.
const { _electron } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { parseAddress, readableAddress } = require('../src/address');

const web = process.argv.includes('web');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'velm-test-'));
const shots = path.join(__dirname, 'shots');
fs.mkdirSync(shots, { recursive: true });
let app;
const speak = process.argv.includes('lang');
if (!speak) fs.writeFileSync(path.join(profile, 'velm.json'), '{"language":"ru"}'); // the checks read Russian

const lively = process.argv.includes('live');
const launch = () => _electron.launch({ args: [...(lively ? ['--use-fake-device-for-media-stream'] : []), '--user-data-dir=' + profile, path.join(__dirname, '..')], timeout: 30000, colorScheme: null });
const inPart = (part, code) => app.evaluate(({ webContents }, [part, code]) => {
  const c = webContents.getAllWebContents().find((w) => w.getURL().endsWith('index.html#' + part));
  return c.executeJavaScript(code, true);
}, [part, code]);
const inPage = (match, code) => app.evaluate(({ webContents }, [match, code]) => {
  const c = webContents.getAllWebContents().find((w) => w.getURL().startsWith('http') && w.getURL().includes(match));
  return c ? c.executeJavaScript(code, true) : null;
}, [match, code]);
const state = () => inPart('main', 'state');
const send = (name, value) => inPart('main', `velm.send(${JSON.stringify(name)}, ${JSON.stringify(value)})`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, check, ms = 15000) {
  const end = Date.now() + ms;
  for (;;) {
    const value = await Promise.resolve().then(check).catch(() => false);
    if (value) return value;
    if (Date.now() > end) throw new Error('Не дождались: ' + what + '\n' + JSON.stringify(await state().catch(String), null, 1));
    await sleep(100);
  }
}
const key = (keyCode, modifiers = []) => app.evaluate(({ webContents, BrowserWindow }, [keyCode, modifiers]) => {
  const c = webContents.getFocusedWebContents() || BrowserWindow.getAllWindows()[0].webContents;
  c.sendInputEvent({ type: 'keyDown', keyCode, modifiers });
  c.sendInputEvent({ type: 'keyUp', keyCode, modifiers });
}, [keyCode, modifiers]);
async function shot(name) {
  await sleep(900);
  const data = await app.evaluate(async ({ desktopCapturer, BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0];
    const [width, height] = win.getSize();
    const list = await desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width, height } });
    return list.find((s) => s.id === win.getMediaSourceId())?.thumbnail.toPNG().toString('base64');
  });
  if (data) fs.writeFileSync(path.join(shots, name + '.png'), Buffer.from(data, 'base64'));
}
const settled = (id) => until('загрузка ' + id, async () => { const t = (await state()).tabs.find((x) => x.id === id); return t && t.url && !t.loading && t; }, 30000);
const steps = [];
const step = async (name, run) => { await run(); steps.push(name); console.log('ok  ' + name); };

async function local() {
  const server = http.createServer((q, r) => {
    r.setHeader('content-type', 'text/html; charset=utf-8');
    const n = q.url.slice(1) || 'home';
    r.end(`<title>Page ${n}</title><meta name="theme-color" content="#a8452f"><body style="background:#fff"><h1>${n}</h1><a id="next" href="/two">two</a><div id="ad-top" class="banner-ads" style="height:90px">ad</div><a id="blank" href="/popup" target="_blank">new</a>`);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `127.0.0.1:${server.address().port}`;
  try {
    await step('адреса и поиск различаются', () => {
      assert.equal(parseAddress('example.com/a').url, 'https://example.com/a');
      assert.equal(parseAddress('localhost:3000').url, 'http://localhost:3000/');
      assert.equal(parseAddress('погода в киеве').kind, 'search');
      assert.equal(parseAddress('пример.рф').kind, 'url');
      assert.equal(readableAddress(parseAddress('погода в киеве').url), 'погода в киеве');
      assert.equal(readableAddress('https://ru.wikipedia.org/wiki/%D0%9A%D0%BE%D1%82'), 'https://ru.wikipedia.org/wiki/Кот');
      for (const bad of ['javascript:alert(1)', 'file:///C:/x', 'data:text/html,1', '3.14', 'слово']) assert.equal(parseAddress(bad).kind, 'search', bad);
    });
    await step('первый запуск: пустая вкладка', async () => {
      const s = await until('вкладка', async () => { const x = await state(); return x?.tabs.length === 1 && x; });
      assert.equal(s.tabs[0].url, null);
      await until('шрифт', () => inPart('main', '[...document.fonts].some((f) => f.status === "loaded")'));
    });
    await step('Ctrl+K, ввод адреса, Enter', async () => {
      await key('K', ['control']);
      await until('палитра', async () => (await state()).popup === 'palette' && inPart('overlay', 'document.activeElement.id === "query"'));
      await inPart('overlay', `query.value=${JSON.stringify(base + '/one')}; query.dispatchEvent(new Event('input')); query.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))`);
      const t = await settled(1);
      assert.equal(t.title, 'Page one');
      await until('цвет темы', async () => (await state()).tabs[0].theme.toLowerCase() === '#a8452f', 3000);
      assert.equal((await state()).popup, null);
    });
    await step('ссылка, назад, вперёд', async () => {
      await inPage(base, 'document.getElementById("next").click()');
      await until('two', async () => (await state()).tabs[0].title === 'Page two');
      await key('Left', ['alt']);
      await until('назад', async () => (await state()).tabs[0].title === 'Page one');
    });
    await step('ссылка в новой вкладке', async () => {
      await inPage(base, 'document.getElementById("blank").click()');
      await until('вторая вкладка', async () => (await state()).tabs[1]?.title === 'Page popup');
    });
    await step('два экрана', async () => {
      await send('split');
      const s = await until('две панели', async () => { const x = await state(); return x.panes.length === 2 && x; });
      const seen = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].contentView.children.filter((v) => v.getVisible() && v.webContents.getURL().startsWith('http')).map((v) => v.getBounds()));
      const drawn = await inPart('main', '[...document.querySelectorAll(".pane")].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)})');
      const views = seen.map((b) => [b.x, b.y, b.width, b.height]).sort((a, b) => a[0] - b[0]);
      views.forEach((v, i) => v.forEach((n, j) => assert.ok(Math.abs(n - drawn[i][j]) <= 1, `панель ${i}: ${v} и ${drawn[i]}`)));
      await send('split');
      await until('одна панель', async () => (await state()).panes.length === 1);
      assert.equal((await state()).active, s.active);
    });
    await step('сон освобождает процесс, история сохраняется', async () => {
      await send('pick', 1);
      await inPage('/one', 'document.getElementById("next").click()');
      await until('two', async () => (await state()).tabs[0].title === 'Page two');
      await send('pick', 2);
      await send('sleepOthers');
      await until('сон', async () => (await state()).tabs[0].asleep);
      assert.equal(await inPage('/two', '1'), null);
      await send('pick', 1);
      await settled(1);
      const s = await until('история', async () => { const x = await state(); return x.canBack && x; });
      assert.equal(s.tabs[0].title, 'Page two');
    });
    await step('ошибка загрузки', async () => {
      await send('new');
      await send('go', '127.0.0.1:9');
      await until('ошибка', async () => (await state()).tabs.at(-1).error);
      assert.match(await inPart('main', 'document.querySelector(".pane").innerText'), /не открылся/);
      await shot('error');
      await key('W', ['control']);
      await until('закрыта', async () => (await state()).tabs.length === 2);
    });
    await step('сайт не видит внутренностей Velm', async () => {
      const found = await inPage(base, '[typeof velm, typeof require, typeof process, navigator.userAgent].join()');
      assert.equal(await inPage(base, 'fetch("velm://ui/index.html").then(() => "open", () => "closed")'), 'closed');
      assert.match(found, /^undefined,undefined,undefined,/);
      assert.doesNotMatch(found, /electron|velm/i);
    });
    await step('реклама на странице спрятана, запросы к рекламе закрыты', async () => {
      await until('фильтры', async () => (await state()).shieldReady);
      const site = 'http://site.localhost:' + base.split(':')[1]; // element rules need a domain, not a bare IP
      await send('goNew', site + '/ads');
      await until('спрятана', () => inPage('/ads', 'getComputedStyle(document.querySelector(".banner-ads")).display === "none"'));
      await inPage('/ads', 'fetch("https://securepubads.g.doubleclick.net/tag/js/gpt.js",{mode:"no-cors"}).then((r) => r.text()).then((t) => "open" + t.length, () => "blocked")');
      await until('счётчик', async () => (await state()).tabs.at(-1).blocked > 0);
      await send('shield');
      await until('видна', () => inPage('/ads', 'getComputedStyle(document.querySelector(".banner-ads")).display === "block"'));
      await send('shield');
      await send('close', (await state()).active);
      await until('закрыта', async () => (await state()).tabs.length === 2);
    });
    await step('тёмные страницы', async () => {
      await send('dark');
      await until('тёмная', () => inPage('/two', 'getComputedStyle(document.documentElement).filter.includes("invert")'));
      await send('dark');
      await until('светлая', () => inPage('/two', 'getComputedStyle(document.documentElement).filter === "none"'));
    });
    await step('расположения панелей', async () => {
      for (const layout of ['top', 'none', 'side']) {
        await send('layout', layout);
        await until(layout, async () => (await state()).layout === layout);
        await shot('layout-' + layout);
      }
    });
    await step('вкладки возвращаются после перезапуска', async () => {
      const before = (await state()).tabs.map((t) => t.url);
      await app.evaluate(({ BrowserWindow }) => { setTimeout(() => BrowserWindow.getAllWindows()[0].close(), 50); });
      await new Promise((r) => app.process().once('exit', r));
      app = await launch();
      const s = await until('вкладки', async () => { const x = await state(); return x?.tabs.length === before.length && x.active && x; });
      assert.deepEqual(s.tabs.map((t) => t.url), before);
      assert.equal(s.tabs.filter((t) => t.asleep).length, before.length - 1);
    });
  } finally { server.close(); }
}

async function library() {
  const files = path.join(profile, 'files');
  fs.mkdirSync(files);
  const server = http.createServer((q, r) => {
    const n = decodeURIComponent(q.url.slice(1));
    if (n.startsWith('file')) {
      const size = n.includes('slow') ? 5e6 : 2000;
      r.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': size, 'content-disposition': 'attachment; filename="report.txt"' });
      if (size === 2000) return r.end(Buffer.alloc(size, 65));
      return r.write(Buffer.alloc(1e6, 65)); // the rest never comes
    }
    r.setHeader('content-type', 'text/html; charset=utf-8');
    r.end(`<!doctype html><title>Страница ${n}</title><meta name="color-scheme" content="light dark"><meta name="theme-color" content="#2e7d5b"><body style="font:18px sans-serif;margin:40px"><h1>${n}</h1>${'<p>Длинный текст страницы, который можно долго листать вниз.</p>'.repeat(120)}<a id="file" href="/file" target="_blank">file</a>`);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = '127.0.0.1:' + server.address().port;
  const active = async () => { const s = await state(); return s.tabs.find((x) => x.id === s.active); };
  const open = async (n) => { await send('go', base + '/' + n); await until(n, async () => { const x = await active(); return x.title === 'Страница ' + n && !x.loading; }); };
  const listed = () => inPart('overlay', '[...document.querySelectorAll("#list .title")].map((e) => e.textContent)');
  const cursor = (x, y) => app.evaluate(({ screen, BrowserWindow }, [x, y]) => {
    const win = BrowserWindow.getAllWindows()[0], b = win.getContentBounds();
    win.isFocused = () => true;
    screen.getCursorScreenPoint = () => ({ x: b.x + x, y: b.y + y });
  }, [x, y]);
  const islandBounds = () => app.evaluate(({ BrowserWindow }) => {
    const v = BrowserWindow.getAllWindows()[0].contentView.children.find((c) => c.webContents.getURL().endsWith('#island'));
    return { ...v.getBounds(), shown: v.getVisible() };
  });
  try {
    await app.evaluate(({ app }, files) => app.setPath('downloads', files), files);
    await until('вкладка', async () => (await state())?.tabs.length);
    await send('set', { key: 'theme', value: 'light' });
    await step('история записывается и ищется', async () => {
      await open('горы'); await open('море'); await open('горы');
      await send('popup', 'library:history');
      assert.deepEqual(await until('список', async () => { const l = await listed(); return l.length && l; }), ['Страница горы', 'Страница море']);
      await inPart('overlay', 'const f=document.querySelector("input#find"); f.focus(); f.value="мор"; f.dispatchEvent(new Event("input"))');
      await until('поиск', async () => (await listed()).join() === 'Страница море');
      await shot('history');
      await inPart('overlay', 'document.querySelector("#list .x").click()');
      await until('удалена', async () => /Ничего/.test(await inPart('overlay', 'document.querySelector("#list").innerText')));
      await send('closePopup');
    });
    await step('подсказки из истории в командной строке', async () => {
      await key('K', ['control']);
      await until('палитра', async () => (await state()).popup === 'palette');
      await until('подсказка', () => inPart('overlay', 'query.value="гор"; query.oninput(); [...document.querySelectorAll("#results button")].length > 0'));
      await open('море');
      await key('K', ['control']);
      await until('палитра', async () => (await state()).popup === 'palette');
      await inPart('overlay', 'query.value="страница гор"; query.oninput()');
      await until('история', () => inPart('overlay', '[...document.querySelectorAll("#results button")].some((b) => b.innerText.includes("Страница горы"))'));
      await send('closePopup');
    });
    await step('закладки: Ctrl+D, начальная страница, снятие', async () => {
      await key('D', ['control']);
      await until('звезда', async () => (await state()).starred);
      await send('new');
      await until('на начальной', () => inPart('main', 'document.querySelector(".marks")?.innerText === "Страница море"'));
      await shot('start');
      await inPart('main', 'document.querySelector(".marks button").click()');
      await until('открылась', async () => (await active()).title === 'Страница море');
      await key('D', ['control']);
      await until('снята', async () => !(await state()).starred && !(await state()).marks.length);
      await key('D', ['control']);
      await until('снова', async () => (await state()).starred);
    });
    await step('поисковик меняется', async () => {
      await send('popup', 'library:settings');
      await until('настройки', () => inPart('overlay', '!document.querySelector("#settings").hidden'));
      await shot('settings');
      await inPart('overlay', 'document.querySelector("[data-set=engine][data-value=google]").click()');
      await until('google', async () => (await state()).engine === 'google');
      assert.match(parseAddress('кот', 'google').url, /^https:\/\/www\.google\.com\/search\?q=/);
      assert.equal(readableAddress('https://www.google.com/search?q=%D0%BA%D0%BE%D1%82&sca=1'), 'кот');
      await app.evaluate(({ session }) => session.fromPartition('persist:web').protocol.handle('https', (q) => new Response('<title>' + new URL(q.url).host + '</title>', { headers: { 'content-type': 'text/html' } })));
      await send('go', 'кот учёный');
      await until('поиск в google', async () => (await active()).title === 'www.google.com');
      await app.evaluate(({ session }) => session.fromPartition('persist:web').protocol.unhandle('https'));
      await send('set', { key: 'engine', value: 'нет такого' });
      await sleep(150);
      assert.equal((await state()).engine, 'google');
    });
    await step('загрузки: файл, имя, вкладка, пометка', async () => {
      await open('море');
      const tabs = (await state()).tabs.length;
      await inPage('/' + encodeURI('море'), 'document.getElementById("file").click()');
      await until('файл', () => fs.existsSync(path.join(files, 'report.txt')) && fs.statSync(path.join(files, 'report.txt')).size === 2000);
      await until('пустая вкладка закрыта', async () => (await state()).tabs.length === tabs);
      await send('go', base + '/file2');
      await until('второй', () => fs.existsSync(path.join(files, 'report (1).txt')));
      await until('адрес вернулся', async () => (await active()).title === 'Страница море' && !(await active()).url.includes('file'));
      await until('пометка', () => fs.readFileSync(path.join(files, 'report.txt:Zone.Identifier'), 'utf8').includes('ZoneId=3'));
    });
    await step('загрузки: ход, пауза, отмена', async () => {
      await send('go', base + '/file-slow');
      await until('ход', async () => { const d = (await state()).downloads; return d.shown && d.progress > 0.1 && d.progress < 0.9; });
      await key('J', ['control']);
      await until('строка', () => inPart('overlay', '/из 4,8/.test(document.querySelector("#list .meta")?.innerText)'));
      await inPart('overlay', 'document.querySelector("#list .pause").click()');
      await until('пауза', () => inPart('overlay', '/На паузе/.test(document.querySelector("#list .meta").innerText)'));
      await shot('downloads');
      await inPart('overlay', 'document.querySelector("#list .x").click()');
      await until('отмена', () => inPart('overlay', '/Отменено/.test(document.querySelector("#list .meta").innerText)'));
      await until('значок ушёл', async () => { await send('library', { section: 'downloads' }); return !(await state()).downloads.shown; });
      await send('closePopup');
    });
    await step('островок: прокрутка сжимает, курсор раскрывает', async () => {
      await cursor(300, 300);
      await send('set', { key: 'layout', value: 'none' });
      await until('островок', async () => (await islandBounds()).shown && (await inPart('island', '!!state')));
      await sleep(600);
      const wide = await islandBounds();
      await shot('island');
      const scroll = (y) => inPage('/' + encodeURI('море'), `scrollBy(0, ${y})`);
      await scroll(400);
      await until('сжался', async () => (await state()).compact);
      await until('границы сжались', async () => { const b = await islandBounds(); return b.width < wide.width - 80 && b.height < wide.height; });
      await shot('island-compact');
      const small = await islandBounds();
      assert.equal(small.x + small.width / 2, wide.x + wide.width / 2);
      await cursor(small.x + small.width / 2, small.y + 10);
      await until('раскрылся от курсора', async () => !(await state()).compact);
      await cursor(300, 300);
      await until('снова сжался', async () => (await state()).compact);
      await scroll(-120);
      await until('раскрылся от прокрутки вверх', async () => !(await state()).compact);
      await scroll(400);
      await until('сжался', async () => (await state()).compact);
      await inPart('island', 'document.querySelector(".island").click()');
      await until('раскрылся от нажатия', async () => !(await state()).compact);
      await open('горы');
      assert.equal((await state()).compact, false);
    });
    await step('островок: вкладки, колёсико, поиск снизу, кнопки окна', async () => {
      const before = (await state()).active;
      await inPart('island', 'document.querySelector(".island").dispatchEvent(new WheelEvent("wheel", { deltaY: 100 }))');
      await until('другая вкладка', async () => (await state()).active !== before);
      await send('popup', 'tabs');
      await shot('island-tabs');
      await send('popup', 'menu');
      await shot('island-menu');
      await send('popup', 'guard');
      await send('address');
      await until('островок спрятан', async () => !(await islandBounds()).shown);
      await shot('island-search');
      await key('Escape');
      await until('островок вернулся', async () => (await islandBounds()).shown);
      const corner = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].contentView.children.find((c) => c.webContents.getURL().endsWith('#corner')).getVisible());
      assert.equal(await corner(), false);
      await cursor(600, 3);
      await until('кнопки окна', corner);
      await shot('island-corner');
      await cursor(300, 300);
      await until('кнопки ушли', async () => !(await corner()));
    });
    await step('тёмная тема', async () => {
      await send('set', { key: 'theme', value: 'dark' });
      await until('интерфейс', () => inPart('main', 'getComputedStyle(document.body).color === "rgb(232, 239, 242)"'));
      await until('сайт знает о теме', () => inPage(base, 'matchMedia("(prefers-color-scheme:dark)").matches'));
      await shot('dark-island');
      await send('set', { key: 'layout', value: 'side' });
      await shot('dark-side');
      await send('popup', 'library:settings');
      await shot('dark-settings');
      await send('closePopup');
      await send('new');
      await shot('dark-start');
      await key('K', ['control']);
      await shot('dark-palette');
      await send('closePopup');
    });
    await step('всё сохраняется, историю можно очистить', async () => {
      await app.evaluate(({ BrowserWindow }) => { setTimeout(() => BrowserWindow.getAllWindows()[0].close(), 50); });
      await new Promise((r) => app.process().once('exit', r));
      app = await launch();
      const s = await until('запуск', async () => { const x = await state(); return x?.active && x; });
      assert.deepEqual([s.theme, s.engine, s.marks.length], ['dark', 'google', 1]);
      await send('popup', 'library:history');
      await until('история', async () => (await listed()).includes('Страница горы'));
      await inPart('overlay', 'document.querySelector("#wipe").click()');
      assert.ok((await listed()).length);
      await inPart('overlay', 'document.querySelector("#wipe").click()');
      await until('пусто', async () => /пуста/.test(await inPart('overlay', 'document.querySelector("#list").innerText')));
      assert.equal(fs.readFileSync(path.join(profile, 'history.json'), 'utf8'), '[]');
    });
  } finally { server.closeAllConnections(); server.close(); }
}

async function care() {
  const server = http.createServer((q, r) => {
    const n = q.url.slice(1);
    r.setHeader('content-type', 'text/html; charset=utf-8');
    r.end(`<!doctype html><title>Page ${n}</title><meta name="color-scheme" content="light dark"><body style="font:18px sans-serif;margin:40px"><h1>${n}</h1><input id="text"><a id="next" href="/two">two</a>${n === 'guarded' ? '<script>addEventListener("beforeunload", (e) => e.preventDefault())</script>' : ''}`);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = '127.0.0.1:' + server.address().port;
  const active = async () => { const s = await state(); return s.tabs.find((x) => x.id === s.active); };
  const open = async (n, how = 'go') => { await send(how, base + '/' + n); await until(n, async () => { const x = await active(); return x.title === 'Page ' + n && !x.loading; }); };
  const type = async (match) => {
    await inPage(match, 'document.getElementById("text").focus()');
    await app.evaluate(({ webContents }, match) => { const c = webContents.getAllWebContents().find((w) => w.getURL().includes(match)); c.focus(); c.sendInputEvent({ type: 'char', keyCode: 'a' }); }, match);
    await until('набран текст', () => inPage(match, 'document.getElementById("text").value === "a"'));
  };
  const answer = (n) => app.evaluate(({ dialog }, n) => { globalThis.asked = 0; dialog.showMessageBoxSync = () => { globalThis.asked++; return n; }; }, n);
  const asked = () => app.evaluate(() => globalThis.asked);
  try {
    await until('вкладка', async () => (await state())?.tabs.length);
    await step('страница с несохранённым: вопрос, остаться, уйти', async () => {
      await open('guarded');
      await type('/guarded');
      await answer(0);
      await inPage('/guarded', 'document.getElementById("next").click()');
      await until('вопрос', async () => (await asked()) === 1);
      await sleep(200);
      assert.equal((await active()).title, 'Page guarded');
      assert.equal((await active()).loading, false);
      await answer(1);
      await inPage('/guarded', 'document.getElementById("next").click()');
      await until('ушли', async () => (await active()).title === 'Page two');
    });
    await step('вкладка с набранным текстом не засыпает', async () => {
      await open('form', 'goNew');
      await type('/form');
      await open('other', 'goNew');
      await send('sleepOthers');
      await until('сон', async () => (await state()).tabs[0].asleep);
      const form = (await state()).tabs.find((x) => x.title === 'Page form');
      assert.equal(form.asleep, false);
      assert.equal(await inPage('/form', 'document.getElementById("text").value'), 'a');
    });
    await step('Ctrl + колёсико меняет масштаб', async () => {
      const zoom = () => app.evaluate(({ webContents }) => webContents.getAllWebContents().find((w) => w.getURL().includes('/other')).getZoomLevel());
      await app.evaluate(({ webContents }) => webContents.getAllWebContents().find((w) => w.getURL().includes('/other')).emit('zoom-changed', {}, 'in'));
      assert.equal(await zoom(), 0.5);
      await key('0', ['control']);
      await until('сброс', async () => (await zoom()) === 0);
    });
    await step('упавшая страница и упавший интерфейс возвращаются', async () => {
      await app.evaluate(({ webContents }) => webContents.getAllWebContents().find((w) => w.getURL().includes('/other')).forcefullyCrashRenderer());
      await until('сообщение', async () => (await active()).error?.description === 'crashed');
      await until('кнопка', () => inPart('main', '!!document.querySelector(".pane.error .retry")'));
      await inPart('main', 'document.querySelector(".retry").click()');
      await until('страница', async () => !(await active()).error && (await active()).title === 'Page other');
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].contentView.children.find((c) => c.webContents.getURL().endsWith('#overlay')).webContents.forcefullyCrashRenderer());
      await sleep(30); // a popup asked for before the part is back
      await send('popup', 'library:settings');
      await until('настройки', () => inPart('overlay', '!!state && !document.querySelector("#settings").hidden && !document.querySelector(".card.library").hidden'));
    });
    await step('цвета: отдельно для светлой и тёмной темы', async () => {
      const hue = (part) => inPart(part, 'String((Number(document.documentElement.style.getPropertyValue("--h")) % 360 + 360) % 360)'); // where the colour is going
      const click = (name, value) => inPart('overlay', `document.querySelector('[data-set=${name}][data-value=${value}]').click()`);
      const names = await inPart('overlay', '[...document.querySelectorAll("[data-set=accentLight]")].map((b) => b.dataset.value)');
      assert.equal(names.length, 9);
      await click('theme', 'light');
      const hues = new Set();
      for (const name of names) {
        await click('accentLight', name);
        await until(name, async () => (await state()).accentLight === name);
        await until('нарисован', () => inPart('overlay', `document.querySelector('[data-set=accentLight][data-value=${name}]').getAttribute('aria-checked') === 'true'`));
        hues.add(await hue('main'));
      }
      assert.ok(hues.size >= 8, [...hues].join());
      await click('accentLight', 'rose');
      await until('роза', async () => (await hue('main')) === '342' && (await hue('overlay')) === '342');
      await shot('color-settings-light');
      await click('theme', 'dark');
      await click('accentDark', 'lavender');
      await until('лаванда', async () => (await hue('main')) === '262' && (await hue('overlay')) === '262');
      await shot('color-settings-dark');
      await send('closePopup');
      await send('new');
      for (const name of ['lavender', 'peach', 'graphite']) { await send('set', { key: 'accentDark', value: name }); await shot('color-dark-' + name); }
      await send('set', { key: 'theme', value: 'light' });
      await until('снова роза', async () => (await hue('main')) === '342');
      for (const name of ['rose', 'sky', 'sand']) { await send('set', { key: 'accentLight', value: name }); await shot('color-light-' + name); }
      await send('set', { key: 'accentLight', value: 'нет такого' });
      await sleep(150);
      assert.equal((await state()).accentLight, 'sand');
    });
    await step('после сбоя вкладки на месте, окно не теряется за экраном', async () => {
      const urls = (await state()).tabs.filter((x) => x.url).map((x) => x.url);
      const file = path.join(profile, 'velm.json');
      await send('pick', (await state()).tabs[1].id);
      await until('сохранено само', () => JSON.parse(fs.readFileSync(file, 'utf8')).tabs.length === urls.length, 9000);
      await sleep(5200);
      const pid = await app.evaluate(() => process.pid);
      require('node:child_process').spawnSync('taskkill', ['/pid', String(pid), '/t', '/f']); // as if it crashed
      await sleep(1500);
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      assert.deepEqual(saved.tabs.map((x) => x.url), urls);
      fs.writeFileSync(file, JSON.stringify({ ...saved, bounds: { x: 90000, y: 90000, width: 1100, height: 700 } }));
      app = await launch();
      const s = await until('запуск', async () => { const x = await state(); return x?.active && x; });
      assert.deepEqual(s.tabs.map((x) => x.url), urls);
      const seen = await app.evaluate(({ BrowserWindow, screen }) => { const b = BrowserWindow.getAllWindows()[0].getBounds(); return screen.getAllDisplays().some(({ bounds: a }) => b.x < a.x + a.width && b.x + b.width > a.x && b.y < a.y + a.height && b.y >= a.y - 10); });
      assert.ok(seen);
    });
  } finally { server.closeAllConnections(); server.close(); }
}

const rowsNow = () => inPart('overlay', '[...document.querySelectorAll("#results button")].map((b) => b.querySelector("span").textContent)');
// Letters go one by one, as from a keyboard.
async function typeQuery(text) {
  for (const c of text) await app.evaluate(({ webContents }, c) => webContents.getAllWebContents().find((w) => w.getURL().endsWith('#overlay')).sendInputEvent({ type: 'char', keyCode: c }), c);
}
const queryState = () => inPart('overlay', '(() => { const i = document.querySelector("#query"); return [i.value, i.selectionStart, i.selectionEnd]; })()');

async function search() {
  const active = async () => { const s = await state(); return s.tabs.find((x) => x.id === s.active); };
  const palette = async () => { await key('K', ['control']); await until('поиск открыт', async () => (await state()).popup === 'palette' && inPart('overlay', 'document.activeElement.id === "query"')); };
  await until('вкладка', async () => (await state())?.tabs.length);
  await app.evaluate(({ session }) => {
    globalThis.asked = [];
    session.fromPartition('hints').protocol.handle('https', (q) => {
      const u = new URL(q.url), text = u.searchParams.get('q');
      globalThis.asked.push([u.host, text, q.headers.get('cookie')]);
      return new Response(JSON.stringify([text, [text + ' сегодня', text + ' на неделю', text]]), { headers: { 'content-type': 'application/json' } });
    });
    session.fromPartition('persist:web').protocol.handle('https', (q) => new Response('<title>' + new URL(q.url).host + '</title><p>page', { headers: { 'content-type': 'text/html' } }));
  });
  const asked = () => app.evaluate(() => globalThis.asked);
  await send('set', { key: 'theme', value: 'light' });
  await step('имена в интерфейсе не повторяются', async () => {
    for (const part of ['main', 'overlay']) assert.deepEqual(await inPart(part, '(() => { const all = [...document.querySelectorAll("[id]")].map((e) => e.id); return all.filter((id, i) => all.indexOf(id) !== i); })()'), []);
    await send('popup', 'menu');
    await until('меню', () => inPart('overlay', '!document.querySelector(".menu").hidden && document.querySelector("#star-button").hidden'));
    await send('popup', 'library:settings');
    await until('настройки', () => inPart('overlay', '!document.querySelector("#settings").hidden && document.querySelector("input#find").hidden'));
    await send('closePopup');
  });
  await step('поиск раскрывается ровно на месте поля', async () => {
    const field = await until('поле', async () => (await state()).field);
    await shot('search-closed');
    await inPart('main', 'document.querySelector(".search").click()');
    await until('открыт', async () => (await state()).popup === 'palette');
    const box = await until('место', () => inPart('overlay', '(() => { const r = document.querySelector("#query").getBoundingClientRect(); return r.width && { x: r.x, y: r.y, width: r.width }; })()'));
    assert.deepEqual(box, field);
    assert.deepEqual(await rowsNow(), []);
    await shot('search-empty');
  });
  await step('подсказки поисковика с первых букв, без cookie', async () => {
    await typeQuery('погода');
    await until('подсказки', async () => (await rowsNow()).includes('погода сегодня'));
    assert.deepEqual((await rowsNow()).slice(0, 3), ['погода', 'погода сегодня', 'погода на неделю']);
    const list = await asked();
    assert.ok(list.length && list.length < 6 && list.every(([host, , cookie]) => host === 'duckduckgo.com' && !cookie), JSON.stringify(list));
    await shot('search-hints');
    await key('Down'); await key('Down');
    await key('Return');
    await until('поиск', async () => /q=%D0%BF.*%D0%BD%D0%B5%D0%B4/i.test((await active()).url || ''));
  });
  await step('имя известного сайта, даже по-русски', async () => {
    await palette();
    await typeQuery('ютуб');
    await until('ютуб', async () => (await rowsNow())[0] === 'youtube.com');
    await key('Return');
    await until('открылся', async () => (await active()).title === 'youtube.com' && !(await active()).loading);
  });
  await step('посещённый сайт дописывается в поле', async () => {
    await send('new');
    await palette();
    await typeQuery('yo');
    await until('дописан', async () => (await queryState()).join() === 'youtube.com,2,11');
    await typeQuery('u');
    await until('дописан дальше', async () => (await queryState()).join() === 'youtube.com,3,11');
    await shot('search-site');
    await key('Backspace');
    await until('стёрто', async () => (await queryState()).join() === 'you,3,3');
    await sleep(300);
    assert.equal((await queryState())[0], 'you');
    assert.equal((await rowsNow())[0], 'you');
    await send('closePopup');
    await palette();
    await typeQuery('yout');
    await until('дописан', async () => (await queryState())[0] === 'youtube.com');
    await key('Return');
    await until('открылся', async () => (await active()).title === 'youtube.com');
  });
  await step('адреса и пароли не уходят поисковику, настройка выключает подсказки', async () => {
    await app.evaluate(() => { globalThis.asked = []; });
    await palette();
    await typeQuery('user:pass@site.com/x');
    await sleep(400);
    assert.ok((await asked()).every(([, q]) => !/[:@/]/.test(q)));
    await send('closePopup');
    await send('set', { key: 'hints', value: false });
    await app.evaluate(() => { globalThis.asked = []; });
    await palette();
    await typeQuery('погода');
    await sleep(400);
    assert.deepEqual(await asked(), []);
    await send('closePopup');
    await send('set', { key: 'hints', value: true });
    await send('set', { key: 'engine', value: 'google' });
    await palette();
    await typeQuery('погода');
    await until('google', async () => (await asked()).some(([host]) => host === 'suggestqueries.google.com'));
    await until('подсказки', async () => (await rowsNow()).includes('погода сегодня'));
    await shot('search-page');
    await send('closePopup');
  });
  await step('команды по первым буквам, выбор не прыгает', async () => {
    await palette();
    await typeQuery('загр');
    await until('команда', async () => (await rowsNow())[0] === 'Загрузки');
    await key('Return');
    await until('загрузки', () => inPart('overlay', '!document.querySelector(".card.library").hidden'));
    await send('closePopup');
    await send('set', { key: 'layout', value: 'none' });
    await palette();
    await until('островок загружен', () => inPart('corner', '!!state'));
    await sleep(300);
    assert.deepEqual(await app.evaluate(({ webContents }) => webContents.getAllWebContents().filter((w) => w.isFocused()).map((w) => w.getURL().split('#')[1])), ['overlay']);
    await typeQuery('погода');
    await until('подсказки', async () => (await rowsNow()).length >= 3);
    await key('Up');
    const chosen = () => inPart('overlay', 'document.querySelector(".chosen span").textContent');
    await until('выбрана вторая', async () => (await chosen()) === (await rowsNow())[1]);
    await sleep(300);
    assert.equal(await chosen(), (await rowsNow())[1]);
    await shot('search-island');
    await send('closePopup');
    await send('set', { key: 'layout', value: 'side' });
  });
  await step('голос: микрофон открывает поиск, слова ищутся', async () => {
    await send('closePopup');
    if (process.platform !== 'win32') return;
    // F24 instead of Win + H: nobody is recorded during a check.
    await app.evaluate(({ BrowserWindow, app }, file) => {
      globalThis.voice = process.mainModule.require(file); voice.keys = [0x87]; globalThis.pressed = [];
      const win = BrowserWindow.getAllWindows()[0];
      app.focus({ steal: true }); win.focus();
      win.contentView.children.find((c) => c.webContents.getURL().endsWith('#overlay')).webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown') pressed.push(i.key); });
    }, path.join(__dirname, '..', 'src', 'voice.js'));
    await send('goNew', ''); await send('new');
    await until('микрофон', () => inPart('main', '!!document.querySelector(".pane .mic")?.offsetWidth'));
    await shot('voice-start');
    await inPart('main', 'document.querySelector(".pane .mic").click()');
    await until('поиск', async () => (await state()).popup === 'palette');
    await until('клавиша дошла до поля', () => app.evaluate(() => pressed.includes('F24')), 8000);
    await shot('voice-open');
    await inPart('overlay', 'document.querySelector(".palette .mic").click()');
    await until('второе нажатие', () => app.evaluate(() => pressed.filter((k) => k === 'F24').length === 2), 5000);
    assert.equal(await inPart('overlay', 'document.activeElement.id'), 'query');
    // Words come as a composition, the way Windows gives them.
    await app.evaluate(async ({ webContents }) => {
      const c = webContents.getAllWebContents().find((w) => w.getURL().endsWith('#overlay')), d = c.debugger; d.attach();
      await d.sendCommand('Input.imeSetComposition', { text: 'юту', selectionStart: 3, selectionEnd: 3 });
      await d.sendCommand('Input.imeSetComposition', { text: 'ютуб', selectionStart: 4, selectionEnd: 4 });
      await d.sendCommand('Input.insertText', { text: 'ютуб' }); d.detach();
    });
    await until('youtube первым', () => inPart('overlay', 'document.querySelector("#query").value === "ютуб" && document.querySelector("#results .chosen .name").textContent === "youtube.com"'));
    await send('closePopup');
    await until('закрыт', async () => !(await state()).popup);
    await sleep(300);
    await key('Space', ['control', 'shift']);
    await until('с клавиатуры', () => app.evaluate(() => pressed.filter((k) => k === 'F24').length === 3), 5000);
    assert.equal((await state()).popup, 'palette');
    await app.evaluate(() => voice.stop());
    await send('closePopup');
  });
  await step('горячие клавиши: новые работают, все есть в списке', async () => {
    const was = (await state()).layout;
    await key('F10'); await until('без панелей', async () => (await state()).layout === 'none');
    await key('F10'); await until('панели вернулись', async () => (await state()).layout === was);
    await key('\\', ['control']); await until('два экрана', async () => (await state()).panes.length === 2);
    await key('\\', ['control']); await until('один экран', async () => (await state()).panes.length === 1);
    await key('O', ['control', 'shift']); await until('закладки', async () => (await state()).popup === 'library');
    await key('F1');
    await until('список', () => inPart('overlay', 'document.querySelectorAll(".keys div").length === 30 && document.querySelector(".library nav .on").dataset.section === "settings"'));
    await sleep(500); await shot('keys');
    await key('Escape'); await until('закрыто', async () => !(await state()).popup);
  });
  await step('тёмная и цветная темы, другие окна', async () => {
    await send('new');
    await send('set', { key: 'accentLight', value: 'rose' });
    await palette();
    await typeQuery('пого');
    await until('подсказки', async () => (await rowsNow()).length >= 3);
    await shot('search-rose');
    await send('closePopup');
    await send('popup', 'menu');
    await shot('search-menu');
    await send('closePopup');
    await send('set', { key: 'theme', value: 'dark' });
    await palette();
    await typeQuery('пого');
    await until('подсказки', async () => (await rowsNow()).length >= 3);
    await shot('search-dark');
    await send('closePopup');
    await send('popup', 'library:settings');
    await shot('search-settings');
    await send('closePopup');
  });
}

// Asks Windows what is under a point: 1 is ours, 2 is a handle that drags the window and swallows clicks.
async function underCursor(selector) {
  const [x, y] = await inPart('main', `(() => { const r = [...document.querySelectorAll('${selector}')].find((e) => e.offsetWidth).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  const at = await app.evaluate(({ BrowserWindow, screen }, [x, y]) => {
    const w = BrowserWindow.getAllWindows()[0], b = w.getContentBounds(), q = screen.dipToScreenPoint({ x: Math.round(b.x + x), y: Math.round(b.y + y) });
    return [w.getNativeWindowHandle().readBigUInt64LE().toString(), q.y * 65536 + (q.x & 65535)];
  }, [x, y]);
  return Number(require('node:child_process').execFileSync('powershell', ['-NoProfile', '-Command', `Add-Type -Name W -Namespace U -MemberDefinition '[DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, IntPtr l);'; [U.W]::SendMessage([IntPtr]${at[0]}, 0x84, [IntPtr]0, [IntPtr](${at[1]}))`]).toString());
}

async function apps() {
  const click = async (part, selector) => {
    const [x, y] = await inPart(part, `(() => { const r = [...document.querySelectorAll('${selector}')].find((e) => e.offsetWidth).getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; })()`);
    await app.evaluate(({ webContents }, [part, x, y]) => {
      const c = webContents.getAllWebContents().find((w) => w.getURL().endsWith('index.html#' + part));
      c.sendInputEvent({ type: 'mouseMove', x, y });
      c.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 });
      c.sendInputEvent({ type: 'mouseUp', x, y, button: 'left', clickCount: 1 });
    }, [part, x, y]);
  };
  await until('вкладка', async () => (await state())?.tabs.length);
  await app.evaluate(({ session }) => session.fromPartition('persist:web').protocol.handle('https', (q) => new Response('<title>' + new URL(q.url).host + '</title><h1>page', { headers: { 'content-type': 'text/html' } })));
  await send('set', { key: 'theme', value: 'light' });
  await step('текущая вкладка закрывается мышью, сбоку и сверху', async () => {
    assert.equal(await inPart('main', 'getComputedStyle(document.querySelector(".tab .shut")).display'), 'none');
    await send('close', 1);
    assert.equal((await state()).tabs[0].id, 1);
    for (const layout of ['side', 'top']) {
      await send('set', { key: 'layout', value: layout });
      await send('goNew', 'https://one.example/');
      await send('new');
      await sleep(900);
      if (process.platform === 'win32') {
        assert.equal(await underCursor('.tab.on .shut'), 1, 'крестик тянет окно');
        assert.equal(await underCursor('.tab.on .name'), 1);
      }
      for (let left = (await state()).tabs.length; left > 1; left--) {
        const id = (await state()).active;
        await click('main', '.tab.on .shut');
        await until('закрылась', async () => { const s = await state(); return s.tabs.length === left - 1 && !s.tabs.some((x) => x.id === id); }, 3000);
        await until('исчезла с экрана', async () => (await inPart('main', '[...document.querySelectorAll(".tab")].filter((e) => e.offsetWidth).length')) === left - 1, 3000);
        await sleep(300);
      }
      if ((await state()).tabs[0].url) { await click('main', '.tab.on .shut'); await until('пустая', async () => !(await state()).tabs[0].url); await sleep(300); }
    }
    await send('set', { key: 'layout', value: 'side' });
  });
  const order = () => inPart('overlay', '[...document.querySelectorAll(".fav .app span")].map((e) => e.textContent)');
  await step('панель Google: избранное, карандаш, открытие', async () => {
    await click('main', '[data-value=google]');
    await until('окно', () => inPart('overlay', '!document.querySelector(".card.google").hidden'));
    assert.deepEqual((await order()).slice(0, 3), ['Аккаунт', 'Поиск', 'Карты']);
    assert.equal(await inPart('overlay', 'document.querySelectorAll(".rest .app").length'), 9);
    await shot('apps-google');
    await click('overlay', '#edit'); await sleep(100);
    await click('overlay', '.rest .app');
    await until('добавлен', async () => (await order()).at(-1) === 'Gemini');
    await click('overlay', '.fav .app');
    await until('убран', async () => (await order())[0] === 'Поиск' && (await state()).popup === 'google');
    await shot('apps-edit');
    await click('overlay', '#edit'); await sleep(100);
    await click('overlay', '.fav .app');
    await until('поиск открыт', async () => { const s = await state(); return s.tabs.length === 1 && s.popup === null && s.tabs[0].title === 'www.google.com'; });
    assert.equal(JSON.parse(fs.readFileSync(path.join(profile, 'velm.json'), 'utf8')).favourites.at(-1), 'gemini');
    await send('favourites', ['../x']);
    assert.equal((await state()).favourites.length, 9);
  });
  await step('кнопка ИИ у щита: открывает рядом, не вместо', async () => {
    const x = await inPart('main', '["[data-value=ai]", "#guard"].map((s) => document.querySelector(s).getBoundingClientRect().x)');
    assert.equal(x[1] - x[0], 36);
    await click('main', '[data-value=ai]');
    await until('окно', () => inPart('overlay', '!document.querySelector(".card.ai").hidden'));
    await shot('apps-ai');
    await click('overlay', '.ai .app:nth-child(2)');
    await until('помощник', async () => { const s = await state(); return s.tabs.length === 2 && s.popup === null && s.tabs[1].title === 'claude.ai'; });
    await send('set', { key: 'layout', value: 'none' });
    await until('островок', () => inPart('island', '!!state'));
    await send('popup', 'menu'); await sleep(500);
    await click('overlay', '.menu [data-value=google]');
    await until('окно', () => inPart('overlay', '!document.querySelector(".card.google").hidden'));
    await shot('apps-none');
    const size = await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0], s = w.getSize(); w.setSize(660, 460); return s; });
    await sleep(300);
    assert.equal(await inPart('overlay', '(() => { const r = document.querySelector(".card.google").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()'), true, 'не помещается');
    await app.evaluate(({ BrowserWindow }, s) => BrowserWindow.getAllWindows()[0].setSize(...s), size);
    await send('closePopup');
    await send('set', { key: 'layout', value: 'side' });
  });
  await step('настройки: сервисы и анимации выключаются и запоминаются', async () => {
    await send('new');
    await send('popup', 'library:settings');
    await until('настройки', () => inPart('overlay', '!document.querySelector("#settings").hidden'));
    await sleep(500);
    for (const key of ['google', 'ai', 'motion']) await click('overlay', '[data-set=' + key + ']');
    await until('выключено', async () => { const s = await state(); return !s.google && !s.ai && !s.motion; });
    await shot('apps-settings');
    assert.equal(await inPart('main', '[...document.querySelectorAll("[data-value=google],[data-value=ai]")].filter((e) => e.offsetWidth).length'), 0);
    await send('closePopup'); await sleep(60);
    assert.equal(await inPart('overlay', '[...document.querySelectorAll(".card")].filter((c) => !c.hidden).length'), 0);
    await send('popup', 'menu'); await sleep(40);
    assert.equal(await inPart('overlay', 'document.getAnimations().length'), 0);
    await send('new'); await send('pick', (await state()).tabs[0].id); await sleep(40);
    assert.equal(await inPart('main', 'document.getAnimations().length'), 0);
    const saved = JSON.parse(fs.readFileSync(path.join(profile, 'velm.json'), 'utf8'));
    assert.deepEqual([saved.google, saved.ai, saved.motion], [false, false, false]);
    for (const key of ['google', 'ai', 'motion']) await send('set', { key, value: true });
    await send('new');
    await send('set', { key: 'theme', value: 'dark' });
    await send('popup', 'google'); await shot('apps-dark'); await send('popup', 'ai'); await shot('apps-dark-ai'); await send('closePopup');
  });
  await step('логотип у окна есть во всех размерах', async () => {
    const got = await app.evaluate(({ nativeImage, app }) => { const i = nativeImage.createFromPath(app.getAppPath() + '/src/icon.ico'); return [i.isEmpty(), i.getSize().width]; });
    assert.equal(got[0], false);
    const ico = fs.readFileSync(path.join(__dirname, '../src/icon.ico'));
    assert.deepEqual([...Array(ico.readUInt16LE(4)).keys()].map((i) => ico[6 + 16 * i] || 256), [16, 20, 24, 32, 40, 48, 64, 128, 256]);
    if (process.platform === 'win32') {
      const hwnd = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getNativeWindowHandle().readBigUInt64LE().toString());
      const file = path.join(shots, 'apps-icon.png');
      require('node:child_process').execFileSync('powershell', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.Drawing; Add-Type -Name W -Namespace U -MemberDefinition '[DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, IntPtr l);'; $h=[U.W]::SendMessage([IntPtr]${hwnd}, 0x7f, [IntPtr]1, [IntPtr]0); [Drawing.Icon]::FromHandle($h).ToBitmap().Save($env:VELM_ICON)`], { env: { ...process.env, VELM_ICON: file } });
      assert.ok(fs.statSync(file).size > 300);
    }
  });
}

async function living() {
  // 60 s of a quiet tone
  const rate = 8000, wav = Buffer.alloc(44 + rate * 120);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + rate * 120, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(rate * 120, 40);
  for (let i = 0; i < rate * 60; i++) wav.writeInt16LE(Math.round(260 * Math.sin(i / rate * 2 * Math.PI * 220)), 44 + i * 2);
  const files = path.join(profile, 'files');
  fs.mkdirSync(files);
  let more = null, foxDb = null;
  const server = http.createServer((q, r) => {
    const n = decodeURIComponent(q.url.slice(1));
    if (n === 'tone.wav') { r.writeHead(200, { 'content-type': 'audio/wav', 'content-length': wav.length }); return r.end(wav); }
    if (n === 'file') { r.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': 2e6, 'content-disposition': 'attachment; filename="holiday photos.zip"' }); r.write(Buffer.alloc(9e5, 65)); more = () => r.end(Buffer.alloc(11e5, 65)); return; }
    r.setHeader('content-type', 'text/html; charset=utf-8');
    r.setHeader('set-cookie', 'mark=1; max-age=9999');
    r.end('<!doctype html><title>Страница ' + n + '</title><meta name="theme-color" content="#7a3fc0"><body style="font:18px/1.7 sans-serif;margin:50px;max-width:760px"><h1>' + n + '</h1><b id="cookie">' + (q.headers.cookie || 'нет') + '</b>' + (n === 'music'
      ? '<audio id="a" src="/tone.wav" loop></audio><canvas id="c" width="320" height="180"></canvas><video id="v" muted width="320" height="180"></video><script>const x = c.getContext("2d"); setInterval(() => { x.fillStyle = "hsl(" + Date.now() / 20 % 360 + " 60% 50%)"; x.fillRect(0, 0, 320, 180); }, 60); v.srcObject = c.captureStream(20);</script>'
      : '<p>Утром над озером стоял туман, а к полудню вышло солнце. Лодка качалась у берега, и солнце блестело на вёслах.</p>'.repeat(12)));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = '127.0.0.1:' + server.address().port;
  const active = async () => { const s = await state(); return s.tabs.find((x) => x.id === s.active); };
  const open = async (n, fresh) => { await send(fresh ? 'goNew' : 'go', base + '/' + n); await until(n, async () => { const x = await active(); return x.title === 'Страница ' + n && !x.loading; }); };
  const drop = async (kind) => (await state()).live.find((i) => i.kind === kind);
  const act = (kind, name) => inPart('island', `document.querySelector('.drip[data-kind=${kind}] [data-act=${name}]').click()`);
  const view = () => app.evaluate(({ BrowserWindow }) => { const v = BrowserWindow.getAllWindows()[0].contentView.children.find((c) => c.webContents.getURL().endsWith('#island')); return v && { ...v.getBounds(), shown: v.getVisible(), focused: v.webContents.isFocused() }; });
  const calm = () => inPart('island', 'following === 0');
  try {
    await app.evaluate(({ app, dialog }, files) => { app.setPath('downloads', files); globalThis.asked = []; dialog.showMessageBox = async (w, o) => { globalThis.asked.push(o.message); return { response: 1 }; }; }, files);
    await until('вкладка', async () => (await state())?.tabs.length);
    await send('set', { key: 'theme', value: 'light' });
    await step('поиск по странице: счёт, вперёд, назад, Esc', async () => {
      await open('озеро');
      await key('F', ['control']);
      await until('поле', async () => (await view())?.shown && inPart('island', 'document.activeElement.id === "seek"'));
      assert.equal((await view()).focused, true);
      await app.evaluate(({ webContents }) => { const c = webContents.getFocusedWebContents(); for (const ch of 'солнце') c.sendInputEvent({ type: 'char', keyCode: ch }); });
      await until('счёт', async () => { const f = (await state()).finding; return f?.total === 24 && f.at === 1; });
      await key('Enter');
      await until('следующее', async () => (await state()).finding.at === 2);
      await key('Enter', ['shift']);
      await until('предыдущее', async () => (await state()).finding.at === 1);
      await until('надпись', () => inPart('island', 'document.querySelector("#hits").textContent === "1 из 24"'));
      await shot('live-find');
      await inPart('island', 'const f = document.querySelector("#seek"); f.value = "нетникого"; f.oninput(); 1');
      await until('ноль', async () => inPart('island', 'document.querySelector("#hits").textContent === "0"'));
      await key('Escape');
      await until('закрыт', async () => !(await state()).finding && !(await view()).shown);
      await key('F', ['control']);
      await until('снова', async () => (await state()).finding);
      await send('new');
      await until('ушёл со вкладкой', async () => !(await state()).finding);
      await send('close', (await state()).active);
    });
    await step('музыка: капля, пауза, продолжить, переход', async () => {
      await open('music', true);
      const id = (await state()).active;
      await inPage('/music', 'navigator.mediaSession.metadata = new MediaMetadata({ title: "Утро над озером", artist: "Тихий ансамбль" }); Promise.all([a.play(), v.play()]).then(() => 1)');
      await sleep(1500);
      assert.equal(await drop('media'), undefined); // the tab is on the screen
      await until('видео замечено', async () => (await state()).video);
      await send('pick', 1);
      const item = await until('капля', async () => { const d = await drop('media'); return d?.title === 'Утро над озером' && d; });
      assert.deepEqual([item.id, item.more, item.paused, item.video], [id, 'Тихий ансамбль', false, true]);
      await until('видна', async () => (await view()).shown);
      await until('улеглась', async () => (await calm()) && (await view()).width < 420);
      await shot('live-music');
      await act('media', 'toggle');
      await until('пауза', async () => (await drop('media'))?.paused && (await inPage('/music', 'a.paused')));
      await sleep(5000);
      assert.ok((await drop('media'))?.paused, 'на паузе капля остаётся');
      await act('media', 'toggle');
      await until('играет', async () => !(await drop('media'))?.paused && !(await inPage('/music', 'a.paused')));
      await sleep(2200);
      assert.equal((await drop('media'))?.paused, false);
    });
    await step('видео поверх окон', async () => {
      await act('media', 'pip');
      await until('окошко', () => inPage('/music', '!!document.pictureInPictureElement'));
      await sleep(500);
      const names = await app.evaluate(async ({ desktopCapturer }) => (await desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width: 0, height: 0 } })).map((s) => s.name));
      console.log('   окна:', names.filter((n) => /pict|карт|изобр|velm/i.test(n)).join(' | '));
      await send('sleepOthers');
      assert.equal((await state()).tabs.find((t) => t.title.includes('music')).asleep, false);
      await act('media', 'pip');
      await until('вернулось', () => inPage('/music', '!document.pictureInPictureElement'));
    });
    await step('таймер из строки поиска, деление капли', async () => {
      await key('K', ['control']);
      await until('палитра', async () => (await state()).popup === 'palette');
      const first = async (text) => { await inPart('overlay', 'query.value=' + JSON.stringify(text) + '; query.oninput(); 1'); return inPart('overlay', 'document.querySelector("#results .name").textContent'); };
      assert.equal(await first('таймер 10 минут'), 'Таймер 10:00');
      assert.equal(await first('timer 1:30'), 'Таймер 1:30');
      assert.equal(await first('таймер 2 часа'), 'Таймер 2:00:00');
      assert.equal(await first('таймер на 45 сек'), 'Таймер 0:45');
      assert.equal(await first('таймер для яиц'), 'таймер для яиц');
      await first('таймер 10');
      await inPart('island', 'window.seen = []; (function f() { seen.push([...document.querySelector(".isle").children].map((i) => i.getBoundingClientRect()).filter((r) => r.width).map((r) => [Math.round(r.x), Math.round(r.width), Math.round(r.height)])); if (seen.length < 150) requestAnimationFrame(f); })(); 1');
      await inPart('overlay', 'query.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" })); 1');
      await until('идёт', async () => (await drop('timer'))?.total === 600000);
      await sleep(330); await quick('live-split');
      await until('улеглось', async () => (await inPart('island', 'seen.length')) >= 150);
      const seen = await inPart('island', 'seen');
      const two = seen.filter((s) => s.length === 2);
      assert.ok(two.some(([a, b]) => a[0] + a[1] > b[0] && b[0] + b[1] > a[0]), 'сначала капли слиты');
      const [a, b] = two.at(-1).sort((x, y) => x[0] - y[0]);
      assert.equal(b[0] - a[0] - a[1], 10);
      await until('время', () => inPart('island', '/^9:5\\d$/.test(document.querySelector("[data-kind=timer] .text").textContent)'));
      await act('timer', 'toggle');
      const left = (await until('пауза', async () => { const t = await drop('timer'); return t.paused && t; })).left;
      await sleep(1200);
      assert.equal((await drop('timer')).left, left);
      await act('timer', 'stop');
      await until('слилась', async () => !(await drop('timer')) && (await inPart('island', 'document.querySelectorAll(".drip").length')) === 1);
      await send('timer', 1);
      await until('звонит', async () => (await drop('timer'))?.ringing);
      await until('надпись', () => inPart('island', 'document.querySelector("[data-kind=timer] .text").textContent === "Время вышло"'));
      await shot('live-ring');
      await act('timer', 'stop');
    });
    await step('загрузка наполняет каплю, готовый файл можно взять', async () => {
      await send('go', base + '/file');
      await until('ход', async () => { const d = await drop('download'); return d?.state === 'going' && d.progress > 0.4; });
      await sleep(900);
      await shot('live-water');
      await until('ответ', () => more);
      more();
      const done = await until('готово', async () => { const d = await drop('download'); return d?.state === 'done' && d; });
      assert.equal(done.title, 'holiday photos.zip');
      await until('можно тащить', () => inPart('island', 'document.querySelector("[data-kind=download]").draggable'));
      await shot('live-done');
      await app.evaluate(({ BrowserWindow }) => { const c = BrowserWindow.getAllWindows()[0].contentView.children.find((c) => c.webContents.getURL().endsWith('#island')).webContents; c.startDrag = (item) => { globalThis.dragged = [item.file, item.icon.isEmpty()]; }; });
      await inPart('island', 'document.querySelector("[data-kind=download]").dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true })); 1');
      await until('взят', async () => (await app.evaluate(() => globalThis.dragged))?.[0] === path.join(files, 'holiday photos.zip'));
      assert.equal((await app.evaluate(() => globalThis.dragged))[1], false);
      await act('download', 'hide');
      await until('скрыта', async () => !(await drop('download')));
    });
    await step('микрофон: виден сайт, доступ закрывается', async () => {
      await inPage('/' + encodeURI('озеро'), 'navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => { window.voice = s; return 1; })');
      const item = await until('капля', () => drop('capture'));
      assert.deepEqual([item.audio, item.video, item.title], [true, false, base]);
      await until('две капли', async () => (await state()).live.length === 2);
      for (const layout of ['none', 'side']) {
        await send('set', { key: 'layout', value: layout });
        await sleep(1100);
        await shot('live-mic-' + layout);
      }
      await act('capture', 'stop');
      await until('закрыт', async () => !(await drop('capture')) && (await inPage('/' + encodeURI('озеро'), 'typeof voice')) === 'undefined');
      const before = (await app.evaluate(() => globalThis.asked)).length;
      await until('страница', async () => !(await active()).loading);
      await inPage('/' + encodeURI('озеро'), 'navigator.mediaDevices.getUserMedia({ audio: true, video: true }).then(() => 1)');
      assert.equal((await app.evaluate(() => globalThis.asked)).length, before + 1, 'спрашивает снова');
      assert.equal((await until('камера', () => drop('capture'))).video, true);
      await open('берег');
      await until('ушла со страницей', async () => !(await drop('capture')));
    });
    await step('при прокрутке капли сжимаются, выключатель убирает музыку', async () => {
      await until('музыка', () => drop('media'));
      await inPage('/' + encodeURI('берег'), 'document.body.style.height = "4000px"; scrollBy(0, 500)');
      await until('маленькая', () => inPart('island', 'document.querySelector(".drip").offsetHeight === 28'));
      await until('границы', async () => (await view()).width < 100);
      await shot('live-small');
      await send('set', { key: 'live', value: false });
      await until('убрана', async () => !(await drop('media')) && !(await view()).shown);
      await send('set', { key: 'live', value: true });
      await until('вернулась', () => drop('media'));
      await inPage('/music', 'a.pause()');
      await until('смолкла', async () => !(await drop('media')), 12000);
    });
    await step('закладки из Chrome и Firefox', async () => {
      const fake = path.join(profile, 'fake'), local = path.join(fake, 'local'), roaming = path.join(fake, 'roaming');
      const chrome = path.join(local, 'Google/Chrome/User Data/Default'), fox = path.join(roaming, 'Mozilla/Firefox/Profiles/ab12.default-release');
      fs.mkdirSync(chrome, { recursive: true }); fs.mkdirSync(fox, { recursive: true });
      const url = (name, url) => ({ type: 'url', name, url });
      fs.writeFileSync(path.join(chrome, 'Bookmarks'), JSON.stringify({ roots: { bookmark_bar: { type: 'folder', children: [url('Кот', 'https://cat.example/'), { type: 'folder', name: 'Рецепты', children: [url('Тыква', 'https://food.example/pumpkin'), url('скрипт', 'javascript:alert(1)')] }] }, other: { children: [url('Кот ещё раз', 'https://cat.example/')] }, synced: { children: [] } } }));
      const { DatabaseSync } = require('node:sqlite');
      const db = foxDb = new DatabaseSync(path.join(fox, 'places.sqlite'));
      db.exec(`PRAGMA journal_mode=WAL; CREATE TABLE moz_places(id INTEGER PRIMARY KEY, url TEXT); CREATE TABLE moz_bookmarks(id INTEGER PRIMARY KEY, type INTEGER, fk INTEGER, parent INTEGER, position INTEGER, title TEXT, guid TEXT);
        INSERT INTO moz_places VALUES (1,'https://fox.example/'),(2,'https://food.example/pumpkin'),(3,'place:sort=8');
        INSERT INTO moz_bookmarks VALUES (1,2,NULL,0,0,'','root________'),(2,2,NULL,1,0,'menu','menu________'),(3,2,NULL,1,1,'toolbar','toolbar_____'),(4,2,NULL,1,2,'tags','tags________'),(5,2,NULL,4,0,'метка','abcdefabcdef'),
          (6,1,1,3,0,'Лиса','aaaaaaaaaaaa'),(7,1,2,2,0,'Тыква','bbbbbbbbbbbb'),(8,1,1,5,0,NULL,'cccccccccccc'),(9,1,3,2,1,'Последние','dddddddddddd')`); // stays open, as in a running Firefox
      await app.evaluate((e, [l, r]) => { process.env.LOCALAPPDATA = l; process.env.APPDATA = r; }, [local, roaming]);
      await send('popup', 'library:bookmarks');
      await until('кнопка', () => inPart('overlay', '!!document.querySelector("#bring-marks").offsetWidth'));
      await inPart('overlay', 'document.querySelector("#bring-marks").click()');
      const list = () => inPart('overlay', '[...document.querySelectorAll("#list .row")].map((r) => r.innerText.replace(/\\s+/g, " ").trim())');
      assert.deepEqual(await until('браузеры', async () => { const l = await list(); return l.length === 2 && l; }), ['Google Chrome Закладок: 2', 'Firefox Закладок: 2']);
      await shot('live-import');
      for (const at of [0, 1]) await inPart('overlay', `document.querySelectorAll("#list .go")[${at}].click()`);
      await until('добавлены', async () => (await list()).join('|') === 'Google Chrome Добавлено: 2|Firefox Добавлено: 1');
      await inPart('overlay', 'document.querySelector("[data-section=bookmarks]").click()');
      await until('в списке', async () => { const l = await list(); return l.length === 3 && l[1].includes('Рецепты'); });
      await send('closePopup');
    });
    await step('приватное окно ничего не помнит и не пишет', async () => {
      const usual = app, before = await usual.evaluate(() => 1) && fs.readFileSync(path.join(profile, 'velm.json'), 'utf8');
      await sleep(5200); // the usual Velm saves
      const kept = () => ['history.json', 'bookmarks.json'].map((f) => fs.readFileSync(path.join(profile, f), 'utf8')).join();
      const was = kept();
      const hidden = await _electron.launch({ args: [path.join(__dirname, '..'), '--velm-private=' + profile], timeout: 30000, colorScheme: null });
      let dir;
      try {
        app = hidden;
        dir = await hidden.evaluate(({ app }) => app.getPath('userData'));
        assert.match(path.basename(dir), /^velm-private-\d+$/);
        const s = await until('вкладка', async () => { const x = await state(); return x?.tabs.length && x; });
        assert.deepEqual([s.private, s.tabs.length, s.hints, s.dark, s.lang], [true, 1, false, false, 'ru']);
        await until('пояснение', () => inPart('main', '!!document.querySelector(".pane .only-private").offsetWidth && !!document.querySelector(".veil").offsetWidth'));
        await shot('live-private');
        await open('tajna');
        assert.equal(await inPage('/tajna', 'cookie.textContent'), 'нет'); // the usual window has one
        assert.equal(await hidden.evaluate(({ session }) => session.fromPartition('private').isPersistent()), false);
        await key('D', ['control']);
        await send('set', { key: 'engine', value: 'google' });
        await sleep(300);
        await send('popup', 'library:history');
        await until('история в памяти', () => inPart('overlay', 'document.querySelector("#list").innerText.includes("tajna")'));
        await send('closePopup');
      } finally { await hidden.close(); app = usual; }
      assert.equal(kept(), was);
      const wrote = fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).filter((e) => { try { return fs.readFileSync(path.join(e.parentPath, e.name)).includes('tajna'); } catch { return false; } }).map((e) => e.name);
      assert.deepEqual(wrote, []);
      const folders = () => fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith('velm-private-'));
      const old = folders();
      await send('private');
      const made = await until('своё окно', () => folders().find((n) => !old.includes(n)));
      await sleep(2500);
      process.kill(Number(made.split('-').at(-1)));
      await until('папка убрана', () => !folders().includes(made) && !fs.existsSync(dir), 12000);
    });
  } catch (error) { console.log(String(error.stack).slice(0, 1500)); throw error; } finally { foxDb?.close(); server.close(); server.closeAllConnections?.(); }
}

async function quick(name) {
  const data = await app.evaluate(async ({ desktopCapturer, BrowserWindow }) => { const win = BrowserWindow.getAllWindows()[0], [width, height] = win.getSize(); return (await desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width, height } })).find((s) => s.id === win.getMediaSourceId())?.thumbnail.toPNG().toString('base64'); });
  if (data) fs.writeFileSync(path.join(shots, name + '.png'), Buffer.from(data, 'base64'));
}

async function languages() {
  const { words, LANGUAGES, best } = require('../src/lang');
  const src = path.join(__dirname, '../src'), codes = Object.keys(LANGUAGES);
  await step('каждая фраза переведена на все языки', () => {
    for (const row of words.values()) {
      assert.equal(row.length, codes.length, row[0]);
      assert.ok(row.every((x) => x && x === x.trim()), row[0]);
      const holes = (x) => (x.match(/\{\w+\}/g) || []).sort().join();
      row.forEach((x) => assert.equal(holes(x), holes(row[0]), x));
    }
    const used = new Set();
    for (const file of ['main.js', 'library.js', 'privacy.js', 'ui/ui.js']) for (const line of fs.readFileSync(path.join(src, file), 'utf8').split('\n')) {
      if (/^\s*\/\/|console\.error|а-яё/.test(line)) continue;
      for (const [, text] of line.replace(/\s\/\/ .*$/, '').matchAll(/['"`]([^'"`]*[А-Яа-яЁё][^'"`]*)['"`]/g)) used.add(text);
    }
    const page = fs.readFileSync(path.join(src, 'ui/index.html'), 'utf8');
    for (const [, a, b] of page.matchAll(/(?:title|aria-label|placeholder)="([^"]*[А-Яа-яЁё][^"]*)"|>([^<>]*[А-Яа-яЁё][^<>]*)</g)) used.add((a || b).trim());
    for (const [, name] of fs.readFileSync(path.join(src, 'ui/apps.js'), 'utf8').matchAll(/"name":"([^"]*[А-Яа-яЁё][^"]*)"/g)) used.add(name);
    assert.deepEqual([...used].filter((x) => !words.has(x)), []);
  });
  await step('первый запуск: язык системы', async () => {
    await until('вкладка', async () => (await state())?.tabs.length);
    const system = await app.evaluate(({ app }) => app.getPreferredSystemLanguages());
    assert.equal((await state()).language, 'auto');
    assert.equal((await state()).lang, best(system));
    assert.equal(best(['ja-JP', 'pt-BR']), 'en');
    assert.equal(best(['uk-UA', 'ru']), 'uk');
  });
  // Texts cut off or sticking out, and Russian left in other languages.
  const flaws = (part) => inPart(part, `(() => {
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!el.offsetWidth || el.closest('svg,option,select')) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
      if (!own) continue;
      const card = el.closest('.card'), r = el.getBoundingClientRect(), c = card?.getBoundingClientRect();
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') out.push('обрезано: ' + el.textContent);
      if (c && (r.right > c.right + 1 || r.left < c.left - 1)) out.push('вылезло: ' + el.textContent);
      if (!['ru', 'uk'].includes(state.lang) && /[А-Яа-яЁё]/.test(el.textContent)) out.push('не переведено: ' + el.textContent);
    }
    return out;
  })()`);
  await send('set', { key: 'theme', value: 'light' });
  for (const code of codes) await step('интерфейс: ' + LANGUAGES[code], async () => {
    await send('set', { key: 'language', value: code });
    await until(code, async () => (await inPart('main', 'document.documentElement.lang || "ru"')) === code);
    const bad = await flaws('main');
    for (const popup of ['menu', 'google', 'ai', 'guard', 'library:bookmarks', 'library:history', 'library:downloads', 'library:settings', 'library:privacy', 'library:licences', 'library:keys']) {
      await send('popup', popup); await sleep(350);
      bad.push(...(await flaws('overlay')).map((x) => popup + ' ' + x));
      if (popup === 'library:settings' || (popup === 'google' && code === 'de') || (popup === 'library:privacy' && code === 'en') || (popup === 'library:licences' && code === 'uk') || (popup === 'menu' && code === 'fr')) await shot('lang-' + code + '-' + popup.split(':').at(-1));
      await send('closePopup'); await sleep(60);
    }
    assert.deepEqual(bad, []);
  });
  await step('язык выбирается списком и запоминается, сайты его узнают', async () => {
    await send('popup', 'library:settings'); await sleep(400);
    await inPart('overlay', 'language.value = "de"; language.dispatchEvent(new Event("change")); 1'.replaceAll('language.', 'document.querySelector("#language").'));
    await until('немецкий', async () => (await state()).lang === 'de' && (await inPart('overlay', 'document.querySelector("[data-section=settings]").textContent')) === 'Einstellungen');
    // The highlight stays under its word when the words change their length.
    for (const code of ['uk', 'fr', 'ru', 'de']) {
      await send('set', { key: 'language', value: code });
      await until('капля на месте: ' + code, async () => (await state()).lang === code && (await inPart('overlay', 'document.documentElement.lang === "' + code + '" && [[".library nav", ".on"], ...[...document.querySelectorAll(".seg")].filter((s) => s.offsetWidth).map((s) => [s, "[aria-checked=true]"])].every(([b, t]) => { b = b.offsetWidth ? b : document.querySelector(b); const d = b.querySelector(".drop"), e = b.querySelector(t); return Math.abs(d.offsetWidth - e.offsetWidth) < 2 && Math.abs(parseFloat(d.style.translate) - e.offsetLeft) < 2 && !d.getAnimations().length; })')), 2500);
    }
    await shot('lang-switched');
    await send('closePopup');
    assert.equal(JSON.parse(fs.readFileSync(path.join(profile, 'velm.json'), 'utf8')).language, 'de');
    const server = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.setHeader('set-cookie', 'seen=1; max-age=9999'); r.end('<title>' + q.headers['accept-language'] + '|' + (q.headers.cookie || '-') + '</title>'); });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    try {
      const url = 'http://127.0.0.1:' + server.address().port + '/';
      const title = async () => (await state()).tabs.at(-1).title;
      await send('goNew', url);
      await until('язык сайта', async () => /^de/.test(await title()));
      await send('goNew', url);
      await until('cookie есть', async () => /seen=1$/.test(await title()));
      await app.evaluate(({ dialog }) => { globalThis.asked = []; dialog.showMessageBox = async (w, o) => { globalThis.asked.push(o); return { response: globalThis.asked.length > 1 ? 1 : 0 }; }; });
      await send('clearSites'); await sleep(400);
      assert.match(await title(), /seen=1$/);
      await send('clearSites');
      await until('cookie удалены', async () => /\|-$/.test(await title()));
      const [q] = await app.evaluate(() => globalThis.asked);
      assert.deepEqual([q.message, q.buttons], ['Cookies und Daten aller Seiten löschen?', ['Abbrechen', 'Löschen']]);
      const opened = await app.evaluate(async ({ shell }) => { globalThis.paths = []; shell.openPath = async (p) => { globalThis.paths.push(p); return ''; }; });
      for (const name of ['velm', 'electron', 'chromium', '../x']) await send('licence', name);
      const paths = await app.evaluate(() => globalThis.paths);
      assert.equal(paths.length, 3);
      paths.forEach((p) => assert.ok(fs.statSync(p).size > 5000, p));
    } finally { server.close(); }
  });
}

async function motion() {
  await until('вкладка', async () => (await state())?.tabs.length);
  await app.evaluate(({ session }) => session.fromPartition('persist:web').protocol.handle('https', (q) => new Response('<title>' + new URL(q.url).host + '</title><body style="height:5000px;background:#fff"><h1>page', { headers: { 'content-type': 'text/html' } })));
  await send('set', { key: 'theme', value: 'light' });
  await send('set', { key: 'hints', value: false });
  // Holds every animation of a part at one moment, so that a single frame can be looked at.
  const freeze = (part, ms) => inPart(part, `window.held = ${ms}; window.holding || (window.holding = true, (function hold() { if (held !== null) document.getAnimations().forEach((a) => { a.pause(); a.currentTime = held; }); requestAnimationFrame(hold); })()); 1`);
  const thaw = (part) => inPart(part, 'window.held = null; document.getAnimations().forEach((a) => a.finish && a.effect.getComputedTiming().iterations !== Infinity ? a.finish() : a.play()); 1');
  // The drop lies exactly under the chosen item.
  const under = (part, box, item) => until('капля под ' + item, () => inPart(part, `(() => { const b = [...document.querySelectorAll('${box}')].find((x) => x.offsetWidth), d = b.querySelector('.drop').getBoundingClientRect(), i = b.querySelector('${item}').getBoundingClientRect(); return ['x', 'y', 'width', 'height'].every((k) => Math.abs(d[k] - i[k]) < 1); })()`), 3000);
  const watch = (part) => inPart(part, 'window.gaps = []; window.watching = true; (function f(p) { requestAnimationFrame((n) => { if (p) gaps.push(n - p); if (watching) f(n); }); })(); 1');
  const report = async (part, name) => {
    const g = await inPart(part, 'window.watching = false; gaps');
    console.log('кадры', name + ':', g.length, 'худший', Math.round(Math.max(...g)) + ' мс,', 'дольше 34 мс:', g.filter((x) => x > 34).length);
  };

  await step('капля под вкладкой: выбор, закрытие, размер окна', async () => {
    for (const host of ['a.example', 'b.example', 'c.example']) await send('goNew', 'https://' + host + '/');
    await until('вкладки', async () => (await state()).tabs.filter((t) => t.title?.endsWith('.example')).length === 3);
    await under('main', '.tabs-side', '.tab.on');
    await watch('main');
    for (let i = 0; i < 8; i++) { await send('pick', (await state()).tabs[i % 4].id); await sleep(260); }
    await report('main', 'переключение вкладок');
    await under('main', '.tabs-side', '.tab.on');
    await freeze('main', 110);
    await send('pick', (await state()).tabs[3].id);
    await shot('motion-tab');
    await thaw('main');
    await send('close', (await state()).tabs[0].id);
    await under('main', '.tabs-side', '.tab.on');
    await send('set', { key: 'layout', value: 'top' });
    await under('main', '.tabs-top', '.tab.on');
    const size = await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0], s = w.getSize(); w.setSize(760, s[1]); return s; });
    await sleep(300);
    await under('main', '.tabs-top', '.tab.on');
    await app.evaluate(({ BrowserWindow }, s) => BrowserWindow.getAllWindows()[0].setSize(...s), size);
    await sleep(300);
    await under('main', '.tabs-top', '.tab.on');
    await send('set', { key: 'layout', value: 'side' });
  });
  await step('окна выливаются и втягиваются', async () => {
    await send('popup', 'menu'); await sleep(600);
    await under('overlay', '.menu .seg', '[aria-checked=true]');
    // A hidden overlay draws nothing, so each opening is measured on its own.
    for (const kind of ['library:settings', 'menu', 'library:history', 'guard']) {
      await send('closePopup'); await sleep(250);
      await send('popup', kind); await sleep(30);
      await watch('overlay'); await sleep(500);
      await report('overlay', 'открытие ' + kind);
    }
    await send('popup', 'library:history'); await sleep(500);
    await under('overlay', '.library nav', '.on');
    await send('closePopup');
    await until('слой убран', () => app.evaluate(({ BrowserWindow }) => !BrowserWindow.getAllWindows()[0].contentView.children.find((v) => v.webContents.getURL().endsWith('#overlay')).getVisible()), 2000);
    assert.equal(await inPart('overlay', '[...document.querySelectorAll(".card")].filter((c) => !c.hidden).length'), 0);
    // Closing and opening again at once must not lose the popup.
    await send('popup', 'menu'); await send('closePopup'); await send('popup', 'menu'); await sleep(500);
    assert.equal(await inPart('overlay', '!document.querySelector(".menu").hidden && !document.querySelector(".leaving")'), true);
    assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].contentView.children.find((v) => v.webContents.getURL().endsWith('#overlay')).getVisible()), true);
    await send('closePopup'); await sleep(300);
    for (const ms of [50, 130]) {
      await freeze('overlay', ms);
      await send('popup', 'menu'); await shot('motion-menu-' + ms);
      await thaw('overlay'); await send('closePopup'); await sleep(300);
    }
  });
  await step('поиск растёт, выделение перетекает', async () => {
    await send('new'); await sleep(900);
    await key('K', ['control']);
    await until('поиск', () => inPart('overlay', 'document.activeElement.id === "query"'));
    await watch('overlay');
    await typeQuery('за');
    for (let i = 0; i < 6; i++) { await key('Down'); await sleep(160); }
    await report('overlay', 'ввод и стрелки');
    await under('overlay', '#results', '.chosen');
    await freeze('overlay', 110);
    await key('Down'); await shot('motion-search');
    await thaw('overlay'); await send('closePopup'); await sleep(300);
  });
  await step('островок пружинит', async () => {
    await send('pick', (await state()).tabs[0].id);
    await send('set', { key: 'layout', value: 'none' });
    await until('островок', () => inPart('island', '!!document.querySelector(".island").offsetWidth && !!state'));
    await sleep(900);
    await watch('island');
    const roll = (y) => inPage('a.example', 'scrollTo(0, ' + y + '); 1');
    const small = (yes) => until(yes ? 'сжался' : 'раскрылся', () => inPart('island', 'document.querySelector(".island").classList.contains("compact") === ' + yes), 3000);
    for (const y of [900, 300, 1500, 700]) { await roll(y); await small(y > 800); await sleep(600); }
    await report('island', 'островок');
    // The whole way, frame by frame: the name is never cut and the capsule never leaves its view.
    await inPart('island', `window.way = []; window.walking = true; (function f() { const s = document.querySelector('#address span'), r = document.querySelector('.island').getBoundingClientRect(); way.push([Math.round(r.width), s.scrollWidth - s.clientWidth, r.x >= 0 && r.right <= innerWidth && r.y >= 0]); if (walking) requestAnimationFrame(f); })(); 1`);
    for (const y of [2500, 1200, 2500]) { await roll(y); await small(y > 2000); await sleep(800); }
    const way = await inPart('island', 'window.walking = false; way');
    console.log('ширина островка:', way.map((w) => w[0]).filter((w, i, all) => w !== all[i - 1]).join(' '));
    assert.deepEqual(way.filter((w) => w[1] > 1 || !w[2]), []);
    await shot('motion-island-small');
  });
  await step('без анимаций, если они выключены в Windows', async () => {
    await app.evaluate(({ webContents }) => Promise.all(webContents.getAllWebContents().filter((w) => /index\.html#/.test(w.getURL())).map((w) => { w.debugger.attach(); return w.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); })));
    await send('set', { key: 'layout', value: 'side' });
    await send('popup', 'menu'); await sleep(60);
    assert.equal(await inPart('overlay', 'document.getAnimations().length'), 0);
    await under('overlay', '.menu .seg', '[aria-checked=true]');
    await send('closePopup');
  });
}

async function sites() {
  await until('фильтры', async () => (await state())?.shieldReady && (await state()).tabs.length);
  await shot('start');
  for (const engine of ['duckduckgo', 'google']) {
    await send('set', { key: 'engine', value: engine });
    await key('K', ['control']);
    await until('поиск', () => inPart('overlay', 'document.activeElement.id === "query"'));
    await typeQuery('погода в пар');
    await until('подсказки ' + engine, async () => (await rowsNow()).length > 3, 6000).catch(() => {});
    console.log('подсказки', engine + ':', (await rowsNow()).join(' | '));
    await send('closePopup');
  }
  await send('set', { key: 'engine', value: 'duckduckgo' });
  const list = ['ru.wikipedia.org', 'github.com', 'www.theguardian.com', 'www.youtube.com'];
  await send('go', list[0]);
  for (const site of list.slice(1)) await send('goNew', site);
  const slow = [];
  for (let i = 1; i <= list.length; i++) await settled(i).catch(() => slow.push(list[i - 1]));
  if (slow.length) console.log('долго грузятся:', slow.join(', '));
  for (let i = 1; i <= list.length; i++) { await send('pick', i); await shot('site-' + i); }
  const s = await state();
  s.tabs.forEach((t) => console.log(t.host, '|', t.title, '|', t.color, '|', 'скрыто', t.blocked, t.error || ''));
  await send('pick', 1);
  await send('go', 'погода в париже');
  await sleep(500);
  await settled(1);
  console.log('поиск:', (await state()).tabs[0].title);
  await send('split');
  await shot('split');
  await send('address');
  await shot('palette');
  await send('closePopup');
  await send('popup', 'guard');
  await shot('guard');
}

(async () => {
  app = await launch();
  assert.equal(await app.evaluate(({ app }) => app.getPath('userData')), profile);
  app.process().stderr.on('data', (d) => { if (/Error|не удалось/i.test(d)) process.stderr.write(d); });
  let failed;
  try { await (web ? sites() : process.argv.includes('library') ? library() : process.argv.includes('care') ? care() : process.argv.includes('search') ? search() : process.argv.includes('motion') ? motion() : process.argv.includes('apps') ? apps() : speak ? languages() : lively ? living() : local()); } catch (error) { failed = error; await shot('failed').catch(() => {}); }
  await app.close().catch(() => {});
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  if (failed) { console.error(failed); process.exit(1); }
  console.log(`Готово, проверок: ${steps.length}`);
})();
