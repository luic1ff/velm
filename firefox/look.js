// Checks the shell of Velm: tabs, search, menu, island, questions of sites, languages. Leaves pictures in firefox/shots.
//   node firefox/look.js C:\mozilla-source\velm [name ...]   names: only the steps which contain one of them
const { spawn, execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { Remote, sleep } = require('./remote.js');

// A small site of our own: a long page, a file, sound.
function wav() {
  const n = 8000 * 30, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 3) * 300), 44 + i * 2);
  return b;
}
const site = http.createServer((ask, reply) => {
  ask.url = ask.url.replace(/^http:\/\/[^/]+/, ''); // asked as a proxy
  const page = (title, body) => { reply.setHeader('content-type', 'text/html; charset=utf-8'); reply.end(`<!doctype html><title>${title}</title><style>body{font:18px sans-serif;margin:40px}</style>${body}`); };
  if (ask.url === '/file.bin') { reply.setHeader('content-disposition', `attachment; filename*=UTF-8''%D0%BF%D1%80%D0%BE%D0%B1%D0%B0.bin`); reply.setHeader('content-type', 'application/octet-stream'); reply.end(Buffer.alloc(200000)); }
  else if (ask.url === '/sound.wav') { reply.setHeader('content-type', 'audio/wav'); reply.end(wav()); }
  else if (ask.url === '/music') page('Песня', '<audio id=a src=/sound.wav loop></audio>');
  else if (ask.url === '/songs') page('Песня 1', '<audio id=a src=/sound.wav loop></audio><canvas id=c width=320 height=180></canvas><video id=v muted></video><script>const g=c.getContext("2d");setInterval(()=>{g.fillStyle="hsl("+Date.now()/20%360+" 60% 50%)";g.fillRect(0,0,320,180)},50);v.srcObject=c.captureStream(20);let n=1;const go=(d)=>{n+=d;document.title="Песня "+n};navigator.mediaSession.setActionHandler("nexttrack",()=>go(1));navigator.mediaSession.setActionHandler("previoustrack",()=>go(-1))</script>');
  else if (ask.url.startsWith('/article')) page('Статья ' + ask.url.slice(8), '<article><h1>Как просыпается город</h1>' + ('<p>' + 'Утром Город просыпается медленно. Сначала открываются пекарни, потом кофейни, и только после них первые магазины города. '.repeat(4) + '</p>').repeat(20) + '</article>');
  else if (ask.url === '/long') page('Длинная', '<h1>Длинная страница</h1>' + '<p>слово и ещё слово</p>'.repeat(200));
  // Bars at the bottom: a player which is held there, a chat which does not scroll itself, a long page with links at its end, a held picture behind everything.
  else if (ask.url === '/player') page('Плеер', '<h1>Музыка</h1>' + '<p>слово и ещё слово</p>'.repeat(200) + '<div style="position:fixed;left:0;right:0;bottom:0;height:70px;background:#222;color:#fff"><button>Играть</button> Моя песня</div>');
  else if (ask.url === '/chat') page('Чат', '<style>body{margin:0;height:100vh;display:flex;flex-direction:column}main{flex:1;overflow:auto}</style><main>' + '<p>привет</p>'.repeat(100) + '</main><footer style="flex:none;height:56px;background:#ddd"><textarea style="width:90%;height:30px"></textarea></footer>');
  else if (ask.url === '/plain') page('Обычная', '<div style="position:fixed;inset:0;z-index:-1;background:#eef"></div>' + '<p><a href=/one>слово и ещё слово</a></p>'.repeat(200));
  else if (ask.url === '/english') page('Bread', '<p>' + 'Bread is a baked food made from water, flour and often yeast. People all over the world have eaten it for thousands of years. '.repeat(6) + '</p>');
  else if (ask.url.startsWith('/slow')) setTimeout(() => page('Медленная', '<h1>Наконец-то</h1>'), 900);
  else if (ask.url === '/restless') page('n 0', '<link rel=icon href=data:,><canvas width=32 height=32></canvas><script>let n=0;const c=document.querySelector("canvas"),g=c.getContext("2d"),l=document.querySelector("link");setInterval(()=>{document.title="n "+ ++n;g.fillStyle="hsl("+n*7+" 80% 50%)";g.fillRect(0,0,32,32);g.fillText(n,2,20);l.remove();l.href=c.toDataURL();document.head.append(l)},60)</script>');
  else if (ask.url === '/pop') page('Окно', '<h1>Окно</h1><script>setTimeout(()=>open("/one","x","width=300,height=200"),300)</script>');
  else if (ask.url === '/menu') page('Меню', '<h1>Текст</h1><p><a id=l href=/one>ссылка</a></p>');
  else page('Страница ' + ask.url.slice(1), '<h1>Привет</h1><script>window.keys=[];addEventListener("keydown",(e)=>keys.push(e.code))</script>');
});

(async () => {
  await new Promise((done) => site.listen(0, '127.0.0.1', done));
  const home = `http://127.0.0.1:${site.address().port}`, only = process.argv.slice(3).flatMap((n) => n.split('|')).filter(Boolean); let ran = 0;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'velm-look-')), port = 3000 + Math.floor(Math.random() * 90), shots = path.join(__dirname, 'shots'), loads = path.join(profile, 'loads');
  fs.mkdirSync(shots, { recursive: true });
  fs.mkdirSync(loads);
  const prefs = { 'marionette.port': port, 'velm.welcomed': true, 'remote.prefs.recommended': false, 'widget.windows.window_occlusion_tracking.enabled': false, 'browser.download.folderList': 2, 'browser.download.dir': loads, 'velm.language': 'ru', 'media.autoplay.default': 0, 'media.volume_scale': '0.01', 'media.navigator.streams.fake': true, 'media.navigator.permission.fake': true, 'full-screen-api.warning.timeout': 500, 'media.navigator.permission.disabled': false, 'ui.systemUsesDarkTheme': 0 };
  fs.writeFileSync(path.join(profile, 'user.js'), Object.entries(prefs).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});\n`).join(''));
  const child = spawn(['velm.exe', 'firefox.exe'].map((n) => path.join(process.argv[2], 'obj-velm/dist/bin', n)).find((f) => fs.existsSync(f)), ['-no-remote', '-profile', profile, '-marionette'], { stdio: 'ignore', env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' } });
  let failed = 0, calm = null; // what is left open after a failure would spoil the steps behind it
  const step = async (name, run) => {
    if (only.length && !only.some((n) => name.includes(n))) return;
    ran++;
    try { const note = await run(); console.log('ok  ' + name + (note ? ': ' + note : '')); } catch (error) { failed++; console.log('НЕТ ' + name + ': ' + error.message.split('\n').slice(0, 6).join(' ')); await calm?.().catch(() => {}); }
  };
  try {
    const velm = await Remote.open(port);
    await velm.send('WebDriver:NewSession', { capabilities: { alwaysMatch: { pageLoadStrategy: 'eager' } } });
    await velm.send('WebDriver:SetTimeouts', { pageLoad: 30000, script: 20000 });
    const pid = await velm.chrome('return Services.appinfo.processID');
    const shot = (name) => execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'shoot.ps1'), '-Id', pid, '-Out', path.join(shots, name + '.png')]);
    const IN = `const part = (p) => velm.parts[p].win.document, $ = (p, s) => part(p).querySelector(s), $$ = (p, s) => [...part(p).querySelectorAll(s)], wait = (ms) => new Promise((d) => setTimeout(d, ms));
      const until = async (test, what = String(test)) => { for (let i = 0; i < 80; i++) { try { if (await test()) return true; } catch {} await wait(100); } throw new Error('не дождались: ' + what); };
      const key = (p, code, mods = {}, k = '') => { const w = p ? velm.parts[p].win : window; w.dispatchEvent(new w.KeyboardEvent('keydown', { code, key: k, bubbles: true, cancelable: true, ...mods })); };
      const url = () => gBrowser.currentURI.spec, cmd = (n, v) => velm.commands[n](v);`;
    const run = (code, args) => velm.chrome(`return (async (...args) => { ${IN} ${code} })(...arguments)`, args);
    calm = () => run(`cmd('closePopup'); await wait(400); return 1`);
    const open = (address) => run(`cmd('visit', { url: args[0], fresh: args[1] }); await until(() => url() === args[0] && !gBrowser.selectedTab.hasAttribute('busy'), 'открыть ' + args[0]);`, [address, false]);
    // Scripts of pages go to the tab in front.
    const page = async (code) => { for (const handle of await velm.send('WebDriver:GetWindowHandles')) { await velm.send('WebDriver:SwitchToWindow', { handle, focus: false }); if (await velm.run('return document.visibilityState === "visible" && location.protocol.startsWith("http")')) return velm.run(code); } throw new Error('нет страницы'); };
    await run(`await until(() => ['main', 'overlay', 'island', 'corner'].every((p) => velm.parts[p]?.ready && $(p, 'button')), 'части окна'); await wait(1200);`);
    // COVER=file: which commands of the browser were really called by the steps (firefox/tests/all.test.js reads it).
    if (process.env.COVER) await run(`const all = velm.commands; window.velmCalled = new Set(); for (const k of Object.keys(all)) { const was = all[k]; all[k] = (...a) => { window.velmCalled.add(k); return was(...a); }; }`);

    await step('окно своё, панелей Firefox не видно', async () => {
      const r = await run(`const seen = ['nav-bar', 'TabsToolbar', 'urlbar', 'sidebar-container', 'PanelUI-menu-button'].filter((id) => document.getElementById(id)?.checkVisibility({ visibilityProperty: true }));
        return { seen, title: $('main', '.pane h1')?.textContent, field: $('main', '.search')?.textContent, tabs: $$('main', '.tabs-side .tab').length, page: document.getElementById('browser').getBoundingClientRect().toJSON(), pane: $('main', '.pane').getBoundingClientRect().toJSON() }`);
      shot('shell-start-light');
      assert.deepEqual(r.seen, []); assert.equal(r.title, 'Velm'); assert.equal(r.field, 'Поиск или адрес'); assert.equal(r.tabs, 1);
      for (const k of ['x', 'y', 'width', 'height']) assert.ok(Math.abs(r.page[k] - r.pane[k]) < 1, k + ': ' + r.page[k] + ' и ' + r.pane[k]);
    });
    await step('окно тянется за шапку', async () => {
      const [x, y, bx] = await run(`const r = $('main', '.middle').getBoundingClientRect(), b = $('main', '[data-value=menu]').getBoundingClientRect(), s = devicePixelRatio; return [(r.right - 12) * s, 20 * s, (b.x + b.width / 2) * s].map(Math.round)`);
      const out = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'hit.ps1'), '-Id', pid, '-Points', `${x},${y};${bx},${y}`]).toString().trim();
      assert.equal(out, '2 1', 'ответ окна: ' + out); // 2: caption, 1: ordinary place
      assert.deepEqual(await run(`return Services.profiler.sharedLibraries.map((l) => l.name).filter((n) => /^Microsoft\\.UI\\.Windowing/i.test(n))`), [], 'библиотека Microsoft тормозит сдвиг окна');
      const style = await run(`const { ctypes: c } = ChromeUtils.importESModule('resource://gre/modules/ctypes.sys.mjs'), lib = c.open('user32.dll'), get = lib.declare('GetWindowLongPtrW', c.winapi_abi, c.intptr_t, c.uintptr_t, c.int); const h = c.uintptr_t(window.docShell.treeOwner.QueryInterface(Ci.nsIInterfaceRequestor).getInterface(Ci.nsIBaseWindow).nativeHandle), read = () => (Number(get(h, -16)) & 0x80000) !== 0; const out = [read()]; cmd('maximize'); await wait(700); out.push(read()); cmd('maximize'); await wait(700); out.push(read()); window.fullScreen = true; await wait(900); window.fullScreen = false; await wait(900); out.push(read()); lib.close(); return out`);
      assert.deepEqual(style, [false, false, false, false], 'под стеклом видны кнопки Windows');
    });
    await step('окошко сразу после запуска не показывает чужих', async () => {
      const seen = await run(`const o = velm.parts.overlay.win, out = new Set(); cmd('popup', 'menu'); for (let i = 0; i < 25; i++) { for (const c of $$('overlay', '.card')) if (!c.hidden && o.getComputedStyle(c).visibility == 'visible' && +o.getComputedStyle(c).opacity > 0.02) out.add(c.classList[1]); await wait(20); } cmd('popup', 'menu'); await wait(500); return [...out]`);
      assert.equal(seen.length, 1, seen.join(' | '));
    });
    await step('островок уходит вниз и после покоя', async () => {
      await run(`cmd('layout', 'none'); await until(() => velm.parts.island.el.hasAttribute('shown') && !$('island', '.island').hidden); await wait(1500)`);
      const seen = [];
      for (let i = 0; i < 4; i++) {
        await sleep(700);
        seen.push(await run(`cmd('layout', 'side'); await wait(150); const there = velm.parts.island.el.hasAttribute('shown') && !!$('island', '.island').sinking; await until(() => !velm.parts.island.el.hasAttribute('shown'), 'островок ушёл'); cmd('layout', 'none'); await wait(1300); return there`));
      }
      await run(`cmd('layout', 'side'); await wait(800)`);
      assert.deepEqual(seen, [true, true, true, true]);
    });
    await step('поиск вырастает на месте поля', async () => {
      const r = await run(`$('main', '.search').click(); await wait(700); const f = $('main', '.search').getBoundingClientRect(), p = $('overlay', '.palette').getBoundingClientRect();
        const input = $('overlay', '#query'); input.value = 'вики'; input.oninput(); await wait(1500);
        return { same: Math.abs(f.x - 10 - p.x) + Math.abs(f.y - 3 - p.y) + Math.abs(f.width + 20 - p.width), // open, it is a little bigger on every side
          focus: part('overlay').activeElement?.id, win: Services.focus.focusedElement?.id, rows: $$('overlay', '#results button').map((b) => b.textContent) }`);
      shot('shell-search-light');
      assert.ok(r.same < 2, 'сдвиг ' + r.same); assert.equal(r.focus, 'query'); assert.equal(r.win, 'query'); assert.ok(r.rows.some((t) => t.includes('wikipedia.org')), r.rows.join('; '));
      await run(`key('overlay', 'Escape'); await until(() => !velm.popup);`);
      return r.rows.length + ' строк';
    });
    await step('печать на новой вкладке сразу открывает поиск', async () => {
      const v = await run(`key('', 'KeyH', {}, 'р'); await until(() => velm.popup?.kind === 'palette'); await wait(200); return $('overlay', '#query').value`);
      assert.equal(v, 'р'); await run(`cmd('closePopup'); await wait(300)`);
    });
    await step('Ctrl+V на новой вкладке вставляет в поиск', async () => {
      // The clipboard of the person is not touched: the words are given here.
      const r = await run(`const own = velm.copied, out = []; velm.copied = () => ' два\\n слова ';
        for (const [code, mods] of [['KeyV', { ctrlKey: true }], ['Insert', { shiftKey: true }]]) { key('main', code, mods, code === 'KeyV' ? 'v' : code); await until(() => $('overlay', '#query').value === 'два слова' && !$('overlay', '.palette').hidden, 'вставилось'); await until(() => $$('overlay', '#results button').length, 'подсказки'); out.push($('overlay', '#query').value); cmd('popup', 'palette'); await wait(500); }
        velm.copied = () => ''; key('main', 'KeyV', { ctrlKey: true }, 'v'); await wait(300); out.push($('overlay', '.palette').hidden); velm.copied = own; return out`);
      assert.deepEqual(r, ['два слова', 'два слова', true]);
    });
    await step('Росток сидит на строке, прячется от поиска, берёт вещи', async () => {
      const r = await run(`const w = velm.parts.main.win, pet = w.VelmPet, out = {}, at = (n) => $('main', '.pet [data-p=' + n + ']');
        await until(() => $('main', '.pane.start .pet') && !pet.ducked, 'сидит'); await wait(2800);
        const seat = $('main', '.pet').getBoundingClientRect(), field = $('main', '.pane.start .search').getBoundingClientRect(); out.seat = Math.abs(seat.y - field.y) + Math.abs(seat.right - field.right);
        cmd('address'); await until(() => velm.popup); await wait(900); out.hid = pet.ducked && pet.at('duck') > .2; cmd('closePopup'); await wait(1500); out.back = !pet.ducked && Math.abs(pet.at('duck')) < .02;
        cmd('split'); await until(() => $('main', '.pane.choosing')); await wait(900); cmd('address'); await until(() => velm.popup?.kind === 'palette'); await wait(900); out.beside = !pet.ducked && Math.abs(pet.at('duck')) < .02; cmd('closePopup'); cmd('unchoose'); await until(() => !$('main', '.pane.choosing')); await wait(1200);
        for (const m of ['read', 'tea', 'fish', 'play', 'music']) { pet.change(m); await wait(1900); out[m] = +at({ read: 'book', tea: 'mug', fish: 'rod', play: 'pad', music: 'phones' }[m]).getAttribute('opacity'); }
        return out`);
      assert.ok(r.seat < 1, 'мимо строки ' + r.seat); assert.ok(r.hid && r.back, JSON.stringify(r)); assert.ok(r.beside, 'прячется от поиска в соседнем экране');
      for (const m of ['read', 'tea', 'fish', 'play', 'music']) assert.ok(r[m] > .95, m + ' ' + r[m]);
    });
    await step('Росток не дёргается, рисуется раз за кадр, выключается', async () => {
      const r = await run(`const w = velm.parts.main.win, pet = w.VelmPet, out = {}, at = (n) => $('main', '.pet [data-p=' + n + ']'); pet.clock = 12; pet.change('music'); await wait(800);
        // However much a scene asks for, one frame is drawn once.
        let n = 0; const real = w.requestAnimationFrame; w.requestAnimationFrame = (f) => { n++; return real.call(w, f); };
        let frames = 0, on = true; real.call(w, function f() { frames++; if (on) real.call(w, f); }); pet.act('nod'); await wait(1500); on = false; w.requestAnimationFrame = real; out.once = n / frames;
        // A click: he hops, and no petal may jump from one frame to the next.
        pet.change('sit'); await wait(1800); const turns = []; let film = true; real.call(w, function f() { turns.push(+at('la').getAttribute('transform').split('rotate(')[1].split(')')[0]); if (film) real.call(w, f); });
        $('main', '.pet-who').dispatchEvent(new w.MouseEvent('click')); await wait(1500); film = false; out.jerk = Math.max(...turns.slice(1).map((v, i) => Math.abs(v - turns[i])));
        cmd('set', { key: 'accentLight', value: 'rose' }); cmd('set', { key: 'accentDark', value: 'rose' }); await wait(500); out.shade = $('main', '.pet').dataset.shade; cmd('set', { key: 'accentLight', value: 'auto' }); cmd('set', { key: 'accentDark', value: 'auto' }); await wait(400); out.own = $('main', '.pet').dataset.shade;
        cmd('set', { key: 'pet', value: false }); await wait(400); out.off = !$('main', '.pet'); cmd('set', { key: 'pet', value: true }); await wait(400); out.on = !!$('main', '.pet');
        cmd('set', { key: 'motion', value: false }); await wait(500); out.still = !pet.busy && pet.at('duck') === 0; cmd('set', { key: 'motion', value: true }); await wait(300); pet.change('sit'); await wait(1500); return out`);
      assert.deepEqual([r.shade, r.own], ['rose', 'sea'], 'цвет не вместе с окном');
      assert.ok(r.off && r.on && r.still, JSON.stringify(r));
      assert.ok(r.jerk < 7, 'лепесток прыгает на ' + r.jerk);
      assert.ok(r.once < 1.2, 'рисуется ' + r.once + ' раз за кадр');
      return r.once.toFixed(2) + ' за кадр';
    });
    await step('Росток: мышь берёт и пересаживает, место запоминается, логотип не закрыт', async () => {
      const r = await run(`if (!$('main', '.pane.start')) cmd('new'); await wait(2600); const w = velm.parts.main.win, pet = w.VelmPet, out = {}, f = velm.parts.main.el.getBoundingClientRect(); pet.change('sit'); await wait(1200);
        const box = () => $('main', '.pet .pet-b').getBoundingClientRect(), mid = () => { const b = box(); return [f.x + b.x + b.width / 2, f.y + b.y + b.height / 2]; }, m = (t, x, y, on = 0) => window.synthesizeMouseEvent(t, x, y, { button: 0, buttons: on, clickCount: t === 'mousemove' ? 0 : 1, inputSource: 1 }, { ignoreRootScrollFrame: true });
        const was = Services.prefs.getIntPref('velm.pet.place', -1), name = $('main', '.pane.start h1'), range = name.ownerDocument.createRange(); range.selectNodeContents(name); const logo = range.getBoundingClientRect(), [x, y] = mid(), to = f.x + logo.x + logo.width / 2;
        m('mousedown', x, y, 1); for (let i = 1; i <= 20; i++) { m('mousemove', x + (to - x) * i / 20, y - i * 3, 1); await wait(12); } await wait(60); const [hx, hy] = mid(); out.follows = Math.abs(hx - to) < 6 && Math.abs(hy - (y - 60)) < 8; m('mouseup', to, y - 60); await wait(1500);
        const b = box(); out.clear = b.right < logo.x || b.x > logo.right; out.sits = pet.at('y') === 0; out.kept = Services.prefs.getIntPref('velm.pet.place', -1) !== was; out.quiet = pet.at('joy') === 0;
        Services.prefs.setIntPref('velm.pet.place', was); velm.push(); await wait(900); out.home = Math.abs(mid()[0] - x) < 1.5; return out`);
      assert.deepEqual(r, { follows: true, clear: true, sits: true, kept: true, quiet: true, home: true }, JSON.stringify(r));
    });
    await step('Росток летает: парашют, верёвка, бросок, ловится в воздухе, кружится голова', async () => {
      // One call to the browser may take twenty seconds, so every flight is a call of its own.
      const help = `const w = velm.parts.main.win, pet = w.VelmPet, f = velm.parts.main.el.getBoundingClientRect(), mid = () => { const b = $('main', '.pet .pet-b').getBoundingClientRect(); return [f.x + b.x + b.width / 2, f.y + b.y + b.height / 2]; }, m = (t, x, y, on = 0) => window.synthesizeMouseEvent(t, x, y, { button: 0, buttons: on, clickCount: t === 'mousemove' ? 0 : 1, inputSource: 1 }, { ignoreRootScrollFrame: true }),
        drop = async (dx, dy, n, hold) => { const [x, y] = mid(); m('mousedown', x, y, 1); for (let i = 1; i <= n; i++) { m('mousemove', x + dx * i / n, y + dy * i / n, 1); await wait(12); } await wait(hold); m('mouseup', x + dx, y + dy); }, down = () => until(() => pet.at('y') === 0 && !$('main', '.pet').classList.contains('fallen'), 'вернулся', 12000);`, call = (code) => run(help + code);
      const was = await call(`if (!$('main', '.pane.start')) cmd('new'); await wait(2600); pet.dress(false); pet.change('sit'); await wait(1000); return Services.prefs.getIntPref('velm.pet.place', -1)`), r = {};
      Object.assign(r, await call(`const out = {}; await drop(-40, -230, 15, 130); await wait(1300); out.floats = pet.at('leaf') > .9 && pet.at('y') > 30; const [x, y] = mid(); m('mousedown', x, y, 1); await wait(60); const high = pet.at('y'); await wait(250); out.caught = high > 24 && Math.abs(pet.at('y') - high) < .01 && pet.at('leaf') < .8; m('mouseup', x, y); await down(); await wait(900); out.folded = Math.abs(pet.at('leaf')) < .05; return out`));
      Object.assign(r, await call(`const out = {}; await drop(30, 200, 15, 130); await wait(1200); const b = $('main', '.pet .pet-b').getBoundingClientRect(), field = $('main', '.pane.start .search').getBoundingClientRect(); out.rope = pet.at('rope') > .9 && pet.at('y') < -20 && b.width > 40 && b.y > field.y; await down(); await wait(700); out.unhooked = pet.at('rope') < .05; return out`));
      // Let go far to the side, he keeps his paws: they never leave his body for the rope.
      Object.assign(r, await call(`const out = {}; let most = 0; await drop(-520, 330, 15, 130); for (let i = 0; i < 40; i++) { await wait(60); most = Math.max(most, Math.hypot(pet.at('ax') - 36, pet.at('ay') - 38), Math.hypot(pet.at('bx') - 36, pet.at('by') - 38)); } out.whole = most < 32; await down(); await wait(500); return out`));
      Object.assign(r, await call(`const out = {}; await drop(-130, -70, 5, 0); let top = 0; for (let i = 0; i < 25; i++) { await wait(20); top = Math.max(top, pet.at('y')); } out.flies = top > 90; await down(); await wait(900); return out`));
      // Stroked in the air he flies on; whatever else begins there, he comes home first. Broken off, he stayed hanging in the air.

      Object.assign(r, await call(`const out = {}; await drop(-300, -200, 15, 130); await wait(700); const from = pet.at('y'); let hearts = 0; for (let i = 0; i < 60; i++) { const [x, y] = mid(); m('mousemove', x + (i % 2 ? 22 : -22), y); hearts += $$('main', '.pet path[fill="#e8806a"]').length; await wait(16); } out.alone = from > 24 && !hearts && pet.at('leaf') > .5; await down(); await wait(1500); out.arrived = Math.abs(pet.at('y')) < 1 && $('main', '.pet .pet-b').getBoundingClientRect().bottom > $('main', '.pane.start .search').getBoundingClientRect().y - 30 && $('main', '.pet .pet-b').getBoundingClientRect().x > $('main', '.pane.start .search').getBoundingClientRect().x - 10; return out`));
      Object.assign(r, await call(`const out = {}; await drop(-300, -200, 15, 130); await wait(500); const high = pet.at('y'); pet.change('tea'); await down(); await wait(1600); const b = $('main', '.pet .pet-b').getBoundingClientRect(), field = $('main', '.pane.start .search').getBoundingClientRect(); out.lands = high > 24 && b.x > field.x - 10 && b.right < field.right + 10 && pet.mood === 'tea'; pet.change('sit'); await wait(900); return out`));
      Object.assign(r, await call(`const out = {}, [x, y] = mid(); m('mousedown', x, y, 1); for (let i = 0; i < 60; i++) { m('mousemove', x + Math.sin(i * .75) * 45, y - 20, 1); await wait(12); } await wait(120); m('mouseup', x, y - 20); await wait(1200); out.dizzy = pet.at('dizzy') > .8; await wait(3000); out.sober = pet.at('dizzy') < .05; Services.prefs.setIntPref('velm.pet.place', ${was}); velm.push(); await wait(700); pet.dress(null); return out`));
      assert.deepEqual(r, { floats: true, caught: true, folded: true, rope: true, unhooked: true, whole: true, flies: true, alone: true, arrived: true, lands: true, dizzy: true, sober: true }, JSON.stringify(r));
    });
    await step('Росток в пути: поиск его не дёргает, прячется уже дома', async () => {
      const help = `const w = velm.parts.main.win, pet = w.VelmPet, f = velm.parts.main.el.getBoundingClientRect(), mid = () => { const b = $('main', '.pet .pet-b').getBoundingClientRect(); return [f.x + b.x + b.width / 2, f.y + b.y + b.height / 2]; }, m = (t, x, y, on = 0) => window.synthesizeMouseEvent(t, x, y, { button: 0, buttons: on, clickCount: t === 'mousemove' ? 0 : 1, inputSource: 1 }, { ignoreRootScrollFrame: true }),
        drop = async (dx, dy) => { const [x, y] = mid(); m('mousemove', x, y); m('mousedown', x, y, 1); for (let i = 1; i <= 15; i++) { m('mousemove', x + dx * i / 15, y + dy * i / 15, 1); await wait(12); } await wait(130); m('mouseup', x + dx, y + dy); },
        // the biggest step between two looks, while the search is opened and until he is home
        way = async (stop) => { let y = pet.at('y'), x = pet.at('px'), t = w.performance.now(), top = 0, early = false; const end = t + 9000; while (w.performance.now() < end) { await new Promise((d) => w.requestAnimationFrame(d)); const n = w.performance.now(), ny = pet.at('y'), nx = pet.at('px'); top = Math.max(top, Math.hypot(ny - y, nx - x) / Math.max(8, n - t)); if (pet.ducked && Math.abs(ny) > 8) early = true; y = ny; x = nx; t = n; if (stop()) break; } return { calm: top < 1.6, early, top }; };`, call = (code) => run(help + code), r = {};
      const was = await call(`if (!$('main', '.pane.start')) cmd('new'); await wait(2600); pet.dress(false); pet.change('sit'); await wait(1000); return Services.prefs.getIntPref('velm.pet.place', -1)`);
      for (const [name, dx, dy] of [['сверху', -160, -230], ['снизу', -120, 170]]) r[name] = await call(`await drop(${dx}, ${dy}); await wait(700); const from = Math.abs(pet.at('y')); cmd('popup', 'palette'); const it = await way(() => pet.ducked); await wait(700); const out = [from > 24, it.calm || it.top, it.early, pet.ducked, Math.abs(pet.at('duck') - .32) < .08, velm.popup?.kind]; cmd('closePopup'); await wait(1300); return [...out, pet.ducked, Math.abs(pet.at('duck')) < .05]`);
      // closed again before he is home: he does not hide at all
      r['закрыт'] = await call(`await drop(-160, -230); await wait(500); cmd('popup', 'palette'); await wait(500); cmd('closePopup'); let hid = false; const it = await way(() => (hid ||= pet.ducked, pet.at('y') === 0)); await wait(900); Services.prefs.setIntPref('velm.pet.place', ${was}); velm.push(); await wait(500); pet.dress(null); return [it.calm || it.top, hid || pet.ducked, Math.abs(pet.at('duck')) < .05]`);
      const home = [true, true, false, true, true, 'palette', false, true];
      assert.deepEqual(r, { 'сверху': home, 'снизу': home, 'закрыт': [true, false, true] }, JSON.stringify(r));
    });
    await step('Росток: снежок, прятки, салют в новый год, ничего не остаётся', async () => {
      const help = `const w = velm.parts.main.win, pet = w.VelmPet, out = {}, q = (s) => $('main', '.pet ' + s);`, r = {};
      Object.assign(r, await run(`${help} if (!$('main', '.pane.start')) cmd('new'); await wait(2600); pet.change('sit'); await wait(900); pet.act('snowball'); await wait(1100); out.ball = pet.at('ball') > .9; await wait(1400); out.splat = pet.at('splat') > .9; await wait(2600); out.melted = pet.at('splat') === 0; return out`));
      Object.assign(r, await run(`${help} const home = pet.at('px'); pet.act('peek'); await wait(1650); out.left = pet.at('px') < home - 100 && pet.at('duck') < 1.2; await wait(6000); out.back = Math.abs(pet.at('px') - home) < 1 && Math.abs(pet.at('duck')) < .05; return out`));
      Object.assign(r, await run(`${help} pet.date = '2027-01-02T12:00:00'; pet.act('cheer'); await wait(1500); out.year = q('b').textContent + (+w.getComputedStyle(q('b')).opacity > .9); out.sparks = q('.pet-sky svg').children.length > 9; await wait(6500); out.clean = q('.pet-sky svg').children.length === 0 && w.getComputedStyle(q('b')).opacity === '0'; pet.date = null; return out`));
      assert.deepEqual(r, { ball: true, splat: true, melted: true, left: true, back: true, year: '2027true', sparks: true, clean: true }, JSON.stringify(r));
    });
    await step('Росток: у левого края удочка закинута над строкой, а не мимо неё', async () => {
      const r = await run(`if (!$('main', '.pane.start')) cmd('new'); await wait(2600); const pet = velm.parts.main.win.VelmPet, was = Services.prefs.getIntPref('velm.pet.place', -1), out = [];
        for (const place of [100, 0]) { pet.change('sit'); Services.prefs.setIntPref('velm.pet.place', place); velm.push(); await wait(1500); pet.change('fish'); await wait(2000); const b = $('main', '.pet [data-p=float]').getBoundingClientRect(), field = $('main', '.pane.start .search').getBoundingClientRect(); out.push(b.x > field.x && b.right < field.right); }
        pet.change('sit'); Services.prefs.setIntPref('velm.pet.place', was); velm.push(); await wait(900); return out`);
      assert.deepEqual(r, [true, true], JSON.stringify(r));
    });
    await step('Росток: наряды, колпак ночью, ловит файл, бабочка, лапки видны только за делом', async () => {
      const r = await run(`const w = velm.parts.main.win, pet = w.VelmPet, out = {}, at = (n) => $('main', '.pet [data-p=' + n + ']'), op = (n) => +at(n).getAttribute('opacity'), wear = Services.prefs.getStringPref('velm.pet.wear', 'season'); pet.dress(false); pet.change('sit'); await wait(1500);
        out.paws = [op('a1'), op('a2')]; pet.act('hello'); await wait(350); out.waves = op('a2'); await wait(1500);
        out.worn = []; for (const k of ['glasses', 'bow', 'cap', 'scarf', 'none']) { cmd('set', { key: 'petWear', value: k }); await wait(350); out.worn.push([...w.document.querySelectorAll('.pet [data-worn]')].filter((u) => w.getComputedStyle(u).display !== 'none').map((u) => u.dataset.worn).join()); }
        cmd('set', { key: 'petWear', value: wear }); pet.clock = 23; pet.change('sleep'); await wait(3300); out.night = op('nightcap'); pet.clock = 14; pet.change('sit'); await wait(1900); out.day = op('nightcap');
        pet.act('file'); await wait(900); out.file = op('file'); await wait(2400); out.gone = op('file'); pet.act('butterfly'); await wait(1500); out.moth = op('moth'); pet.change('read'); await wait(1600); out.away = op('moth'); pet.change('sit'); pet.clock = null; pet.dress(null); await wait(1500); return out`);
      assert.deepEqual(r, { paws: [0, 0], waves: 1, worn: ['glasses', 'bow', 'cap', 'scarf', ''], night: 1, day: 0, file: 1, gone: 0, moth: 1, away: 0 }, JSON.stringify(r));
    });
    await step('Росток в новогоднем наряде, и снимает его', async () => {
      const r = await run(`if (!$('main', '.pane.start')) cmd('new'); await wait(2500); const w = velm.parts.main.win, pet = w.VelmPet, seen = (s) => { const e = $('main', '.pet ' + s); return !!e && w.getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }, out = {};
        pet.dress(false); await wait(200); out.plain = [seen('.pet-lights'), seen('[data-p=hat]')]; pet.change('sit'); await wait(1800);
        pet.dress(true); await wait(200); out.feast = [seen('.pet-lights'), seen('[data-p=hat]')]; pet.act('sparkler'); await wait(1500); out.spark = +$('main', '.pet [data-p=spark]').getAttribute('opacity'); out.star = $('main', '.pet [data-p=star]').getAttribute('d').length > 20; await wait(4500);
        out.end = [+$('main', '.pet [data-p=spark]').getAttribute('opacity'), $('main', '.pet-lights').className, pet.busy]; pet.dress(null); return out`);
      assert.deepEqual(r, { plain: [false, false], feast: [true, true], spark: 1, star: true, end: [0, 'pet-lights', false] });
    });
    await step('вкладку из пары тянут мышью: обмен экранов, своё окно, повторный рывок', async () => {
      await open(home + '/one');
      const r = await run(`const windows = () => [...Services.wm.getEnumerator('navigator:browser')], names = (w) => w.gBrowser.tabs.map((t) => t.label.slice(-3)).join('+'), out = {}, before = new Set(windows());
        const one = gBrowser.selectedTab, two = gBrowser.addTrustedTab(args[0] + '/two'); await until(() => two.label === 'Страница two'); await wait(300);
        const rows = () => $$('main', '.tabs-side .tab'), row = (t) => rows().find((el) => $('main', '.tabs-side') && el.querySelector('.name').textContent === t.label); await until(() => row(two)); cmd('pair', { id: Number(row(two).dataset.id), first: false }); await wait(1300); const { splitview } = one;
        const w = velm.parts.main.win, drag = async (t, share) => { const el = row(t).querySelector('.open'), a = el.getBoundingClientRect(), b = $('main', '#panes').getBoundingClientRect(), x0 = a.x + 30, y0 = a.y + 12, x1 = share > 1 ? w.innerWidth + 250 : b.x + b.width * share, y1 = b.y + 200;
          const fire = (kind, x, y, buttons) => el.dispatchEvent(new w.PointerEvent(kind, { bubbles: true, cancelable: true, clientX: x, clientY: y, screenX: x + w.mozInnerScreenX, screenY: y + w.mozInnerScreenY, buttons, button: 0, pointerId: 1 }));
          fire('pointerdown', x0, y0, 1); for (let i = 1; i <= 12; i++) { fire('pointermove', x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12, 1); await wait(12); } const id = Number(row(t).dataset.id); fire('pointerup', x1, y1, 0); return { id, index: 0, away: true, x: x1 + w.mozInnerScreenX, y: y1 + w.mozInnerScreenY }; };
        await drag(two, .85); await wait(700); out.own = [splitview.tabs[1] === two, windows().length - before.size];
        await drag(two, .15); await wait(900); out.swap = [splitview.tabs[0] === two, windows().length - before.size];
        const what = await drag(two, 2); for (let i = 0; i < 3; i++) { cmd('moveTab', what); await wait(80); } await until(() => windows().some((x) => !before.has(x) && x.velm?.started && names(x) === 'two')); await wait(1500);
        const fresh = windows().filter((x) => !before.has(x)); out.pulled = [fresh.length, names(fresh[0]), one.splitview === null, gBrowser.selectedTab === one, gBrowser.tabs.some((t) => t.label === 'Страница two')]; for (const x of fresh) x.close(); await wait(600); return out`, [home]);
      assert.deepEqual(r, { own: [true, 0], swap: [true, 0], pulled: [1, 'two', true, true, false] });
    });
    await step('вкладку держат за значок: картинка не отрывается', async () => {
      await open(home + '/one');
      const r = await run(`const w = velm.parts.main.win, start = (el) => { const e = new w.DragEvent('dragstart', { bubbles: true, cancelable: true }); el.dispatchEvent(e); return e.defaultPrevented; }; const pic = $('main', '.tabs-side .tab .pic'), field = w.document.createElement('input'), file = w.document.createElement('p'); file.draggable = true; w.document.body.append(field, file);
        const r = [start(pic.querySelector('img')), start(pic), start($('main', '.new-side')), start(field), start(file)]; field.remove(); file.remove(); return r`);
      assert.deepEqual(r, [true, true, true, false, false]);
    });
    await step('подсветка крайней вкладки не обрезается', async () => {
      const r = await run(`const w = velm.parts.main.win, list = $('main', '.tabs-side'), mine = []; for (let i = 0; i < 6; i++) mine.push(gBrowser.addTrustedTab('about:license')); await wait(900); const all = gBrowser.tabs, was = gBrowser.selectedTab; gBrowser.selectedTab = all[0]; await wait(900);
        let over = 0, frames = 0, far = 0; const go = async (n) => { gBrowser.selectedTab = all[n]; const t = w.performance.now(), box = list.getBoundingClientRect(), from = list.drop.getBoundingClientRect().top; while (w.performance.now() - t < 650) { await new Promise((d) => w.requestAnimationFrame(d)); const d = list.drop.getBoundingClientRect(); over = Math.max(over, box.top - d.top, d.bottom - box.bottom); far = Math.max(far, Math.abs(d.top - from)); frames++; } };
        await go(all.length - 1); await go(0); gBrowser.selectedTab = was; mine.forEach((t) => gBrowser.removeTab(t, { animate: false })); await wait(700); return [over <= 0.5, far > 150, frames > 20]`);
      assert.deepEqual(r, [true, true, true]);
    });
    await step('подсчёты Mozilla не копятся в памяти и никуда не уходят', async () => {
      const r = await run(`await until(() => Services.fog.initialized, 'подсчёты'); return [Services.prefs.getBoolPref('datareporting.healthreport.uploadEnabled'), (await IOUtils.getChildren(PathUtils.join(PathUtils.profileDir, 'datareporting', 'glean', 'pending_pings'), { ignoreAbsent: true })).length]`);
      assert.deepEqual(r, [false, 0]);
    });
    await step('в паре осталась одна вкладка: экран делится снова', async () => {
      await open(home + '/one');
      const r = await run(`const one = gBrowser.selectedTab, two = gBrowser.addTrustedTab('about:license'); await wait(500); gBrowser.addTabSplitView([one, two], { insertBefore: one }); await wait(400); gBrowser.removeTab(two, { animate: false }); gBrowser.selectedTab = one;
        cmd('split'); await wait(1300); const r = [one.splitview?.tabs.length]; cmd('unchoose'); await wait(900); r.push(!!one.splitview); return r`);
      assert.deepEqual(r, [2, false]);
    });
    await step('сайт без конца меняет значок и имя: лишнего не копится', async () => {
      await open(home + '/restless');
      const r = await run(`const n = { icon: 0, gone: 0, state: 0 }, { emit } = velm, kept = new Set(); velm.emit = function (part, name, x) { if (part === 'main') { if (name === 'state') n.state++; if (name === 'icon') { if (x.gone) x.gone.forEach((k) => kept.delete(k)); else { n.icon++; kept.add(x.n); } } } return emit.apply(this, arguments); };
        await wait(5000); velm.emit = emit; const last = $('main', '.tabs-side .tab .name').textContent; cmd('go', args[0]); return { n, kept: kept.size, last }`, [home + '/one']);
      assert.ok(r.n.state <= 30 && r.n.icon <= 12, JSON.stringify(r)); assert.match(r.last, /^n \d+/); return JSON.stringify(r);
    });
    await step('адрес, Назад, вкладки', async () => {
      await run(`cmd('go', args[0]); await until(() => url() === 'http://' + args[0], url());`, [home.slice(7) + '/zero']);
      await open(home + '/one'); await open(home + '/two');
      const r = await run(`const out = {}; out.back = !$('main', '[data-cmd=back]').disabled; $('main', '[data-cmd=back]').click(); await until(() => url().endsWith('/one')); await until(() => $('main', '.tab.on .name').textContent === 'Страница one');
        out.head = $('main', '#address').textContent; $('main', '.new-side').click(); await until(() => gBrowser.tabs.length === 2 && $$('main', '.tabs-side .tab').length === 2); await wait(600);
        out.start = !!$('main', '.pane.start'); $$('main', '.tab .open')[0].click(); await until(() => url().endsWith('/one')); await wait(400); out.pane = !!$('main', '.pane.site');
        $$('main', '.tab .shut')[0].click(); await until(() => gBrowser.tabs.length === 1 && $$('main', '.tabs-side .tab').length === 1); out.left = url();
        key('', 'KeyT', { ctrlKey: true, shiftKey: true }); await until(() => url().endsWith('/one'), 'вкладка вернулась'); return out`);
      assert.equal(r.back, true); assert.match(r.head, /127\.0\.0\.1/); assert.ok(r.start && r.pane); assert.match(r.left, /start\.html$/);
    });
    await step('последняя вкладка закрывается, окно остаётся', async () => {
      await run(`while (gBrowser.tabs.length > 1) gBrowser.removeCurrentTab({ animate: false }); key('', 'KeyW', { ctrlKey: true }); await wait(800); if (gBrowser.visibleTabs.length !== 1) throw new Error('вкладок ' + gBrowser.visibleTabs.length); await until(() => $('main', '.pane.start'));`);
    });
    await step('сочетания Velm не доходят до сайта, буквы доходят', async () => {
      await open(home + '/keys');
      await run('gBrowser.selectedBrowser.focus(); await wait(300);');
      const press = async (code, k, mods) => run(`EventUtils = {}; const tip = Cc['@mozilla.org/text-input-processor;1'].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window);
        const K = (code, key) => new KeyboardEvent('', { code, key }); for (const m of args[2]) tip.keydown(K(m + 'Left', m)); tip.keydown(K(args[0], args[1])); tip.keyup(K(args[0], args[1])); for (const m of args[2]) tip.keyup(K(m + 'Left', m)); await wait(400);`, [code, k, mods]);
      await press('KeyA', 'a', []); await press('KeyK', 'k', ['Control']);
      assert.equal(await run('return velm.popup?.kind'), 'palette');
      await run(`cmd('closePopup'); await wait(300)`);
      const seen = await page('return window.wrappedJSObject ? window.wrappedJSObject.keys : window.keys');
      assert.ok(seen.includes('KeyA'), 'буквы не дошли: ' + seen); assert.ok(!seen.includes('KeyK'), 'сайт увидел Ctrl+K');
    });
    await step('сочетания движка ведут в Velm, а не в скрытую панель', async () => {
      await open(home + '/keys');
      const press = (code, k, mods) => run(`gBrowser.selectedBrowser.focus(); await wait(200); const tip = Cc['@mozilla.org/text-input-processor;1'].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window);
        const K = (code, key) => new KeyboardEvent('', { code, key }); for (const m of args[2]) tip.keydown(K(m + 'Left', m)); tip.keydown(K(args[0], args[1])); tip.keyup(K(args[0], args[1])); for (const m of args[2]) tip.keyup(K(m + 'Left', m)); await wait(400);
        const kind = velm.popup?.kind || ''; if (kind) cmd('closePopup'); await wait(250); return kind + (window.SidebarController.isOpen ? ' + панель' : '') + ([...Services.wm.getEnumerator(null)].length > 1 ? ' + окно' : '')`, [code, k, mods]);
      const C = 'Control', S = 'Shift', got = [];
      for (const [c, k, m] of [['KeyB', 'b', [C]], ['KeyH', 'H', [C, S]], ['KeyI', 'i', [C]], ['KeyE', 'e', [C]], ['KeyA', 'A', [C, S]], ['KeyU', 'u', [C, 'Alt']]]) got.push(await press(c, k, m));
      assert.deepEqual(got, ['library', 'library', 'guard', 'palette', 'tabs', '']);
    });
    await step('полоса движка видна, адрес известен до ответа сайта', async () => {
      const r = await run(`Services.prefs.setBoolPref('dom.disable_open_during_load', true); cmd('goNew', args[0]); await until(() => gBrowser.getNotificationBox().allNotifications.length, 'полоса'); await wait(700);
        const n = gBrowser.getNotificationBox().allNotifications[0], b = n.getBoundingClientRect(), hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return [n.checkVisibility({ visibilityProperty: true }), n.contains(hit), n.messageText.textContent]`, [home + '/pop']);
      shot('shell-bar');
      const sent = await run(`gBrowser.getNotificationBox().removeAllNotifications(true); Services.prefs.clearUserPref('dom.disable_open_during_load'); cmd('goNew', args[0]); await wait(450); return $('main', '#address').textContent`, [home + '/slow?bar']);
      await run(`await wait(900); while (gBrowser.tabs.length > 2) gBrowser.removeTab(gBrowser.tabs[gBrowser.tabs.length - 1], { animate: false }); await wait(300)`);
      assert.deepEqual(r.slice(0, 2), [true, true]); assert.match(r[2], /[а-яё]{4}/i); assert.match(sent, /127\.0\.0\.1/);
    });
    await step('медленная страница размывает старую, быстрая нет', async () => {
      const r = await run(`const seen = async (to, ms) => { let n = 0; const clock = setInterval(() => { if (document.getElementById(gBrowser.selectedTab.linkedPanel).hasAttribute('velm-passing')) n++; }, 10); cmd('visit', { url: '${home}' + to }); await wait(ms); clearInterval(clock); return n; };
        const left = () => document.querySelectorAll('[velm-passing]').length;
        await seen('/one', 1500); const fast = await seen('/two', 900), slow = await seen('/slow1', 2200), after = left();
        Services.prefs.setBoolPref('velm.pass', false); const off = await seen('/slow2', 1800); Services.prefs.clearUserPref('velm.pass');
        return { fast, slow, after, off }`);
      assert.ok(!r.fast && r.slow > 5 && !r.after && !r.off, JSON.stringify(r));
    });
    await step('в настройках видно выбранное, даже после закладок', async () => {
      const r = await run(`cmd('popup', 'library:bookmarks'); await wait(900); cmd('closePopup'); await wait(600); cmd('popup', 'library:settings'); await wait(700); const r = []; for (const b of $$('overlay', '.chapters button')) { b.click(); await wait(80); r.push(...$$('overlay', '#settings .seg').filter((s) => s.offsetWidth).map((s) => (s.drop && !s.drop.hidden ? s.drop.offsetWidth : 0))); } $('overlay', '.chapters button').click(); cmd('closePopup'); await wait(500); return r`);
      assert.ok(r.length >= 4 && r.every((w) => w > 30), 'подсветка: ' + r.join());
    });
    await step('меню, настройки, языки', async () => {
      await open(home + '/long'); const r = await run(`$('main', '[data-value=menu]').click(); await until(() => !$('overlay', '.menu').hidden); await wait(600); return $$('overlay', '.menu>button').filter((b) => b.offsetWidth).map((b) => b.innerText.trim())`);
      shot('shell-menu-light'); assert.ok(r.length > 6, r.join('; '));
      await run(`cmd('closePopup'); await wait(300); cmd('popup', 'library:settings'); await wait(700);`); shot('shell-settings-light');
      const words = {};
      for (const code of ['uk', 'en', 'de', 'es', 'fr', 'pl', 'ro', 'ru']) words[code] = await run(`$('overlay', '#languages [data-value=' + args[0] + ']').click(); await wait(350); return [$('overlay', '[data-section=history]').textContent, $('overlay', '#settings').textContent + $('overlay', '#find').placeholder]`, [code]);
      assert.equal(words.en[0], 'History'); assert.equal(words.ru[0], 'История');
      for (const code of ['en', 'de', 'es', 'fr', 'pl', 'ro']) assert.ok(!/[а-яё]/i.test(words[code][1].replace(/Русский|Українська/g, '')), code + ': остались русские слова');
      await run(`cmd('closePopup'); await wait(300)`);
    });
    await step('настройки: разделы, поиск, наборы, правая кнопка', async () => {
      const r = await run(`const out = {}, shown = () => velm.parts.overlay.win.VelmSettings.chapter, seek = async (q) => { const f = $('overlay', '#find'); f.value = q; f.oninput(); await wait(60); return $$('overlay', '.lines .line, .lines .sets').filter((l) => l.offsetHeight).map((l) => l.querySelector('span').firstChild.textContent.trim()).join('; '); };
        cmd('popup', 'library:settings'); await wait(600); out.view = []; for (const c of ['v-tabs', 'v-page', 'v-field', 'v-guard', 'v-tools', 'v-files', 'v-back']) { $('overlay', '.' + c).click(); await wait(40); out.view.push(shown()); }
        const L = $('overlay', '.lines'), turn = async (y) => { L.dispatchEvent(new velm.parts.overlay.win.WheelEvent('wheel')); L.scrollTop = y; let was = ''; for (let i = 0; i < 12; i++) { await wait(150); const now = shown() + L.scrollTop; if (i > 2 && now === was) break; was = now; } return shown(); }; $('overlay', '.chapters [data-chapter=general]').click(); await wait(700); out.roll = [await turn(0), await turn($('overlay', '[data-part=find]').offsetTop), await turn(9999)]; $('overlay', '.v-back').click(); await wait(100);
        out.ads = await seek('Реклам'); out.night = await seek('темная тема'); out.lang = await seek('password'); out.none = await seek('абракадабра'); out.said = !$('overlay', '.nothing').hidden; key('overlay', 'Escape'); await wait(80); out.esc = [$('overlay', '#find').value, velm.popup?.kind, shown()];
        const buttons = () => $$('overlay', '.picks [aria-checked=true]').map((b) => b.dataset.quick).join(), now = () => ['velm.motion', 'velm.pet', 'velm.live', 'velm.google', 'velm.pass'].map((p) => +Services.prefs.getBoolPref(p, true)).join('') + Services.prefs.getStringPref('velm.layout', 'side') + ' ' + buttons(), set = async (n) => { $('overlay', '[data-preset=' + n + ']').click(); await wait(250); return now(); };
        const layout = Services.prefs.getStringPref('velm.layout', 'side'); out.was = now(); out.weak = await set('weak'); out.on = $('overlay', '[data-preset=weak]').getAttribute('aria-pressed'); out.least = await set('least'); out.back = await set('back'); out.gone = $('overlay', '[data-preset=back]').hidden; cmd('closePopup'); await wait(450);
        const press = async (part, q) => { const el = $(part, q), w = velm.parts[part].win; el.dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })); await wait(500); const got = [velm.popup?.kind, shown()].join('/'); cmd('closePopup'); await wait(450); return got; };
        cmd('set', { key: 'layout', value: 'side' }); await wait(300); out.side = await press('main', 'aside .new-side'); cmd('set', { key: 'layout', value: 'none' }); await wait(500); out.isle = await press('island', '.island #address'); cmd('set', { key: 'layout', value: layout }); await wait(300); return out;`);
      assert.deepEqual(r.view, ['tabs', 'look', 'find', 'guard', 'isle', 'files', 'look']);
      assert.deepEqual(r.roll, ['general', 'find', 'velm']); assert.equal(r.ads, 'Защита'); assert.match(r.night, /Тема/); assert.equal(r.lang, 'Пароли, адреса и карты'); assert.equal(r.none, ''); assert.ok(r.said); assert.deepEqual(r.esc, ['', 'library', 'look']);
      assert.match(r.weak, /^000.0/); assert.equal(r.on, 'true'); assert.match(r.least, /none $/); assert.equal(r.back, r.was); assert.ok(r.gone);
      assert.equal(r.side, 'library/tabs'); assert.equal(r.isle, 'library/isle');
    });
    await step('язык выбирается списком', async () => {
      const r = await run(`cmd('popup', 'library:settings'); await wait(700); const b = $('overlay', '#language'), l = $('overlay', '#languages'), out = [b.textContent.trim()]; b.click(); await wait(600);
        const a = b.getBoundingClientRect(), c = l.getBoundingClientRect(), w = $('overlay', '.library').getBoundingClientRect(); out.push([...l.children].map((x) => x.textContent), Math.round(c.right - a.right), Math.round(Math.max(c.top - a.bottom, a.top - c.bottom)), c.bottom < w.bottom && c.top > w.top); return out`);
      shot('shell-languages');
      assert.equal(r[0], 'Русский'); assert.equal(r[1].length, 9); assert.deepEqual(r.slice(2), [0, 6, true]);
      const s = await run(`key('overlay', 'Escape'); await wait(400); const out = [$('overlay', '#languages').hidden, velm.popup?.kind]; $('overlay', '#language').click(); await wait(500); $('overlay', '#languages [data-value=de]').click(); await wait(500); out.push($('overlay', '#language').textContent.trim(), $('overlay', '#languages').hidden, Services.locale.appLocaleAsBCP47, document.getElementById('context-savepage')?.label);
        cmd('set', { key: 'language', value: 'ru' }); await wait(700); out.push(Services.locale.appLocaleAsBCP47); cmd('closePopup'); await wait(300); return out`);
      assert.match(s[5], /Seite/);
      assert.deepEqual([...s.slice(0, 5), s[6]], [true, 'library', 'Deutsch', true, 'de', 'ru']);
    });
    await step('меню правой кнопки', async () => {
      await open(home + '/menu');
      const menu = async (selector, name) => {
        const el = await page('return document.querySelector("' + selector + '")');
        await velm.send('WebDriver:PerformActions', { actions: [{ type: 'pointer', id: 'm' + name, parameters: { pointerType: 'mouse' }, actions: [{ type: 'pointerMove', duration: 0, origin: el, x: 0, y: 0 }, { type: 'pointerDown', button: 2 }, { type: 'pointerUp', button: 2 }] }] });
        const items = await run(`const m = document.getElementById('contentAreaContextMenu'); await until(() => m.state === 'open', 'меню'); await wait(400); return [...m.children].filter((i) => i.getBoundingClientRect().height).map((i) => i.localName === 'menuseparator' ? '—' : i.label || (i.localName === 'menugroup' ? 'группа' : i.id))`);
        shot('shell-context-' + name); await run(`document.getElementById('contentAreaContextMenu').hidePopup(); await wait(300)`);
        return items;
      };
      const link = await menu('#l', 'link'), text = await menu('h1', 'page');
      assert.ok(!/—(,—)+|^—|—$/.test(link.join()), link.join()); assert.ok(!/^—|—$/.test(text.join()), text.join());
      assert.ok([...link, ...text].filter((t) => t !== '—').every((t) => /[а-яё]/i.test(t)), 'не по-русски: ' + [...link, ...text].join('; '));
      assert.ok(link.some((t) => /DuckDuckGo/.test(t)) === (await run(`return Services.prefs.getStringPref('velm.engine', 'google')`) === 'duckduckgo'), link.join());
      await run(`cmd('set', { key: 'engine', value: 'duckduckgo' }); await wait(900)`); assert.ok((await menu('#l', 'duck')).some((t) => /DuckDuckGo/.test(t)), 'поисковик в меню не сменился'); await run(`cmd('set', { key: 'engine', value: 'google' }); await wait(500)`);
      return link.join('; ') + ' || ' + text.join('; ');
    });
    await step('история стирается сразу, карточки уходят целыми, вкладка сразу с сайтом', async () => {
      await open(home + '/first'); await open(home + '/second');
      const rows = await run(`const n = () => $$('overlay', '#list .row:not(.fold)').length; cmd('popup', 'library:history'); await until(() => $('overlay', '#list .row'), 'история'); $('overlay', '#list .fold .go')?.click(); await until(() => n() > 1, 'история'); await wait(500); const all = n(); cmd('forget', { url: args[0] + '/first' }); await wait(900); const less = n(); cmd('clearHistory'); await wait(1200); const none = n(); cmd('closePopup'); await wait(500); return [all, less, none]`, [home]);
      assert.ok(rows[1] === rows[0] - 1 && rows[2] === 0, 'строк: ' + rows.join());
      const shut = await run(`const out = {}; for (const k of ['guard', 'translate']) { cmd('popup', k); await wait(800); const c = $('overlay', '.' + k), w = velm.parts.overlay.win, h = [c.offsetHeight]; let on = true; const tick = () => { if (!c.hidden) h.push(c.offsetHeight); if (on) w.requestAnimationFrame(tick); }; w.requestAnimationFrame(tick); cmd('closePopup'); await wait(450); on = false; out[k] = [h[0], Math.min(...h)]; } return out`);
      for (const [k, [whole, least]] of Object.entries(shut)) assert.ok(whole > 50 && least > whole * .95, k + ' схлопнулась: ' + whole + ' → ' + least);
      const gone = await run(`if (gBrowser.tabs.length < 2) { cmd('new'); await wait(600); } const out = []; for (const k of ['palette', 'guard', 'translate']) { cmd('popup', k); await wait(500); gBrowser.selectedTab = gBrowser.tabs.find((t) => !t.selected); await wait(500); out.push(velm.popup?.kind || ''); if (velm.popup) cmd('closePopup'); } return out.join('')`);
      assert.equal(gone, '', 'осталась после смены вкладки: ' + gone);
      const fresh = await run(`const n = gBrowser.tabs.length; cmd('goNew', args[0] + '/fresh'); const start = document.getElementById(gBrowser.selectedTab.linkedPanel).hasAttribute('velm-start'); await wait(1200); const r = [gBrowser.tabs.length - n, start, gBrowser.currentURI.spec.endsWith('/fresh')]; gBrowser.removeCurrentTab({ animate: false }); return r`, [home]);
      assert.deepEqual(fresh, [1, false, true]);
    });
    await step('в низком окне меню и отзыв прокручиваются, а не обрезаются', async () => {
      const r = await run(`const w = innerWidth, h = innerHeight, out = {}; window.resizeTo(900, 400); await wait(500); for (const k of ['menu', 'feedback']) { cmd('popup', k); await wait(700); const c = $('overlay', '.' + k), b = c.getBoundingClientRect(); out[k] = [b.top >= 0, b.bottom <= innerHeight, c.scrollHeight > c.clientHeight]; cmd('closePopup'); await wait(400); } window.resizeTo(1280, 740); await wait(600); return out`);
      assert.deepEqual(r, { menu: [true, true, true], feedback: [true, true, true] }, JSON.stringify(r));
    });
    await step('сайт без https спрашивает, ссылки без меток, тихий колокольчик, окно убирается со страницы', async () => {
      const net = { 'network.proxy.type': 1, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': site.address().port, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': site.address().port, 'network.proxy.allow_hijacking_localhost': true };
      await run(`for (const [k, v] of Object.entries(args[0])) Services.prefs[typeof v === 'number' ? 'setIntPref' : typeof v === 'boolean' ? 'setBoolPref' : 'setStringPref'](k, v)`, [net]);
      try {
        const warned = () => run(`await until(() => gBrowser.selectedBrowser.documentURI?.spec.startsWith('about:httpsonlyerror'), 'вопрос о сайте без https'); await wait(1300)`);
        await run(`cmd('visit', { url: 'http://old.example/plain', fresh: true })`); await warned(); shot('shell-nohttps');
        const said = await page('const b = document.querySelector(".velm-box"); return [b.querySelector("h1").textContent, [...b.querySelectorAll("button")].map((x) => x.textContent), [...document.body.children].filter((e) => e !== b && getComputedStyle(e).display !== "none").length]');
        assert.deepEqual(said, ['Сайт old.example без защиты', ['Назад', 'Всё равно открыть'], 0]);
        await run(`gBrowser.selectedBrowser.focus(); await wait(200); for (const k of ['Tab', 'Enter']) { const tip = Cc['@mozilla.org/text-input-processor;1'].createInstance(Ci.nsITextInputProcessor), e = new KeyboardEvent('', { key: k, code: k }); tip.beginInputTransactionForTests(window, () => {}); tip.keydown(e); tip.keyup(e); await wait(300); } await until(() => gBrowser.selectedBrowser.documentURI?.spec === 'http://old.example/plain', 'сайт не открылся: ' + gBrowser.selectedBrowser.documentURI.spec.slice(0, 60) + ' ' + gBrowser.selectedBrowser.contentTitle)`);
        // The marks of followers go from the address, what the site needs stays.
        await open(home + '/menu'); await page(`const a = document.getElementById('l'); a.href = '${home.replace('127.0.0.1', 'localhost')}/one?utm_source=a&id=7&gclid=b'; a.click()`); await run(`await until(() => url().includes('/one'), 'ссылка')`);
        assert.match(await run('return url()'), /\/one\?id=7$/);
        assert.equal(await page('return navigator.globalPrivacyControl'), true);
        // A request to send notifications waits under the bell.
        await open(home + '/two');
        const bell = await run(`const b = gBrowser.selectedBrowser; PopupNotifications.show(b, 'web-notifications', 'x', 'default-notification-icon', { label: 'a', accessKey: 'a', callback() {} }, [], { persistent: true }); await until(() => !$('main', '.url .bell').hidden, 'колокольчик'); const quiet = PopupNotifications.panel.state; $('main', '.url .bell').click(); await until(() => PopupNotifications.panel.state === 'open', 'вопрос по нажатию'); PopupNotifications.getNotification('web-notifications', b).remove(); await until(() => $('main', '.url .bell').hidden, 'колокольчик ушёл'); return quiet`);
        assert.equal(bell, 'closed');
        // Taken off by a press, still off after a reload, back when asked.
        const put = 'document.body.insertAdjacentHTML("beforeend", "<div id=nag style=\\"position:fixed;inset:20% 20% auto;height:200px;background:#fc8\\">Подпишитесь</div>"); document.body.style.overflow = "hidden"';
        const looks = 'return [getComputedStyle(document.getElementById("nag")).display, getComputedStyle(document.body).overflowY]';
        await page(put);
        await run(`cmd('popup', 'guard'); await wait(600); $('overlay', '#pick').click(); await wait(500); const b = gBrowser.selectedBrowser, r = b.getBoundingClientRect(); for (const t of ['mousemove', 'mousedown', 'mouseup']) { window.synthesizeMouseEvent(t, r.x + r.width / 2, r.y + r.height * .3, { button: 0, buttons: t === 'mousedown' ? 1 : 0, clickCount: t === 'mousemove' ? 0 : 1, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true }); await wait(200); } await wait(500)`);
        assert.equal((await page(looks))[0], 'none');
        await run(`gBrowser.selectedBrowser.reload(); await wait(1200)`); await page(put); assert.deepEqual(await page(looks), ['none', 'auto']);
        await run(`cmd('popup', 'guard'); await until(() => !$('overlay', '#unpick').hidden, 'вернуть убранное'); $('overlay', '#unpick').click(); await wait(1200)`); await page(put); assert.equal((await page(looks))[0], 'block');
      } finally { await run(`for (const k of Object.keys(args[0])) Services.prefs.clearUserPref(k); PopupNotifications.panel.hidePopup(); cmd('closePopup'); await wait(300)`, [net]); }
    });
    await step('адреса и карты: добавить, изменить, показать номер', async () => {
      // Windows is not asked, neither the clipboard nor its store of keys is touched: all three are played here.
      const r = await run(`const { VelmPasswords: P } = ChromeUtils.importESModule(velm.BASE + 'VelmPasswords.sys.mjs'), { OSKeyStore: K } = ChromeUtils.importESModule('resource://gre/modules/OSKeyStore.sys.mjs'), { VelmForms: V } = ChromeUtils.importESModule(velm.BASE + 'VelmForms.sys.mjs'), was = [P.sure, P.copy, K.encrypt, K.decrypt], out = {}, W = velm.parts.overlay.win; let copied = '', asked = 0;
        P.sure = async () => { asked++; return true; }; P.copy = (w, t) => { copied = t; }; K.encrypt = async (t) => btoa(t); K.decrypt = async (t) => atob(t);
        const put = (name, value) => { const i = $('overlay', '.key-form [name="' + name + '"]'); i.value = value; i.setSelectionRange(value.length, value.length); i.dispatchEvent(new W.InputEvent('input', { bubbles: true, inputType: 'insertText' })); return i.value; };
        const send = () => $('overlay', '.key-form').requestSubmit(), rows = () => $$('overlay', '#list .pass').map((e) => e.querySelector('.title').textContent + '|' + e.querySelector('.meta').textContent), pressed = (t) => [...$$('overlay', '#list button')].find((b) => b.textContent === t);
        try {
          cmd('popup', 'library:passwords'); await until(() => !$('overlay', '#vault').hidden, 'части'); await wait(500); $('overlay', '[data-vault=addresses]').click(); await until(() => $('overlay', '#list .empty'), 'пусто'); $('overlay', '#add-pass').click(); await wait(300);
          send(); await until(() => $('overlay', '.key-form .wrong').textContent, 'пустой адрес принят'); put('name', 'Анна Петрова'); put('address-level2', 'Казань'); put('street-address', 'Лесная 5'); send(); await until(() => rows().length === 1, 'адрес'); out.address = rows()[0];
          $('overlay', '#list .pass .go').click(); await wait(300); pressed('Изменить').click(); await wait(200); put('address-level2', 'Самара'); send(); await until(() => rows()[0]?.includes('Самара'), 'адрес изменён');
          $('overlay', '[data-vault=cards]').click(); await until(() => $('overlay', '#list .empty'), 'пусто'); $('overlay', '#add-pass').click(); await wait(300); out.shaped = put('cc-number', '4111111111111112'); put('date', '0930'); send(); await until(() => $('overlay', '.key-form .wrong').textContent, 'неверный номер принят');
          put('cc-number', '4111111111111111'); out.date = put('date', '0930'); put('cc-name', 'ANNA PETROVA'); send(); await until(() => rows().length === 1, 'карта'); out.card = rows()[0]; out.list = JSON.stringify(await V.list('cards'));
          $('overlay', '#list .pass .go').click(); await wait(300); out.masked = $('overlay', '.secret-word').textContent; $('overlay', '.field-of .eye').click(); await until(() => $('overlay', '.secret-word').textContent === '4111111111111111', 'номер показан'); $('overlay', '.field-of .copy').click(); await until(() => copied === '4111111111111111', 'номер скопирован'); out.asked = asked;
          pressed('Изменить').click(); await wait(200); put('date', '1231'); send(); await until(() => rows()[0]?.includes('12 / 31'), 'срок изменён'); if (!$('overlay', '.pass.open')) $('overlay', '#list .pass .go').click(); await wait(300); $('overlay', '.field-of .eye').click(); await until(() => $('overlay', '.secret-word').textContent === '4111111111111111', 'номер цел после правки');
          cmd('closePopup'); await wait(500); openPreferences('privacy-address-autofill'); await until(() => $('overlay', '[data-vault=addresses]').getAttribute('aria-checked') === 'true' && rows().length === 1, 'ссылка движка ведёт в карточку');
        } finally { [P.sure, P.copy, K.encrypt, K.decrypt] = was; cmd('closePopup'); await wait(400); }
        return out`);
      assert.equal(r.address, 'Анна Петрова|Лесная 5, Казань'); assert.equal(r.shaped, '4111 1111 1111 1112'); assert.equal(r.date, '09 / 30'); assert.match(r.card, /1111\|09 \/ 30 · ANNA PETROVA/); assert.ok(!r.list.includes('41111')); assert.match(r.masked, /^•.*1111$/); assert.equal(r.asked, 2);
    });
    await step('несколько вкладок сразу, группа на полке, другой вход, уборка старых', async () => {
      const r = await run(`const out = {}, S = ChromeUtils.importESModule('chrome://browser/content/velm/VelmLater.sys.mjs').VelmLater, id = (t) => Number($$('main', 'aside .tab')[gBrowser.tabs.indexOf(t)].dataset.id), W = velm.parts.main.win, press = (t, mods) => $('main', 'aside .tab[data-id="' + id(t) + '"] .open').dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, ...mods })), drip = (k) => [...$$('island', '.drip[data-kind=' + k + ']')].find((d) => !d.sinking), marked = () => $$('main', 'aside .tab.picked').length;
        const line = async (t, text) => { $('main', 'aside .tab[data-id="' + id(t) + '"]').dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true })); const menu = document.getElementById('velm-tab-menu'); await until(() => menu?.state === 'open', 'меню'); const it = [...menu.querySelectorAll('menuitem')].find((m) => m.getAttribute('label').startsWith(text)); if (!it) { const has = [...menu.querySelectorAll('menuitem')].map((m) => m.getAttribute('label')).join(', '); menu.hidePopup(); throw new Error(text + ' нет в: ' + has); } it.doCommand(); menu.hidePopup(); await wait(500); };
        cmd('layout', 'side'); await S.load(); for (const i of [...S.list]) await S.remove(i.url); while (gBrowser.tabs.length > 1) gBrowser.removeTab(gBrowser.tabs[1]); for (const n of ['one', 'two', 'three', 'four']) { cmd('visit', { url: args[0] + '/' + n, fresh: true }); await until(() => gBrowser.selectedTab.label.startsWith('Страница'), n); } await wait(500);
        const [first, a, b, c, d] = gBrowser.tabs; press(a, {}); await wait(300); press(c, { ctrlKey: true }); await wait(200); out.two = marked(); press(d, { shiftKey: true }); await wait(200); out.range = marked(); key('', 'Escape'); await wait(200); out.none = marked(); press(b, { ctrlKey: true }); press(c, { ctrlKey: true }); await wait(300);
        await line(b, 'Новая группа'); await wait(500); key('main', 'Escape'); out.group = [a.group?.tabs.length, a.group === c.group, !!d.group, marked()]; press(d, {}); await wait(500); a.group.label = 'Поездка';
        const head = $('main', 'aside .group'); head.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true })); const menu = document.getElementById('velm-tab-menu'); await until(() => menu.state === 'open', 'меню группы'); [...menu.children].find((m) => m.getAttribute('label') === 'Убрать группу на полку').doCommand(); menu.hidePopup(); await until(() => drip('later'), 'капля полки'); await wait(500);
        out.shelf = [S.list.length, S.list[0].title, S.list[0].tabs.length, gBrowser.tabs.length, drip('later').textContent]; drip('later').querySelector('[data-act=back]').click(); await until(() => gBrowser.tabGroups.length === 1, 'группа вернулась'); await until(() => gBrowser.selectedTab.label === 'Страница one', 'первая страница'); out.back = [S.list.length, gBrowser.tabGroups[0].label, gBrowser.tabGroups[0].tabs.length, gBrowser.tabGroups[0].tabs[2].linkedPanel === ''  || !gBrowser.tabGroups[0].tabs[2].linkedPanel]; cmd('closeGroup', gBrowser.tabGroups[0].id); await wait(500);
        gBrowser.selectedTab = d; await wait(300); Services.cookies.add('127.0.0.1', '/', 'velm', 'usual', false, false, false, Date.now() + 1e7, {}, 1, 1); await line(d, 'Новый вход'); await until(() => gBrowser.selectedTab !== d && gBrowser.selectedTab.label === 'Страница four', 'другой вход'); await wait(400); const other = gBrowser.selectedTab; out.login = [$('main', 'aside .tab.on .login').textContent, Services.cookies.getCookiesFromHost('127.0.0.1', other.linkedBrowser.contentPrincipal.originAttributes).length, Services.cookies.getCookiesFromHost('127.0.0.1', {}).length > 0]; const id2 = Number(other.getAttribute('usercontextid')); gBrowser.removeTab(other);
        ChromeUtils.importESModule('moz-src:///toolkit/components/contextualidentity/ContextualIdentityService.sys.mjs').ContextualIdentityService.remove(id2); Services.prefs.clearUserPref('velm.logins'); Services.cookies.remove('127.0.0.1', 'velm', '/', {});
        for (let i = 0; i < 5; i++) { const t = gBrowser.addTrustedTab(args[0] + '/old' + i, { inBackground: true }); await until(() => t.label.startsWith('Страница'), 'старая'); t.updateLastAccessed(Date.now() - 15 * 864e5); } const n = gBrowser.tabs.length; Services.prefs.clearUserPref('velm.tidy.at'); const F = Services.focus; if (F.activeWindow !== window) F.activeWindow = window; await wait(200); velm.tidyNow(); await wait(600); out.tidy = drip('tidy')?.textContent; drip('tidy')?.querySelector('[data-act=yes]').click(); await wait(900); out.tidied = [n - gBrowser.tabs.length, S.list.length, drip('later')?.textContent]; velm.tidyNow(); await wait(300); out.once = !!drip('tidy'); await S.remove(...S.list.map((i) => i.url)); Services.prefs.clearUserPref('velm.tidy.at'); return out`, [home]);
      assert.deepEqual([r.two, r.range, r.none], [2, 2, 0]); assert.deepEqual(r.group, [3, true, false, 0]); assert.deepEqual(r.shelf.slice(0, 4), [1, 'Поездка', 3, 2]); assert.match(r.shelf[4], /Группа на полке/); assert.deepEqual(r.back, [0, 'Поездка', 3, true]);
      assert.deepEqual(r.login, ['2', 0, true]); assert.match(r.tidy, /вкладок: 5/); assert.deepEqual(r.tidied.slice(0, 2), [5, 5]); assert.equal(r.once, false);
    });
    await step('Ctrl+Tab по недавним; карточка вкладки с картинкой', async () => {
      const r = await run(`const out = {}, W = velm.parts.main.win, up = (w = window) => w.dispatchEvent(new w.KeyboardEvent('keyup', { key: 'Control', code: 'ControlLeft', bubbles: true })), tab = (mods = {}) => key('', 'Tab', { ctrlKey: true, ...mods }, 'Tab'), title = () => gBrowser.selectedTab.label;
        velm.looks = true; const mouse = (x, y) => window.synthesizeMouseEvent('mousemove', x, y, { button: 0, buttons: 0, clickCount: 0, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true }); cmd('layout', 'side'); while (gBrowser.tabs.length > 1) gBrowser.removeTab(gBrowser.tabs[1]); for (const n of ['one', 'two', 'three']) { cmd('visit', { url: args[0] + '/' + n, fresh: true }); await until(() => title() === 'Страница ' + n, n); await wait(150); }
        const [, one, two, three] = gBrowser.tabs; gBrowser.selectedTab = one; await wait(150); gBrowser.selectedTab = three; await wait(200); tab(); up(); await wait(150); out.quick = [title(), !!velm.popup]; tab(); up(); await wait(150); out.back = title();
        tab(); await until(() => velm.popup?.kind === 'flip', 'карточки'); await until(() => $$('overlay', '.flip .page[src]').length >= 3, 'картинки'); out.cards = [$$('overlay', '.flip button').length, [...$$('overlay', '.flip button')].findIndex((b) => b.getAttribute('aria-selected') === 'true')]; key('overlay', 'Tab', { ctrlKey: true }, 'Tab'); await wait(80); out.at = [...$$('overlay', '.flip button')].findIndex((b) => b.getAttribute('aria-selected') === 'true'); up(velm.parts.overlay.win); await wait(500); out.held = [title(), !!velm.popup]; tab(); await until(() => velm.popup?.kind === 'flip', 'снова'); key('overlay', 'Escape', { ctrlKey: true }); await wait(400); up(); await wait(100); out.esc = [title(), !!velm.popup];
        const over = async (sel, el) => { const r0 = el.getBoundingClientRect(), m = velm.parts.main.el.getBoundingClientRect(); mouse(m.x + r0.x + 30, m.y + r0.y + 14); await wait(30); mouse(m.x + r0.x + 32, m.y + r0.y + 15); await until(() => velm.parts.side?.el.hasAttribute('hint') && !$('side', '.hint').hidden, 'карточка ' + sel); await until(() => $('side', '.hint img').src.startsWith('data:image/jpeg'), 'картинка ' + sel); await wait(300); const c = $('side', '.hint').getBoundingClientRect(), f = velm.parts.side.el.getBoundingClientRect(), e = el.getBoundingClientRect(); const o = [$('side', '.hint b').textContent, f.x + c.x > e.right - 3 || f.y + c.y > e.bottom - 3, f.x + c.right <= innerWidth]; mouse(600, 500); await wait(30); mouse(602, 500); await until(() => !velm.parts.side.el.hasAttribute('hint'), 'ушла'); return o; };
        const id = () => $$('main', 'aside .tab')[3]; out.side = await over('сбоку', id().querySelector('.open')); cmd('layout', 'top'); await wait(900); out.top = await over('сверху', $$('main', '.tabs-top .tab')[2].querySelector('.open')); cmd('layout', 'side'); delete velm.looks; await wait(600); return out`, [home]);
      assert.deepEqual(r.quick, ['Страница one', false]); assert.equal(r.back, 'Страница three'); assert.deepEqual(r.cards, [4, 1]); assert.equal(r.at, 2); assert.deepEqual(r.held, ['Страница two', false]); assert.deepEqual(r.esc, ['Страница two', false]); assert.deepEqual(r.side, ['Страница three', true, true]); assert.deepEqual(r.top.slice(1), [true, true]);
    });
    await step('расширение под рукой, сайт отдельным окном, батарея, что нового', async () => {
      const r = await run(`const out = {}, { AddonManager } = ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs'), dir = Services.dirsvc.get('TmpD', Ci.nsIFile); cmd('layout', 'side');
        const file = dir.clone(); file.append('velm-pin-' + Date.now()); file.create(1, 0o755); await IOUtils.writeUTF8(PathUtils.join(file.path, 'manifest.json'), JSON.stringify({ manifest_version: 2, name: 'Проба', version: '1', browser_specific_settings: { gecko: { id: 'pin@velm.test' } }, browser_action: { default_popup: 'p.html' } })); await IOUtils.writeUTF8(PathUtils.join(file.path, 'p.html'), '<body style="width:200px;height:90px">Окно');
        const addon = await AddonManager.installTemporaryAddon(file); try { cmd('popup', 'addons'); await until(() => $('overlay', '.addon .keep'), 'булавка'); $('overlay', '.addon .keep').click(); await until(() => $('main', '.pins .pinned'), 'кнопка'); out.pin = [Services.prefs.getStringPref('velm.pins'), $('overlay', '.addon .keep').getAttribute('aria-pressed')]; cmd('closePopup'); await wait(400);
          const b = $('main', '.pins .pinned'), at = b.getBoundingClientRect(); b.click(); const panel = document.getElementById('customizationui-widget-panel'); await until(() => document.querySelector('panel[viewId], #customizationui-widget-panel')?.state === 'open', 'окно расширения'); const p = document.querySelector('#customizationui-widget-panel').getBoundingClientRect(), a = document.getElementById('unified-extensions-button').getBoundingClientRect(); out.under = Math.abs(a.x + a.width / 2 - (at.x + at.width / 2)) < 3; document.querySelector('#customizationui-widget-panel').hidePopup(); cmd('pinAddon', 'pin@velm.test'); await until(() => !$('main', '.pins .pinned'), 'откреплено');
        } finally { await addon.uninstall(); await IOUtils.remove(file.path, { recursive: true }); Services.prefs.clearUserPref('velm.pins'); }
        cmd('visit', { url: args[0] + '/one', fresh: true }); await until(() => gBrowser.selectedTab.label === 'Страница one', 'страница'); await gBrowser.selectedBrowser.browsingContext.currentWindowGlobal; const n = gBrowser.tabs.length, tab = gBrowser.selectedTab, r0 = $$('main', 'aside .tab').find((t) => t.classList.contains('on')).getBoundingClientRect();
        const row = $$('main', 'aside .tab').find((t) => t.classList.contains('on')); row.dispatchEvent(new velm.parts.main.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, screenX: window.mozInnerScreenX + 40, screenY: window.mozInnerScreenY + 80 })); await until(() => document.getElementById('velm-tab-menu')?.state === 'open', 'меню'); const menu = document.getElementById('velm-tab-menu'); const line = [...menu.children].find((i) => i.label === 'Открыть отдельным окном'); const had = new Set(Services.wm.getEnumerator('navigator:browser')); line.doCommand(); menu.hidePopup();
        const mine = () => [...Services.wm.getEnumerator('navigator:browser')].find((w) => !had.has(w) && w.gBrowser?.selectedTab?.label === 'Страница one' && w.velm?.parts?.main?.win?.document.querySelector('#address')?.textContent); await until(mine, 'своё окно'); await wait(500); const win = mine(); const d = win.velm.parts.main.win.document; out.apart = [win.velm.single, win.gBrowser.tabs.length, gBrowser.tabs.length - n, d.querySelector('aside').getClientRects().length, d.querySelector('#address').textContent.startsWith('127.0.0.1') || d.querySelector('#address').textContent.startsWith('localhost')]; win.close(); await wait(300);
        const { VelmRest } = ChromeUtils.importESModule(velm.BASE + 'VelmRest.sys.mjs'); velm.battery = { charging: false, level: .2 }; velm.weighPower(); out.low = VelmRest.low; velm.battery.charging = true; velm.weighPower(); out.fed = VelmRest.low; velm.battery.charging = false; Services.prefs.setBoolPref('velm.saver', false); out.off = VelmRest.low; Services.prefs.clearUserPref('velm.saver'); out.on = VelmRest.low; delete velm.battery; velm.weighPower(); 
        cmd('popup', 'news'); await until(() => !$('overlay', '.news').hidden, 'новое'); await wait(500); out.news = [$$('overlay', '.news li').length, !!$('overlay', '.news p').textContent]; $('overlay', '.news .fine').click(); await until(() => !velm.popup, 'закрылось'); return out`, [home]);
      assert.deepEqual(r.pin, ['pin@velm.test', 'true']); assert.equal(r.under, true); assert.deepEqual(r.apart, [true, 1, -1, 0, true]); assert.deepEqual([r.low, r.fed, r.off, r.on], [true, false, false, true]); assert.deepEqual(r.news, [3, true]);
    });
    await step('Росток, брошенный посреди сценки, летит один', async () => {
      const r = await run(`cmd('layout', 'side'); if (!$('main', '.pane.start')) cmd('new'); await until(() => $('main', '.pane.start .pet'), 'сидит'); await wait(2500); const p = velm.parts.main.win.VelmPet, M = (t, x, y, b = 0) => window.synthesizeMouseEvent(t, x, y, { button: 0, buttons: b, clickCount: t === 'mousemove' ? 0 : 1, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true });
        const left = () => [$$('main', '.pet-bits > *').length, $('main', '.pet-sky svg').children.length, ...['ball', 'splat', 'spark', 'wing'].map((k) => Math.round(p.at(k) * 10) / 10)], out = []; p.dress(true);
        for (const [act, ms] of [['snow', 900], ['cheer', 1300]]) { p.change('sit'); await wait(1200); p.act(act); await wait(ms); const had = left(), r = $('main', '.pet .pet-b').getBoundingClientRect(), f = velm.parts.main.el.getBoundingClientRect(), x = f.x + r.x + r.width / 2, y = f.y + r.y + r.height / 2; M('mousemove', x, y); await wait(30); M('mousedown', x, y, 1); for (let i = 1; i <= 6; i++) { M('mousemove', x - i * 10, y - i * 18, 1); await wait(12); } M('mouseup', x - 60, y - 110); await wait(550); out.push([had[0] + had[1] > 0, left().every((n) => !n) || left().join()]); await until(() => p.at('y') === 0, 'дома', 12000); await wait(500); }
        p.dress(false); out.push(Math.abs(p.at('y')) < 1); return out`);
      assert.deepEqual(r, [[true, true], [true, true], true], JSON.stringify(r));
    });
    await step('любой цвет: полоска с точкой, градиент подбирается сам', async () => {
      const r = await run(`const out = {}, o = (s) => $('overlay', s), W = velm.parts.overlay.win, main = part('main').documentElement;
        cmd('set', { key: 'theme', value: 'light' }); cmd('set', { key: 'accentLight', value: 'peach' }); cmd('popup', 'library:settings/look'); await until(() => o('.only-light .hue')?.offsetWidth); await wait(700); const strip = o('.only-light .hue');
        out.ready = [strip.value, main.classList.contains('mixed'), main.style.getPropertyValue('--h2')].join(); out.dark = !o('.hues.only-dark').offsetWidth;
        const b = strip.getBoundingClientRect(), f = velm.parts.overlay.el.getBoundingClientRect(), y = f.y + b.y + b.height / 2, at = (k) => f.x + b.x + b.width * k, M = (t, x, down) => window.synthesizeMouseEvent(t, x, y, { button: 0, buttons: down, clickCount: t === 'mousemove' ? 0 : 1, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true });
        M('mousemove', at(.055), 0); M('mousedown', at(.055), 1); for (let k = .1; k <= .7; k += .05) { M('mousemove', at(k), 1); await wait(20); } M('mouseup', at(.7), 0); await wait(700);
        const h = +strip.value; out.moved = h > 235 && h < 268; out.kept = Services.prefs.getStringPref('velm.accent.light') === 'h' + h; out.window = Math.round(((+main.style.getPropertyValue('--h') % 360) + 360) % 360) === h; out.pair = Math.round(+main.style.getPropertyValue('--h2') - +main.style.getPropertyValue('--h'));
        out.none = !o('.only-light .swatches [aria-checked=true]'); cmd('set', { key: 'accentLight', value: 'h360' }); cmd('set', { key: 'accentLight', value: 'x' }); await wait(200); out.safe = Services.prefs.getStringPref('velm.accent.light') === 'h' + h;
        o('.only-light .sw-auto').click(); await wait(500); out.site = !main.classList.contains('mixed'); cmd('closePopup'); await wait(400); return out`);
      assert.deepEqual(r, { ready: '20,true,-18', dark: true, moved: true, kept: true, window: true, pair: 48, none: true, safe: true, site: true }, JSON.stringify(r));
    });
    await step('после закладок и истории остальные карточки живы', async () => {
      await open(home + '/one');
      const r = await run(`const out = []; for (const name of ['bookmarks', 'history', 'downloads', 'later']) { cmd('popup', 'library:' + name); await wait(500); cmd('closePopup'); await wait(400); cmd('popup', 'guard'); await wait(500); out.push(!$('overlay', '#site').hidden && !!$('overlay', '#safe span').textContent); cmd('closePopup'); await wait(400); } return out`);
      assert.deepEqual(r, [true, true, true, true]);
    });
    await step('чтение, чёрточки и большие буквы в поиске, жест от края', async () => {
      await open(home + '/article1'); await open(home + '/article2');
      const r = await run(`const out = {}, raw = () => gBrowser.selectedBrowser.currentURI.spec, title = (t) => until(() => gBrowser.selectedTab.label === t, t), page = () => document.getElementById(gBrowser.selectedTab.linkedPanel).querySelector('.browserContainer'), S = gHistorySwipeAnimation;
        await until(() => !$('main', '.url .read').hidden, 'кнопка чтения'); cmd('reader'); await until(() => raw().startsWith('about:reader') && $('main', '.url .read').getAttribute('aria-pressed') === 'true', 'чтение'); await wait(700); out.host = $('main', '#address').textContent; cmd('reader'); await until(() => raw().startsWith('http'), 'обычная страница'); await wait(700);
        cmd('openFind'); await wait(400); const f = $('island', '#seek'), hits = () => $('island', '#hits').textContent; f.value = 'Город'; f.oninput(); await until(() => /161/.test(hits()), 'все'); await until(() => document.querySelectorAll('.velm-marks i').length > 10, 'чёрточки'); out.now = document.querySelectorAll('.velm-marks i[now]').length; $('island', '.exact').click(); await until(() => /80/.test(hits()), 'большие буквы'); $('island', '.exact').click(); await until(() => /161/.test(hits()), 'снова все'); cmd('closeFind'); await wait(300); out.left = document.querySelectorAll('.velm-marks').length;
        S.startAnimation(); S.updateAnimation({ delta: .1 }); out.moved = parseFloat(page().style.translate) > 20; S.stopAnimation(); await wait(600); out.stays = [gBrowser.selectedTab.label, page().style.translate, document.querySelectorAll('.velm-swipe, [velm-slide]').length];
        S.startAnimation(); S.updateAnimation({ delta: .26 }); gGestureSupport.onSwipe({ direction: 4, DIRECTION_LEFT: 4, DIRECTION_RIGHT: 8 }); S.stopAnimation(); await title('Статья 1'); await wait(800);
        const box = page().getBoundingClientRect(), send = (type, x, y) => { const target = gBrowser.selectedBrowser, touch = { clientX: x, clientY: y }, e = new Event(type, { bubbles: true, cancelable: true }); e.touches = type === 'touchend' ? [] : [touch]; target.dispatchEvent(e); return e.defaultPrevented; }, y = box.y + 200;
        send('touchstart', box.right - 300, y); out.middle = send('touchmove', box.right - 420, y); send('touchend', box.right - 420, y); send('touchstart', box.right - 6, y); out.down = send('touchmove', box.right - 8, y + 60); send('touchend', box.right - 8, y + 60);
        send('touchstart', box.right - 6, y); for (let i = 1; i < 10; i++) { send('touchmove', box.right - 6 - i * 16, y); await wait(16); } out.finger = parseFloat(page().style.translate) < -90; send('touchend', box.right - 150, y); await title('Статья 2'); await wait(800); out.clean = [page().style.translate, document.querySelectorAll('.velm-swipe, [velm-slide]').length]; return out`);
      assert.match(r.host, /^127/); assert.equal(r.now, 1); assert.equal(r.left, 0); assert.ok(r.moved); assert.deepEqual(r.stays, ['Статья 2', '', 0]); assert.deepEqual([r.middle, r.down, r.finger], [false, false, true]); assert.deepEqual(r.clean, ['', 0]);
    });
    await step('музыка: следующая песня; видео предлагает пойти следом', async () => {
      await open(home + '/songs'); await page('document.querySelector("#a").play(); const v = document.querySelector("#v"); v.onloadedmetadata = () => v.play(); if (v.videoWidth) v.play()');
      const r = await run(`Services.prefs.clearUserPref('velm.floats'); await until(() => gBrowser.selectedTab.soundPlaying, 'звук'); const song = gBrowser.selectedTab, out = {}, float = () => [...$$('island', '.drip[data-kind=float]')].find((d) => !d.sinking); await wait(500); cmd('new'); await until(() => $$('island', '.drip[data-kind=media]').length, 'капля'); await until(() => !$('island', '[data-act=next]').hidden, 'следующая');
        $('island', '[data-act=next]').click(); await until(() => song.label === 'Песня 2', 'вторая'); $('island', '[data-act=prev]').click(); await until(() => song.label === 'Песня 1', 'первая'); const known = () => Services.prefs.getStringPref('velm.floats'), host = '127.0.0.1:' + new URL(song.linkedBrowser.currentURI.spec).port;
        out.asked = !!float(); if (out.asked) { float().querySelector('[data-act=hide]').click(); await wait(800); out.no = JSON.parse(known()); const other = gBrowser.selectedTab; gBrowser.selectedTab = song; await wait(500); gBrowser.selectedTab = other; await wait(700); out.again = !!float(); } gBrowser.removeTab(song); Services.prefs.clearUserPref('velm.floats'); return out`);
      assert.ok(r.asked, 'не спросил о видео'); assert.deepEqual(Object.values(r.no), [false]); assert.equal(r.again, false);
    });
    await step('страница ошибки', async () => {
      await run(`cmd('visit', { url: 'http://127.0.0.1:9191/' }); await until(() => gBrowser.selectedBrowser.documentURI?.spec.startsWith('about:neterror'), 'страница ошибки'); await wait(900);`); shot('shell-error');
      const text = await page('const c = document.querySelector("net-error-card"); return c?.shadowRoot ? [...c.shadowRoot.querySelectorAll("h1,h2,h3,p,li,button,moz-button,a")].map((e) => e.innerText || e.label || "").join(" ") : document.body.innerText'); assert.ok(/[а-яё]{4}/i.test(text), text.slice(0, 200)); assert.ok(!/firefox|mozilla/i.test(text), text.slice(0, 400));
      // It counts down, and opens the site by itself as soon as it answers.
      const seen = () => page('const b = document.querySelector(".velm-box"); return b ? [b.querySelector("h1").textContent, b.querySelector(".velm-sign b").textContent, getComputedStyle(document.querySelector("net-error-card")).display] : null');
      assert.ok(await page('const s = document.querySelector(".velm-seat .rostok"), b = document.querySelector(".velm-seat .main"); return !!s && Math.abs(s.getBoundingClientRect().bottom - b.getBoundingClientRect().top) < 1'), 'Росток не на кнопке');
      const a = await seen(); assert.match(a[0], /^Ждём ответа от 127/); assert.ok(Number(a[1]) > 0 && Number(a[1]) <= 8, a[1]); assert.equal(a[2], 'none');
      let asked = 0; const late = http.createServer((q, s) => { asked++; s.setHeader('content-type', 'text/html'); s.end('<title>came</title><form method="post" action="http://127.0.0.1:9192/"><input name="a" value="1"></form>'); });
      await new Promise((done) => late.listen(9191, '127.0.0.1', done));
      try { await run(`for (let i = 0; i < 130 && gBrowser.selectedBrowser.contentTitle !== 'came'; i++) await wait(100); if (gBrowser.selectedBrowser.contentTitle !== 'came') throw new Error('не открылся сам')`); } finally { late.close(); late.closeAllConnections(); }
      // A form which was being sent is not sent again without the person.
      await page('document.querySelector("form").submit()'); await run(`await until(() => gBrowser.selectedBrowser.documentURI?.spec.startsWith('about:neterror'), 'форма не ушла'); await wait(900)`);
      const f = await seen(); assert.match(f[0], /не отвечает$/); assert.equal(f[1], '');
      return text.replace(/\s+/g, ' ').slice(0, 160);
    });
    await step('перенос закладок', async () => {
      const fake = path.join(profile, 'fake'), dir = path.join(fake, 'Google', 'Chrome', 'User Data', 'Default');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'Bookmarks'), JSON.stringify({ roots: { bookmark_bar: { children: [{ type: 'url', url: 'https://a.test/', name: 'А' }, { type: 'folder', name: 'Папка', children: [{ type: 'url', url: 'https://b.test/', name: 'Б' }, { type: 'url', url: 'javascript:1', name: 'нет' }] }] } } }));
      const r = await run(`Services.env.set('LOCALAPPDATA', args[0]); Services.env.set('APPDATA', args[0]); cmd('popup', 'library:import'); await until(() => $$('overlay', '#list .row').length, 'найденный браузер'); await wait(400); return $$('overlay', '#list .row').map((x) => x.innerText.replace(/\\s+/g, ' '))`, [fake]);
      shot('shell-import'); assert.equal(r.length, 1); assert.match(r[0], /Google Chrome.*2/);
      const got = await run(`$('overlay', '#list .row .go').click(); await wait(1200); const a = await PlacesUtils.bookmarks.fetch({ url: 'https://a.test/' }), b = await PlacesUtils.bookmarks.fetch({ url: 'https://b.test/' }), f = b && await PlacesUtils.bookmarks.fetch(b.parentGuid); const out = [a?.title, b?.title, f?.title, $('overlay', '#list').innerText.replace(/\\s+/g, ' ')]; cmd('closePopup'); await wait(300); return out`);
      assert.deepEqual(got.slice(0, 3), ['А', 'Б', 'Папка']); return got[3];
    });
    await step('форма отзыва: без адреса её нет, с адресом уходит только написанное', async () => {
      const got = []; let code = 500;
      const server = http.createServer((q, r) => { let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => { got.push([q.headers.cookie, Object.fromEntries(new URLSearchParams(b))]); r.statusCode = code; r.end('ok'); }); });
      await new Promise((done) => server.listen(0, '127.0.0.1', done));
      try {
        const real = await run(`const d = Services.prefs.getDefaultBranch('velm.feedback.'), was = ['url', 'fields'].map((n) => d.getStringPref(n, '')); d.setStringPref('url', ''); velm.push(); await wait(300); return was`); // nothing of the checks goes to the real form
        const none = await run(`cmd('popup', 'library:settings/velm'); await wait(500); const w = $('overlay', '#settings .talk').offsetWidth; cmd('closePopup'); await wait(400); return w`);
        const kept = await run(`const d = Services.prefs.getDefaultBranch('velm.feedback.'); d.setStringPref('url', args[0]); d.setStringPref('fields', 'a,b,c,d'); cmd('popup', 'feedback'); await until(() => !$('overlay', '.feedback').hidden); await wait(600);
          const t = $('overlay', '#say'); t.value = 'Привет & <b>'; t.dispatchEvent(new (t.ownerDocument.defaultView.Event)('input')); $('overlay', '[data-kind="Ошибка"]').click(); $('overlay', '#send-say').click(); await until(() => /Не отправилось/.test($('overlay', '#goes').textContent), 'ответ о сбое'); return t.value`, ['http://127.0.0.1:' + server.address().port + '/']);
        shot('shell-feedback'); code = 200;
        await run(`$('overlay', '#send-say').click(); await until(() => !$('overlay', '.thanks').hidden, 'спасибо'); await until(() => !velm.popup, 'карточка закрылась'); const d = Services.prefs.getDefaultBranch('velm.feedback.'); d.setStringPref('url', args[0]); d.setStringPref('fields', args[1]); velm.push(); await wait(300)`, real);
        assert.equal(none, 0); assert.equal(kept, 'Привет & <b>'); assert.equal(got.length, 2);
        assert.deepEqual([got[1][0], got[1][1].a, got[1][1].b, got[1][1].c], [undefined, 'Ошибка', 'Привет & <b>', '']); assert.match(got[1][1].d, /^Velm [\d.]+.*Windows/);
      } finally { server.close(); }
    });
    await step('экран приветствия: выбор сразу действует, закладки переносятся', async () => {
      const fake = path.join(profile, 'fake2'), dir = path.join(fake, 'Google', 'Chrome', 'User Data', 'Default');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'Bookmarks'), JSON.stringify({ roots: { bookmark_bar: { children: [{ type: 'url', url: 'https://c.test/', name: 'В' }] } } }));
      const r = await run(`Services.env.set('LOCALAPPDATA', args[0]); Services.env.set('APPDATA', args[0]); const was = Services.prefs.getStringPref('velm.layout'), card = () => $('overlay', '.welcome'), next = () => $('overlay', '#next-step').click();
        cmd('new'); await wait(500); cmd('popup', 'welcome'); await until(() => !card().hidden); await wait(700);
        $('overlay', '.backdrop').dispatchEvent(new velm.parts.overlay.win.MouseEvent('mousedown', { bubbles: true })); await wait(300); const stays = velm.popup?.kind;
        next(); await wait(500); $('overlay', '.welcome [data-value=top]').click(); await wait(500); const layout = Services.prefs.getStringPref('velm.layout');
        next(); await until(() => $('overlay', '#welcome-marks .go'), 'браузер в приветствии'); $('overlay', '#welcome-marks .go').click(); await wait(1000);
        const mark = (await PlacesUtils.bookmarks.fetch({ url: 'https://c.test/' }))?.title, text = $('overlay', '#welcome-marks').innerText.replace(/\\s+/g, ' ');
        next(); await wait(700); Services.prefs.setStringPref('velm.layout', was); await wait(400); return { stays, layout, mark, text, gone: card().hidden, start: !part('main').body.classList.contains('passing') }`, [fake]);
      assert.deepEqual({ ...r, text: '' }, { stays: 'welcome', layout: 'top', mark: 'В', text: '', gone: true, start: true }); assert.match(r.text, /Google Chrome.*1/); return r.text;
    });
    await step('затемнение сайтов', async () => {
      await open(home + '/dark');
      const look = () => page('return getComputedStyle(document.documentElement).filter');
      await run(`cmd('set', { key: 'dark', value: true }); await wait(500);`); const on = await look(); shot('shell-dark-site');
      await run(`cmd('set', { key: 'dark', value: false }); await wait(500);`); const off = await look();
      assert.match(on, /invert/); assert.equal(off, 'none');
    });
    await step('плавность', async () => {
      await velm.send('WebDriver:SetTimeouts', { script: 60000 });
      await open(home + '/long');
      await run(`await until(() => velm.parts.overlay.win.performance.now() > 1600 && !velm.parts.overlay.el.hasAttribute("warm"), "карточки готовы"); await wait(300)`); // in the first two seconds the cards are still being drawn in advance, a menu opened then may stumble once
      const r = await run(`const out = [], measure = async (name, p, ms, act) => {
          const w = velm.parts[p].win, times = []; let on = true, acted = 0, moving = 0, began = -1; const frame = (t) => { times.push(t); if (acted && moving < 1) { moving = part(p).getAnimations().filter((a) => a.playState === 'running').length + part(p).querySelectorAll('.card[style*=scale], .card[style*=height]').length; /* cards are moved by ui.js itself */ if (moving) began = Math.round(w.performance.now() - acted); } if (on) w.requestAnimationFrame(frame); };
          w.requestAnimationFrame(frame); await wait(120); const from = w.performance.now(); acted = w.performance.now(); act(); await wait(ms + 70); on = false;
          const mine = times.filter((t) => t >= from - 20), gaps = mine.slice(1).map((t, i) => t - mine[i]); out.push([name, moving, mine.length, Math.round(Math.max(...gaps)), gaps.filter((g) => g > 34).length, began]); await wait(250); };
        const twice = async (...a) => { await measure(...a); };
        for (const round of [1, 2]) {
          await measure('меню ' + round, 'overlay', 500, () => cmd('popup', 'menu')); await measure('меню прочь ' + round, 'overlay', 250, () => cmd('closePopup'));
          await measure('настройки ' + round, 'overlay', 500, () => cmd('popup', 'library:settings')); cmd('closePopup'); await wait(400);
          await measure('приложения ' + round, 'overlay', 500, () => cmd('popup', 'apps')); cmd('closePopup'); await wait(400);
          await measure('поиск ' + round, 'overlay', 500, () => cmd('popup', 'palette')); cmd('closePopup'); await wait(400);
          await measure('новая вкладка ' + round, 'main', 700, () => cmd('new')); await measure('закрыть вкладку ' + round, 'main', 600, () => cmd('close', $$('main', '.tab.on').find((x) => x.offsetWidth).dataset.id));
          await measure('капля ' + round, 'island', 900, () => cmd('timer', 90)); await until(() => !$('island', '.drip').matches('.open'), 'сжалась'); await wait(600); await measure('капля открывается ' + round, 'island', 500, () => $('island', '.drip').dispatchEvent(new (velm.parts.island.win.PointerEvent)('pointerenter')));
          await measure('капля прочь ' + round, 'island', 450, () => cmd('live', { kind: 'timer', act: 'stop' })); await wait(300);
          await measure('без панелей ' + round, 'island', 700, () => cmd('layout', 'none')); await wait(300); cmd('layout', 'side'); await wait(600);
        } return out`);
      for (const [name, moving, frames, worst, late, began] of r) console.log('    ' + name + ': движений ' + moving + ', кадров ' + frames + ', худший ' + worst + ' мс, опозданий ' + late + ', началось через ' + began + ' мс');
      assert.ok(r[0][3] < 70, 'первое меню: ' + r[0][3]); const second = r.filter(([n]) => n.endsWith('2')); assert.ok(second.every(([, m]) => m > 0), 'без движения: ' + second.filter(([, m]) => !m).map(([n]) => n)); assert.ok(second.every(([, , , w]) => w < 70), 'рывки: ' + second.filter(([, , , w]) => w >= 70).map(([n, , , w]) => n + ' ' + w));
    });
    await step('новая версия видна: капля, точка на меню, сообщение после обновления', async () => {
      const r = await run(`const { VelmUpdate: X } = ChromeUtils.importESModule(velm.BASE + 'VelmUpdate.sys.mjs'), was = Object.getOwnPropertyDescriptor(X, 'state'), be = (s) => { Object.defineProperty(X, 'state', { value: s, configurable: true }); Services.obs.notifyObservers(null, X.TOPIC); }, drop = () => $('island', '[data-kind=update]'), dot = () => part('main').body.classList.contains('renew');
        const out = {}; try { be({ state: 'ready', version: '0.1 beta 99', done: 1 }); await until(drop, 'капля'); await wait(1300); const d = drop().getBoundingClientRect(); out.ready = [drop().innerText.includes('0.1 beta 99'), d.x >= 0 && d.right <= velm.parts.island.win.innerWidth, dot()];
        $('island', '[data-kind=update] [data-act=hide]').click(); await until(() => !drop(), 'ушла'); be({ state: 'ready', version: '0.1 beta 99', done: 1 }); await wait(400); out.again = !!drop();
        be({ state: '', version: '', fresh: '0.1 beta 99' }); await until(drop, 'обновлён'); out.fresh = [!$('island', '[data-act=install]'), dot()]; $('island', '[data-kind=update] [data-act=open]').click(); await until(() => velm.popup?.kind === 'news' && !drop(), 'что нового'); cmd('closePopup');
        } finally { Object.defineProperty(X, 'state', was); Services.obs.notifyObservers(null, X.TOPIC); } await wait(500); return out`);
      assert.deepEqual(r, { ready: [true, true, true], again: false, fresh: [true, false] });
    });
    await step('тёмная тема и цвет', async () => {
      const r = await run(`cmd('set', { key: 'theme', value: 'dark' }); cmd('set', { key: 'accentDark', value: 'lavender' }); cmd('new'); await wait(1300); return [velm.parts.main.win.matchMedia('(prefers-color-scheme:dark)').matches, getComputedStyle(part('main').documentElement).getPropertyValue('--h').trim(), getComputedStyle(document.documentElement).getPropertyValue('--velm-h').trim()]`);
      shot('shell-start-dark'); assert.deepEqual(r, [true, '262', '262']);
      await run(`cmd('set', { key: 'theme', value: 'light' }); gBrowser.removeCurrentTab({ animate: false }); await wait(400);`);
    });
    await step('закладки и история', async () => {
      await open(home + '/past'); await open(home + '/mark');
      const r = await run(`key('', 'KeyD', { ctrlKey: true }); await wait(900); cmd('popup', 'library:bookmarks'); await until(() => $$('overlay', '#list .row').length); const marks = $$('overlay', '#list .title').map((t) => t.textContent);
        $('overlay', '[data-section=history]').click(); await until(() => $('overlay', '#list .row.fold')); const site = $('overlay', '#list .row.fold .go'); if (site.getAttribute('aria-expanded') !== 'true') site.click(); await until(() => $$('overlay', '#list .row').length > 1); await wait(400); return { marks, past: $$('overlay', '#list .title').map((t) => t.textContent) }`);
      shot('shell-history-light'); assert.ok(r.marks.includes('Страница mark'), r.marks.join()); assert.ok(r.past.includes('Страница mark'), r.past.join());
      await run(`cmd('closePopup'); await wait(300); key('', 'KeyD', { ctrlKey: true }); await wait(700); const n = await PlacesUtils.bookmarks.fetch({ url: url() }); if (n) throw new Error('закладка осталась');`);
    });
    await step('загрузка', async () => {
      await open(home + '/files');
      const r = await run(`load = gBrowser.selectedBrowser; cmd('go', args[0]); await until(() => $$('island', '.drip').some((d) => d.dataset.kind === 'download' && d.classList.contains('ready')), 'капля готового файла'); await wait(600); return [$('island', '.drip .text span').textContent, $('main', '.loads').hidden && !!$('main', '.quick-side [data-quick=downloads]'), url()]`, [home + '/file.bin']);
      const l = await run(`cmd('popup', 'library:downloads'); await wait(700); const out = [$('overlay', '#list h3').textContent, $('overlay', '.load .open-it').textContent, $('overlay', '#open-folder').offsetWidth > 0]; cmd('closePopup'); await wait(300); return out`); assert.deepEqual(l, ['Сегодня', 'Открыть', true]);
      shot('shell-download-light'); assert.equal(r[0], 'проба.bin'); assert.ok(r[1]); assert.match(r[2], /files$/); assert.deepEqual(fs.readdirSync(loads), ['проба.bin']);
      await run(`cmd('popup', 'library:downloads'); await until(() => $$('overlay', '#list .row').length === 1); const id = 1; $('overlay', '#list .ic.x').click(); await until(() => !$$('overlay', '#list .row').length); cmd('closePopup'); await wait(500);`);
    });
    await step('приложения: свой сайт, чужие адреса, уборка', async () => {
      const r = await run(`cmd('popup', 'apps'); await wait(700); const out = { rows: $$('overlay', '.apps .fav').map((d) => d.children.length) }, mine = () => $$('overlay', '.mine .app:not(.act)').map((b) => b.lastChild.textContent), before = $$('overlay', '.mine .app').length;
        for (const bad of ['javascript:alert(1)', 'file:///C:/', 'about:config', 'просто слова', 'http://user:pass@bank.example/']) { cmd('addApp', bad); await wait(60); } out.bad = mine();
        cmd('addApp', 'example.com/music'); await until(() => mine().length == 1, 'сайт добавился'); cmd('addApp', 'https://example.com/music'); await wait(300); out.mine = mine(); out.pref = JSON.parse(Services.prefs.getStringPref('velm.apps'))[0].url;
        $('overlay', '.apps .fav .act').click(); await wait(450); out.rest = $('overlay', '.g-apps .rest').offsetHeight > 0; $('overlay', '#edit').click(); await wait(450); $('overlay', '.mine .app').click(); await until(() => !mine().length, 'сайт убран'); out.stays = velm.popup?.kind;
        cmd('closePopup'); await wait(400); cmd('set', { key: 'google', value: false }); cmd('set', { key: 'ai', value: false }); await wait(300); out.gone = !$('main', '[data-value=apps]').offsetWidth; cmd('set', { key: 'google', value: true }); cmd('set', { key: 'ai', value: true }); await wait(200); return out`);
      assert.deepEqual(r, { rows: [8, 8], bad: [], mine: ['example.com'], pref: 'https://example.com/music', rest: true, stays: 'apps', gone: true });
    });
    await step('эквалайзер: мышь, клавиши, ровная кривая', async () => {
      const r = await run(`cmd('popup', 'equal'); await wait(800); const W = velm.parts.overlay.win, f = velm.parts.overlay.el.getBoundingClientRect(), I = $$('overlay', '.band input'), box = I[1].getBoundingClientRect(), x = f.x + box.x + box.width / 2, y = f.y + box.y, out = {}, now = () => Services.prefs.getStringPref('velm.equal', '');
        const go = (type, dy, buttons) => window.synthesizeMouseEvent(type, x, y + dy, { button: 0, buttons, clickCount: type == 'mousemove' ? 0 : 1, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true });
        go('mousemove', 74, 0); go('mousedown', 74, 1); const gap = []; for (let dy = 74; dy >= 42; dy -= 4) { go('mousemove', dy, 1); await wait(25); const k = $$('overlay', '.band i')[1].getBoundingClientRect(); gap.push(Math.abs(k.y + k.height / 2 - box.y - dy)); } go('mouseup', 42, 0); await wait(350);
        out.follows = Math.max(...gap); out.dragged = now(); I[1].focus(); for (const key of ['ArrowUp', 'ArrowUp', 'PageDown']) I[1].dispatchEvent(new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); await wait(150); out.keys = now();
        [12, 12, -12, 5, 12].forEach((v, i) => { I[i].value = v; I[i].dispatchEvent(new W.Event('input', { bubbles: true })); }); await wait(150); const line = $('overlay', '.wave .line'), L = line.getTotalLength(), ys = Array.from({ length: 200 }, (_, i) => line.getPointAtLength(L * i / 199).y); out.low = Math.min(...ys); out.high = Math.max(...ys);
        $('overlay', '#flat').click(); await wait(600); out.flat = now(); cmd('closePopup'); await wait(300); return out`);
      assert.ok(r.follows < 6, 'точка отстаёт от мыши на ' + r.follows); assert.equal(r.dragged, '0,6,0,0,0'); assert.equal(r.keys, '0,5,0,0,0'); assert.ok(r.low >= 9.9 && r.high <= 138.1, 'кривая выше точек: ' + r.low + ' ' + r.high); assert.equal(r.flat, '');
    });
    await step('без панелей: точки в углу, число вкладок, поиск вкладки', async () => {
      const r = await run(`for (let i = 0; i < 9; i++) cmd('visit', { url: args[0] + '/' + (i % 2 ? 'one' : 'two') + '?' + i, fresh: true }); await wait(900); cmd('layout', 'none'); await wait(1300); const c = velm.parts.corner.el, d = $('corner', '.calm'), out = {}, at = () => $('corner', '.calm').getBoundingClientRect(), f = c.getBoundingClientRect();
        const move = (x, y) => window.synthesizeMouseEvent('mousemove', x, y, { button: 0, buttons: 0, clickCount: 0, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true }), W = velm.parts.corner.win, seen = () => [Number(W.getComputedStyle(d).opacity), Number(W.getComputedStyle($('corner', '.quit')).opacity)];
        move(400, 400); await wait(900); out.rest = seen(); out.through = document.elementFromPoint(f.x + 20, f.y + 20) !== c; const p = at(), x = f.x + p.x + p.width / 2, y = f.y + p.y + p.height / 2; out.dots = document.elementFromPoint(x, y) === c; move(x - 1, y); move(x, y); await wait(700); out.open = seen(); move(400, 400); await wait(1100); out.back = seen();
        const n = $('island', '#count'); out.count = [Number(n.textContent) == gBrowser.tabs.length, n.offsetWidth > 0, $('island', '.island').matches('.compact')];
        cmd('popup', 'tabs'); await wait(700); const i = $('overlay', '#tab-find'), E = velm.parts.overlay.win; out.focus = i.matches(':focus'); i.value = '?5'; i.dispatchEvent(new E.Event('input')); await wait(100); i.value = 'нет такой'; i.dispatchEvent(new E.Event('input')); await wait(100); out.none = $$('overlay', '.hits button').length; i.value = '127'; i.dispatchEvent(new E.Event('input')); await wait(450); const was = gBrowser.selectedTab; out.many = $$('overlay', '.hits button').length;
        for (const key of ['ArrowDown', 'Enter']) i.dispatchEvent(new E.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); await wait(500); out.picked = [gBrowser.selectedTab !== was, velm.popup?.kind || '']; cmd('layout', 'side'); await wait(700); while (gBrowser.tabs.length > 2) gBrowser.removeTab(gBrowser.tabs[gBrowser.tabs.length - 1]); await wait(400); return out`, [home]);
      assert.deepEqual([r.rest, r.open, r.back], [[1, 0], [0, 1], [1, 0]]); assert.ok(r.through, 'угол не пускает к странице'); assert.ok(r.dots); assert.deepEqual(r.count, [true, true, true]); assert.ok(r.focus); assert.equal(r.none, 0); assert.ok(r.many > 2, r.many); assert.deepEqual(r.picked, [true, '']);
    });
    await step('сжатая капля под курсором целая', async () => {
      await open(home + '/music'); await page('document.getElementById("a").play()');
      const r = await run(`await until(() => gBrowser.selectedTab.soundPlaying, 'звук'); const song = gBrowser.selectedTab; cmd('new'); await until(() => $$('island', '.drip[data-kind=media]').length); await wait(5400);
        const f = velm.parts.island.el, d = $('island', '.drip[data-kind=media]'), small = d.offsetHeight, tops = [];
        const move = async (over) => { const r = d.getBoundingClientRect(), b = f.getBoundingClientRect(); for (const k of [2, 0]) { window.synthesizeMouseEvent('mousemove', k + (over ? b.x + r.x + r.width / 2 : 500), over ? b.y + r.y + r.height / 2 : 200, { button: 0, buttons: 0, clickCount: 0, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true }); await wait(50); } };
        // how far it goes in one frame at the very end, when it is almost still
        const w = velm.parts.island.win, end = async (over) => { const seen = []; let on = true; const f = () => { seen.push([w.performance.now(), d.getBoundingClientRect().width]); if (on) w.requestAnimationFrame(f); }; w.requestAnimationFrame(f); await move(over); for (let i = 0; i < 30; i++) { tops.push(d.getBoundingClientRect().y); await wait(40); } on = false; const last = seen.at(-1)[1], t = seen.findLast((x) => Math.abs(x[1] - last) > 0.01)[0]; return Math.abs(seen.findLast((x) => x[0] < t - 60)[1] - last); };
        const opened = await end(true);
        const tip = document.getElementById('velm-tip').state, big = d.offsetHeight, panel = document.getElementById('downloadsPanel')?.state ?? 'closed', closed = await end(false); gBrowser.removeTab(song); await until(() => !$('island', '.drip')); await wait(300);
        return { small, big, top: Math.min(...tops), tip, panel, opened, closed }`, []);
      assert.ok(r.small < 32 && r.big === 42, 'не сжалась или не выросла: ' + JSON.stringify(r)); assert.ok(r.top >= 0, 'обрезана сверху на ' + r.top); assert.ok(r.opened < 4 && r.closed < 4, 'рывок в конце: ' + JSON.stringify(r)); assert.equal(r.tip, 'open'); assert.equal(r.panel, 'closed', 'открылась панель Firefox');
    });
    await step('готовый файл: капля целая, говорит «Открыть» и уходит сама', async () => {
      await open(home + '/long');
      const r = await run(`cmd('go', args[0]); const d = () => $$('island', '.drip.ready').find((x) => !x.sinking); await until(d, 'капля'); await wait(700); const e = d(), out = [e.offsetHeight, e.querySelector('.go').textContent, e.querySelector('.go').offsetWidth > 40, e.querySelector('[data-act=hide]').offsetWidth]; await wait(5000); out.push(e.offsetHeight, !!d()); await until(() => !$('island', '.drip'), 'ушла'); return out;`, [home + '/file.bin']);
      assert.deepEqual(r, [40, 'Открыть', true, 30, 40, true]);
    });
    await step('закладка: капля отвечает и отменяет', async () => {
      await open(home + '/one');
      const r = await run(`const d = () => $$('island', '.drip[data-kind=mark]').find((x) => !x.sinking), said = () => d()?.querySelector('.text').textContent, has = async () => !!(await PlacesUtils.bookmarks.fetch({ url: args[0] })), out = [];
        await cmd('star'); await until(() => said() === 'В закладках', 'сказала'); out.push(await has()); d().querySelector('.go').click(); await until(() => !d(), 'ушла'); await wait(300); out.push(await has());
        await cmd('star'); await until(d); await cmd('star'); await until(() => said() === 'Убрано из закладок', 'убрана'); out.push(await has()); d().querySelector('.go').click(); await wait(600); const back = await PlacesUtils.bookmarks.fetch({ url: args[0] }); out.push(back?.title); await cmd('unstar', args[0]); return out;`, [home + '/one']);
      assert.deepEqual(r, [true, false, false, 'Страница one']);
    });
    await step('поиск: группы с заголовками, Enter делает первое', async () => {
      const r = await run(`cmd('visit', { url: args[0], fresh: true }); await wait(900); cmd('new'); await wait(400); cmd('popup', 'palette'); await until(() => velm.popup?.kind === 'palette'); await wait(300); const i = $('overlay', '.palette input'); i.value = 'two'; i.dispatchEvent(new (velm.parts.overlay.win.Event)('input')); await wait(700);
        const box = $('overlay', '#results'), out = { heads: [...box.querySelectorAll('h3')].map((h) => h.textContent), first: box.querySelector('button .name').textContent, does: box.querySelector('.chosen kbd').textContent, pic: !!box.querySelector('button .pic b, button .pic img') }; cmd('closePopup'); return out;`, [home + '/two']);
      assert.ok(r.heads.includes('Уже открыто') && r.heads.some((h) => h.startsWith('Найти в ')), JSON.stringify(r)); assert.equal(new Set(r.heads).size, r.heads.length, 'заголовок дважды'); assert.ok(r.does.endsWith('↵') && r.pic, JSON.stringify(r));
      const h = await run(`cmd('popup', 'library:history'); await until(() => $$('overlay', '#list .row').length); const out = [$('overlay', '#list h3').textContent, $('overlay', '#list .row .meta')?.textContent]; cmd('closePopup'); await wait(300); return out`);
      assert.equal(h[0], 'За последний час'); assert.ok(h[1], 'адрес под именем');
    });
    await step('защита: сначала этот сайт', async () => {
      await open(home + '/one');
      const r = await run(`const show = async () => { cmd('popup', 'guard'); await until(() => $('overlay', '#safe span').textContent); await wait(300); const o = [$('overlay', '.guard .state b').textContent, $('overlay', '#switch-here').getAttribute('aria-checked')]; return o; }, out = []; out.push(await show()); $('overlay', '#switch-here').click(); await wait(900); cmd('closePopup'); await wait(300); out.push(await show()); $('overlay', '#switch-here').click(); await wait(900); cmd('closePopup'); await wait(300); out.push(await show()); $('overlay', '#guard-all').click(); await wait(600); out.push(velm.popup?.kind); cmd('closePopup'); await wait(300); return out;`);
      assert.deepEqual(r, [['Вы под защитой', 'true'], ['Защита выключена на этом сайте', 'false'], ['Вы под защитой', 'true'], 'library']);
    });
    await step('обновить, быстрые кнопки, свой фон', async () => {
      await open(home + '/one');
      const r = await run(`let n = 0; const l = { onStateChange(b, p, q, f) { if (f & 1 && f & 0x40000 && p.isTopLevel) n++; } }; gBrowser.addTabsProgressListener(l); await until(() => $('main', '#reload').dataset.cmd === 'reload'); $('main', '#reload').click(); await wait(800); gBrowser.removeTabsProgressListener(l);
        const names = () => $$('main', '.quick-side .ic').map((b) => b.dataset.quick), was = names(); cmd('quick', 'dark'); cmd('quick', 'history'); await wait(200); const now = names(); Services.prefs.clearUserPref('velm.quick');
        const canvas = new OffscreenCanvas(900, 600), g = canvas.getContext('2d'); g.fillStyle = '#123'; g.fillRect(0, 0, 900, 600); const file = PathUtils.join(PathUtils.profileDir, 'мой фон.png'); await IOUtils.write(file, new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer()));
        cmd('new'); await cmd('wallpaper', file); const body = part('main').body; await until(() => body.classList.contains('wall')); await wait(500); const wall = [body.classList.contains('wall-dark'), getComputedStyle($('main', '.pane.start')).backgroundImage.startsWith('url("blob:'), velm.parts.main.win.getComputedStyle($('main', '.pane.start h1 svg')).filter.includes('drop-shadow'), velm.parts.main.win.getComputedStyle($('main', '.pane.start h1')).textShadow !== 'none'];
        cmd('wallpaperOff'); await until(() => !body.classList.contains('wall')); await wait(300); const left = await IOUtils.exists(PathUtils.join(PathUtils.profileDir, 'velm-background.jpg')); gBrowser.removeCurrentTab({ animate: false }); await wait(300);
        return { n, was, now, wall, left }`);
      assert.equal(r.n, 1); assert.deepEqual(r.was, ['bookmarks', 'history', 'downloads', 'settings', 'equal']); assert.deepEqual(r.now, ['bookmarks', 'downloads', 'settings', 'equal', 'dark']); assert.deepEqual(r.wall, [true, true, true, true]); assert.equal(r.left, false);
    });
    await step('боковая панель: ширина мышью, полоска, точки', async () => {
      await open(home + '/one');
      const r = await run(`const left = () => Math.round(document.getElementById('browser').getBoundingClientRect().x), w = velm.parts.main.win, root = document.documentElement, was = left();
        const pull = async (by) => { const e = $('main', '.edge'), x = e.getBoundingClientRect().x + 5, fire = (t, x, b = 1) => e.dispatchEvent(new w.PointerEvent(t, { bubbles: true, clientX: x, clientY: 300, buttons: b, pointerId: 1 })); fire('pointerdown', x); for (let i = 1; i <= 10; i++) { fire('pointermove', x + by * i / 10); await wait(12); } await wait(400); const during = [gBrowser.selectedBrowser.clientWidth, root.hasAttribute('velm-edging')]; fire('pointerup', x + by, 0); await until(() => !root.hasAttribute('velm-edging'), 'край отпущен'); return during; };
        const wide = gBrowser.selectedBrowser.clientWidth, during = await pull(60), after = [left(), Services.prefs.getIntPref('velm.side.width')];
        await pull(-260); const tile = $('main', '.tabs-side .tab.on'), strip = [left(), tile.offsetWidth, tile.offsetHeight, Services.prefs.getBoolPref('velm.side.narrow')];
        await until(() => velm.parts.side?.ready, 'слой панели'); await wait(300);
        tile.querySelector('.open').dispatchEvent(new w.PointerEvent('pointerover', { bubbles: true })); await until(() => velm.parts.side.el.hasAttribute('hint') && !$('side', '.hint').hidden, 'карточка вкладки'); await wait(300); const card = [$('side', '.hint b').textContent, $('side', '.hint span').textContent]; $('main', 'aside').dispatchEvent(new w.PointerEvent('pointerleave')); await until(() => !velm.parts.side.el.hasAttribute('hint'), 'карточка ушла');
        key('main', 'F10', { ctrlKey: true }); await until(() => left() === 292, 'развёрнута');
        const pic = () => getComputedStyle($('main', '.tabs-side .tab.on .dot')).display; const icons = pic(); cmd('set', { key: 'mark', value: 'dots' }); await wait(200); const dots = pic();
        for (const n of ['velm.side.width', 'velm.side.narrow', 'velm.tabs.mark']) Services.prefs.clearUserPref(n); await until(() => left() === 232 && !root.hasAttribute('velm-edging'), 'как было');
        return { was, same: during[0] === wide, soft: during[1], after, strip, card, icons, dots }`);
      assert.deepEqual(r, { was: 232, same: true, soft: true, after: [292, 276], strip: [56, 40, 40, true], card: ['Страница one', new URL(home).host], icons: 'none', dots: 'block' });
    });
    await step('вкладки сверху сжимаются до значка, выбранная видна целиком', async () => {
      const r = await run(`cmd('layout', 'top'); const more = []; for (let i = 0; i < 45; i++) more.push(gBrowser.addTrustedTab(args[0] + '/t' + i)); await wait(1500); const l = $('main', '.tabs-top'), at = () => { const a = l.getBoundingClientRect(), b = $('main', '.tabs-top .tab.on').getBoundingClientRect(); return b.x >= a.x - 1 && b.right <= a.right + 1; };
        const least = Math.min(...$$('main', '.tabs-top .tab').map((t) => t.offsetWidth)); gBrowser.selectedTab = more.at(-1); await wait(900); const last = at() && $('main', '.tabs-top .tab.on').offsetWidth, far = l.scrollLeft; for (let i = 0; i < 3; i++) l.dispatchEvent(new velm.parts.main.win.WheelEvent('wheel', { deltaY: -3, deltaMode: 1, bubbles: true, cancelable: true })); await wait(700); const back = l.scrollLeft;
        gBrowser.selectedTab = gBrowser.tabs[0]; await wait(900); const first = at(); for (const t of more) gBrowser.removeTab(t, { animate: false }); cmd('layout', 'side'); await wait(600); return { least, last, first, wheel: back < far - 200 }`, [home]);
      assert.deepEqual(r, { least: 36, last: 176, first: true, wheel: true });
    });
    await step('звезда: в поле адреса, во вкладке сверху, в островке', async () => {
      await open(home + '/one');
      const r = await run(`const has = async () => !!(await PlacesUtils.bookmarks.fetch({ url: args[0] })), out = {}, W = velm.parts;
        for (const [layout, p, s] of [['side', 'main', '.url .mark'], ['top', 'main', '.tabs-top .tab.on .mark'], ['none', 'island', '.island .mark']]) { cmd('layout', layout); await wait(900); const b = $(p, s), seen = b.offsetWidth > 0 || layout == 'none'; b.click(); await until(() => part(p).body.classList.contains('starred'), layout + ': звезда'); const on = await has(); b.click(); await until(() => !part(p).body.classList.contains('starred'), layout + ': снята'); out[layout] = [seen, on, await has()]; }
        cmd('layout', 'side'); await wait(700); return out`, [home + '/one']);
      assert.deepEqual(r, { side: [true, true, false], top: [true, true, false], none: [true, true, false] });
    });
    await step('пустая вкладка одна, своя папка для файлов', async () => {
      await open(home + '/one');
      const r = await run(`const n = () => gBrowser.tabs.length, start = () => gBrowser.selectedBrowser.currentURI.spec.endsWith('start.html'); for (const t of [...gBrowser.tabs]) if (t !== gBrowser.selectedTab) gBrowser.removeTab(t, { animate: false }); cmd('new'); await until(start); const one = n(); gBrowser.selectedTab = gBrowser.tabs[0]; cmd('new'); await wait(300); const two = [n(), start()]; cmd('new'); await wait(500); const three = [n(), velm.popup?.kind]; cmd('closePopup');
        const was = Services.prefs.getStringPref('browser.download.dir'), dir = PathUtils.join(was, 'другая'); await IOUtils.makeDirectory(dir); await cmd('folder', dir); cmd('popup', 'library:settings'); await until(() => $('overlay', '#folder small').textContent.includes('другая'), 'путь в настройках'); const own = [Services.prefs.getIntPref('browser.download.folderList'), !$('overlay', '#folder-off').hidden]; cmd('folderOff'); await until(() => $('overlay', '#folder-off').hidden); const off = Services.prefs.getIntPref('browser.download.folderList');
        cmd('closePopup'); Services.prefs.setStringPref('browser.download.dir', was); Services.prefs.setIntPref('browser.download.folderList', 2); await wait(300); return { one, two, three, own, off }`);
      assert.deepEqual(r, { one: 2, two: [2, true], three: [2, 'palette'], own: [2, true], off: 1 });
    });
    await step('музыка в другой вкладке', async () => {
      await open(home + '/music');
      await page('document.getElementById("a").play()');
      const r = await run(`await until(() => gBrowser.selectedTab.soundPlaying, 'звук'); cmd('new'); await until(() => $$('island', '.drip[data-kind=media]').length, 'капля музыки'); await wait(900); return $('island', '.drip[data-kind=media] .text').textContent`);
      shot('shell-music-light'); assert.equal(r, 'Песня');
      await run(`$('island', '.drip[data-kind=media] [data-act=toggle]').click(); await until(() => !gBrowser.tabs[0].soundPlaying || !gBrowser.tabs[gBrowser.tabs.length - 2].soundPlaying); await wait(500); if (!$('island', '.drip.quiet')) throw new Error('не пауза'); $('island', '.drip[data-kind=media] .text').click(); await until(() => url().endsWith('/music')); cmd('go', args[0]); await wait(900); gBrowser.removeTab(gBrowser.tabs[gBrowser.tabs.length - 1], { animate: false });`, [home + '/quiet']);
    });
    await step('островок уходит целиком, карточки движутся', async () => {
      await open(home + '/music');
      await page('document.getElementById("a").play()');
      const r = await run(`await until(() => gBrowser.selectedTab.soundPlaying, 'звук'); const song = gBrowser.selectedTab; cmd('new'); await until(() => $$('island', '.drip[data-kind=media]').length, 'капля'); await wait(1300);
        for (let i = 0; i < 60 && $$('island', '.drip:not([data-kind=media])').length; i++) await wait(200); // beside another drop it leaves sideways, into it
        const el = velm.parts.island.el, drip = $('island', '.drip[data-kind=media]'), cut = [], tops = []; let on = true;
        const look = () => { if (drip.isConnected) { const d = drip.getBoundingClientRect(), f = el.getBoundingClientRect(); cut.push(Math.min(d.x, f.width - d.right)); tops.push(Math.round(d.y)); } if (on) requestAnimationFrame(look); }; look();
        const start = gBrowser.selectedTab; gBrowser.selectedTab = song; await wait(900); on = false; const left = !!$('island', '.drip[data-kind=media]');
        const sizes = async (kind, sel, get) => { const out = new Set(), w = velm.parts.overlay.win, c = $('overlay', sel); let go = true; const see = () => { if (!c.hidden) out.add(Math.round(get(c))); if (go) w.requestAnimationFrame(see); }; cmd('popup', kind); see(); await wait(700); go = false; const glass = c.classList.contains('rested'); cmd('closePopup'); await until(() => c.hidden, 'карточка закрылась'); await wait(60); return [out.size, glass, c.hidden, c.getAttribute('style') || '']; };
        const width = (c) => c.getBoundingClientRect().width;
        const menu = await sizes('menu', '.menu', width), set = await sizes('library:settings', '.library', width); gBrowser.selectedTab = start; await wait(700); const field = await sizes('palette', '.palette', (c) => c.offsetHeight);
        gBrowser.removeTab(song, { animate: false }); await wait(300); return { cut: Math.min(...cut), low: Math.max(...tops) - tops[0], steps: new Set(tops).size, left, menu, set, field }`);
      assert.ok(r.cut >= 0, 'капля обрезана на ' + r.cut); assert.ok(r.low > 30 && r.steps > 6, 'капля не опустилась: ' + JSON.stringify(r)); assert.equal(r.left, false);
      for (const name of ['menu', 'set', 'field']) { assert.ok(r[name][0] > 6, name + ' без движения: ' + r[name][0]); assert.ok(r[name][1] && r[name][2], name + ': ' + r[name]); assert.ok(!/scale|opacity|height/.test(r[name][3]), name + ' осталось: ' + r[name][3]); }
      return 'кадров: меню ' + r.menu[0] + ', настройки ' + r.set[0] + ', поле ' + r.field[0];
    });
    await step('поиск по странице', async () => {
      await open(home + '/long');
      const r = await run(`gBrowser.selectedBrowser.focus(); key('', 'KeyF', { ctrlKey: true }); await until(() => !$('island', '.find').hidden); await wait(500); const f = $('island', '#seek'); f.value = 'ещё'; f.oninput(); await until(() => /200/.test($('island', '#hits').textContent), $('island', '#hits').textContent); const a = $('island', '#hits').textContent; $('island', '[data-by="1"]').click(); await wait(600); return [a, $('island', '#hits').textContent, Services.focus.focusedElement?.id]`);
      shot('shell-find-light'); assert.equal(r[0], '1 из 200'); assert.equal(r[1], '2 из 200'); assert.equal(r[2], 'seek');
      await run(`key('island', 'Escape'); await until(() => $('island', '.find').hidden);`);
    });
    await step('без панелей: островок растёт только под курсором', async () => {
      await open(home + '/long');
      const hover = (over, ms = 1000) => run(`const f = velm.parts.island.el.getBoundingClientRect(), r = $('island', '.island').getBoundingClientRect(); for (const k of [3, 0]) { window.synthesizeMouseEvent('mousemove', args[0] ? f.x + r.x + r.width / 2 + k : 300 + k, args[0] ? f.y + r.y + r.height / 2 : 200, { button: 0, buttons: 0, clickCount: 0, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true }); await wait(60); } await wait(args[1]); return [$('island', '.island').classList.contains('compact'), $('island', '.island').offsetWidth]`, [over, ms]);
      await run(`cmd('layout', 'none'); await wait(1100);`); assert.equal((await hover(false))[0], true, 'не маленький сам по себе'); assert.equal((await hover(true))[0], false, 'не вырос под курсором'); shot('shell-island-light');
      const quick = await run(`const see = () => { const i = $('island', '.isle').getBoundingClientRect(), f = velm.parts.island.el.getBoundingClientRect(); return [$$('island', '.quick-isle .ic').filter((b) => b.offsetWidth === 34).length, i.x >= 8 && i.right <= f.width - 8, i.width]; }; const was = see(); cmd('quick', 'private'); cmd('quick', 'reopen'); await wait(1200); const more = see(); Services.prefs.clearUserPref('velm.quick'); await wait(1200); const back = see();
        $('island', '.quick-isle [data-quick=history]').click(); await until(() => velm.popup?.kind === 'library:history' || velm.popup?.kind === 'library'); await wait(500); cmd('closePopup'); await wait(500); return { was, more, back }`);
      assert.deepEqual([quick.was.slice(0, 2), quick.more.slice(0, 2), quick.back.slice(0, 2)], [[5, true], [7, true], [5, true]]); assert.ok(quick.more[2] > quick.was[2] + 60, JSON.stringify(quick)); assert.ok(Math.abs(quick.back[2] - quick.was[2]) < 2, JSON.stringify(quick));
      await hover(true); // the island was away under the library and waits for the mouse
      const wide = await run(`return $('island', '.island').offsetWidth`);
      await run(`cmd('popup', 'menu'); await wait(500)`); assert.equal((await hover(false, 300))[0], false, 'сжался под открытой карточкой'); await run(`cmd('closePopup'); await wait(900)`); assert.equal((await hover(false))[0], true, 'не сжался без курсора');
      await page('window.scrollTo(0, 900); setTimeout(() => window.scrollTo(0, 100), 200)'); await sleep(1300); // neither way of scrolling changes it
      const r = await run(`return [$('island', '.island').classList.contains('compact'), $('island', '.island').offsetWidth, $('island', '#address span').textContent, document.getElementById('browser').getBoundingClientRect().y]`);
      shot('shell-island-small'); assert.equal(r[0], true, 'не сжался'); assert.ok(r[1] < wide - 60, r[1] + ' из ' + wide); assert.equal(r[3], 12);
      await run(`$('island', '#address').click(); await wait(500); if (velm.popup) throw new Error('первое нажатие должно только развернуть'); $('island', '#address').click(); await until(() => velm.popup?.kind === 'palette'); await wait(800);`); shot('shell-island-search');
      await run(`cmd('closePopup'); await wait(300); cmd('layout', 'top'); await wait(900);`); shot('shell-top-light');
      assert.equal(await run(`return $$('main', '.tabs-top .tab').length === gBrowser.visibleTabs.length`), true);
      await run(`cmd('layout', 'side'); await wait(700)`);
      return wide + ' → ' + r[1];
    });
    await step('два экрана', async () => {
      // Two tabs, one of them chosen from the cards; then the edge, the places, the way out and a change of mind.
      const same = "const p = $$('main', '.pane').map((e) => e.getBoundingClientRect()), b = [...document.querySelectorAll('.split-view-panel-active')].map((e) => e.getBoundingClientRect()).sort((a, c) => a.x - c.x); return [p.length, b.length, ...p.flatMap((x, i) => [x.x - b[i]?.x, x.width - b[i]?.width])].map(Math.round)";
      const check = (r, what) => { assert.deepEqual(r.slice(0, 2), [2, 2], what); assert.ok(r.slice(2).every((d) => Math.abs(d) <= 2), what + ': сдвиги ' + r.slice(2)); };
      const calm = (r) => assert.deepEqual(r.slice(0, 2), [1, 0], 'после закрытия ' + r);
      await run("while (gBrowser.tabs.length > 1) gBrowser.removeCurrentTab({ animate: false })");
      await open(home + '/left'); await run("window.velmPair = gBrowser.selectedTab; gBrowser.selectedTab = gBrowser.addTrustedTab('about:blank'); await wait(300)"); await open(home + '/right');
      const n = await run("cmd('split'); await until(() => $('main', '.choosing .choice button')); await wait(1100); return [gBrowser.tabs.length, $$('main', '.tabs-side .tab').length, $$('main', '.choice button').length]");
      assert.deepEqual(n, [3, 2, 1], 'пустой экран не должен быть в списке вкладок'); shot('shell-split-choice'); check(await run(same), 'выбор');
      const pair = await run("$('main', '.choice button').click(); await wait(1000); return [gBrowser.tabs.length, gBrowser.selectedTab === velmPair, gBrowser.selectedTab.splitview?.tabs.length, document.querySelectorAll('[velm-seam]').length]");
      assert.deepEqual(pair, [2, true, 2, 0]); shot('shell-split-light'); check(await run(same), 'пара');
      const wide = await run("const w = velm.parts.main.win, e = $('main', '.seam'), x = e.getBoundingClientRect().x + 4, f = (t, x, b = 1) => e.dispatchEvent(new w.PointerEvent(t, { bubbles: true, clientX: x, clientY: 300, buttons: b, pointerId: 1 })), was = $('main', '.pane').getBoundingClientRect().width; f('pointerdown', x); for (let i = 1; i <= 10; i++) { f('pointermove', x + i * 10); await wait(10); } f('pointerup', x + 100, 0); await wait(500); return $('main', '.pane').getBoundingClientRect().width - was");
      assert.ok(Math.abs(wide - 100) < 3, 'граница сдвинулась на ' + wide); check(await run(same), 'граница');
      assert.equal(await run("cmd('swap'); await wait(700); return gBrowser.selectedTab.splitview.tabs[0] === velmPair"), true, 'экраны не поменялись'); check(await run(same), 'обмен');
      const out = "return [$$('main', '.pane').length, document.querySelectorAll('[velm-seam]').length, gBrowser.tabs.length]";
      calm(await run("cmd('split'); await wait(1000); " + out));
      const back = await run("cmd('split'); await wait(900); cmd('unchoose'); await wait(1000); " + out); calm(back); assert.equal(back[2], 2, 'отмена должна убрать пустой экран');
      await run("gBrowser.removeCurrentTab({ animate: false }); delete window.velmPair; await wait(500)");
    });
    await step('новая вкладка не мерцает, окно берёт цвет сайта', async () => {
      const r = await run(`cmd('new'); const own = document.getElementById(gBrowser.selectedTab.linkedPanel).hasAttribute('velm-start'); await wait(700); gBrowser.removeCurrentTab({ animate: false }); return own`);
      assert.ok(r, 'пустая страница видна поверх новой вкладки');
      await open(home + '/theme');
      await page("document.head.insertAdjacentHTML('beforeend', '<meta name=theme-color content=\"rgb(109, 59, 196)\">')");
      await run("gBrowser.selectedBrowser.browsingContext.currentWindowGlobal.getActor('Velm').receiveMessage({ name: 'theme', data: '#6d3bc4' }); await until(() => Math.abs(parseInt(part('main').documentElement.style.getPropertyValue('--h')) - 262) < 4, 'цвет сайта')");
    });
    await step('вопрос сайта о микрофоне виден, капля показывает доступ', async () => {
      await open(home + '/mic');
      await page('navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => { window.s = s; }, () => {});');
      const r = await run(`await until(() => PopupNotifications.panel.state === 'open', 'вопрос'); await wait(1200); /* the engine ignores a click in the first half a second */ const b = PopupNotifications.panel.getOuterScreenRect(); return [b.width, b.x - window.mozInnerScreenX, b.y - window.mozInnerScreenY, innerWidth].map(Math.round)`);
      shot('shell-question-light'); assert.ok(r[0] > 100 && r[1] > 0 && r[1] + r[0] < r[3] && r[2] >= 0, r.join());
      await run(`PopupNotifications.panel.firstElementChild.button.click(); await until(() => $$('island', '.drip[data-kind=capture]').length, 'капля доступа'); await wait(500); $('island', '.drip [data-act=stop]').click(); await until(() => !$$('island', '.drip[data-kind=capture]:not([inert])').length, 'доступ закрыт');`);
      return 'место ' + r.slice(0, 3).join(', ');
    });
    await step('сведения о сайте и расширения', async () => {
      await open('https://example.com/');
      const r = await run(`SitePermissions.setForPrincipal(gBrowser.contentPrincipal, 'geo', SitePermissions.ALLOW); document.cookie; Services.cookies.add('example.com', '/', 'probe', '1', true, false, true, Date.now() + 1e8, {}, 0, 2); cmd('popup', 'guard'); await wait(700); return [$('overlay', '.guard').innerText.replace(/\\n+/g, ' '), Services.cookies.getCookiesFromHost('example.com', {}).length]`);
      shot('shell-site-light'); assert.match(r[0], /example\.com.*Соединение защищено.*Разрешено/); assert.equal(r[1], 1);
      const s = await run(`$('overlay', '#rights button').click(); await wait(300); const left = $$('overlay', '#rights > div').length; $('overlay', '#forget-site').click(); await wait(200); const ask = $('overlay', '#forget-site').textContent; $('overlay', '#forget-site').click(); await until(() => !Services.cookies.getCookiesFromHost('example.com', {}).length, 'cookie удалены'); return [left, ask, SitePermissions.getForPrincipal(gBrowser.contentPrincipal, 'geo').state === SitePermissions.ALLOW]`);
      assert.deepEqual(s, [0, 'Это завершит вход на сайте. Удалить?', false]);
      await run(`await wait(600); cmd('extensions'); await until(() => /^about:addons/.test(url())); await wait(1500);`); shot('shell-addons'); await run(`cmd('visit-settings'); await wait(2500); const nav = [...gBrowser.selectedBrowser.contentDocument.querySelectorAll('#categories > moz-page-nav-button')].filter((e) => e.getClientRects().length).map((e) => e.id.replace('category-', '')).join(); if (nav !== 'privacy,passwords-autofill,accessibility,permissions-data') throw new Error('разделы настроек: ' + nav);`); shot('shell-preferences'); await run('gBrowser.removeCurrentTab({ animate: false }); gBrowser.removeCurrentTab({ animate: false });');
      return r[0];
    });
    await step('расширения: своя карточка, окно и меню', async () => {
      await open(home + '/one');
      const r = await run(`const { AddonManager } = ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs'), made = [];
        const make = async (id, m, files = {}) => { const dir = PathUtils.join(PathUtils.profileDir, 'probe-' + id); /* goes with the profile of this check */ await IOUtils.makeDirectory(dir); await IOUtils.writeJSON(PathUtils.join(dir, 'manifest.json'), { version: '1', browser_specific_settings: { gecko: { id: id + '@velm' } }, ...m }); for (const [n, text] of Object.entries(files)) await IOUtils.writeUTF8(PathUtils.join(dir, n), text); const f = Cc['@mozilla.org/file/local;1'].createInstance(Ci.nsIFile); f.initWithPath(dir); made.push(await AddonManager.installTemporaryAddon(f)); };
        const line = (id) => $('overlay', '.addon[data-id="' + id + '@velm"]'), menu = () => document.getElementById('velm-tab-menu'), panels = () => [...document.querySelectorAll('panel')].filter((p) => p.state === 'open'), out = {};
        const lines = async (id, press) => { line(id).querySelector('.dots').click(); await until(() => menu()?.state === 'open', 'меню'); const all = [...menu().children].filter((i) => i.label), names = all.map((i) => i.label); if (press) menu().activateItem(all.find((i) => i.label === press)); else menu().hidePopup(); await wait(500); return names; };
        try {
          await make('probe', { manifest_version: 2, name: 'Проба', permissions: ['menus'], background: { scripts: ['b.js'] }, browser_action: { default_area: 'navbar', default_popup: 'p.html' } }, { 'b.js': 'browser.browserAction.setBadgeText({ text: "7" }); browser.menus.create({ id: "x", title: "Своя строка", contexts: ["browser_action"] });', 'p.html': '<!doctype html><meta charset=utf-8><p style="width:200px;height:90px">окно' });
          await make('sites', { manifest_version: 3, name: 'Сайты', host_permissions: ['http://127.0.0.1/*'], action: {} });
          await until(() => CustomizableUI.getPlacementOfWidget('probe_velm-browser-action')?.area === CustomizableUI.AREA_ADDONS, 'кнопка в списке'); await until(() => !$('main', '#extensions').hidden, 'кнопка в шапке');
          cmd('extensions'); await until(() => $('overlay', '.addons.rested'), 'карточка'); await until(() => line('probe').querySelector('em').textContent === '7', 'число');
          out.rows = $$('overlay', '.addon').map((e) => e.querySelector('b').textContent + ' ' + e.dataset.state); out.menu = await lines('probe'); out.reach = await lines('sites', 'На этом сайте только по нажатию');
          await until(() => line('sites').dataset.state === 'asks', 'доступ снят'); out.back = (await lines('sites', 'Всегда разрешать на этом сайте'))[1]; await until(() => line('sites').dataset.state === 'on', 'доступ вернулся');
          window.focus(); Services.focus.activeWindow = window; line('probe').querySelector('.run').click(); await until(() => panels().length, 'окно расширения'); await wait(500); out.window = [panels().map((p) => p.id).join(), !!velm.popup]; panels()[0].hidePopup(); await wait(400);
          await gUnifiedExtensions.togglePanel(); out.instead = velm.popup?.kind; cmd('closePopup'); return out;
        } finally { for (const p of panels()) p.hidePopup(); cmd('closePopup'); for (const addon of made) await addon.uninstall(); }`);
      assert.deepEqual([...r.menu].sort(), ['Закрепить', 'Подробнее о расширении', 'Своя строка', 'Удалить расширение'].sort()); delete r.menu;
      assert.deepEqual(r, { rows: ['Проба none', 'Сайты on'], reach: ['Закрепить', 'На этом сайте только по нажатию', 'Подробнее о расширении', 'Удалить расширение'], back: 'Всегда разрешать на этом сайте', window: ['customizationui-widget-panel', false], instead: 'addons' });
    });
    await step('карточки готовятся незаметно', async () => {
      const r = await run(`const pet = Services.prefs.getBoolPref('velm.pet', true); Services.prefs.setBoolPref('velm.pet', false); await wait(1500);
        const c = document.createElementNS('http://www.w3.org/1999/xhtml', 'canvas'), g = c.getContext('2d', { willReadFrequently: true });
        const take = async () => { const p = await window.browsingContext.currentWindowGlobal.drawSnapshot(new DOMRect(0, 0, innerWidth, innerHeight), 1, 'rgb(20,30,34)'); c.width = p.width; c.height = p.height; g.drawImage(p, 0, 0); p.close(); return g.getImageData(0, 0, c.width, c.height).data; };
        const base = await take(), diff = (a) => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i] !== base[i]; return n; }, out = [];
        try { if (diff(await take())) return ['страница не стоит на месте']; cmd('warm', true); if (Number(getComputedStyle(velm.parts.overlay.el).opacity) <= .001) return ['движок не рисует их: шейдеры собирались бы при первом меню']; for (const card of $$('overlay', '.card')) { card.hidden = false; card.classList.add('rested'); await wait(60); const n = diff(await take()); if (n) out.push(card.className + ' ' + n); card.classList.remove('rested'); card.hidden = true; } return out; }
        finally { cmd('warm', false); Services.prefs.setBoolPref('velm.pet', pet); }`);
      assert.deepEqual(r, []);
    });
    await step('инструменты разработчика по F12', async () => {
      // The key is sent to the window the way Windows does it.
      const press = () => run(`const was = !!document.querySelector('.devtools-toolbox-iframe'); windowUtils.sendNativeKeyEvent(0x409, 0x7B, 0, '', ''); await until(() => !!document.querySelector('.devtools-toolbox-iframe') !== was, 'F12'); await wait(1500); const f = document.querySelector('.devtools-toolbox-iframe'); return f && [getComputedStyle(f.closest('.browserSidebarContainer')).opacity, f.getBoundingClientRect().height > 100]`);
      await open(home + '/one'); assert.deepEqual(await press(), ['1', true]); shot('shell-tools-light'); assert.equal(await press(), null);
      await run(`cmd('new'); await wait(500)`); assert.deepEqual(await press(), ['1', true], 'новая вкладка'); assert.equal(await press(), null);
      await run('gBrowser.removeCurrentTab({ animate: false })');
    });
    await step('окна движка в виде Velm', async () => {
      await open(home + '/one');
      const r = await run(`const { gDevTools } = ChromeUtils.importESModule('resource://devtools/shared/loader/Loader.sys.mjs').require('resource://devtools/client/framework/devtools.js');
        cmd('tools'); await until(() => gDevTools.getToolboxes()[0]?.isReady, 'инструменты', 200); const t = gDevTools.getToolboxes()[0], seen = [];
        for (const id of ['webconsole', 'netmonitor', 'inspector']) { await t.selectTool(id); await wait(300); const w = t.doc.getElementById('toolbox-panel-iframe-' + id).contentWindow; seen.push(w.getComputedStyle(w.document.documentElement).getPropertyValue('--v-ink') != ''); }
        for (const side of ['right', 'bottom']) { await t.switchHost(side); await wait(500); const f = document.querySelector('.devtools-toolbox-iframe').getBoundingClientRect(), b = gBrowser.selectedBrowser.getBoundingClientRect(); seen.push(side == 'right' ? f.left >= b.right : f.top >= b.bottom); }
        cmd('tools'); await until(() => !document.querySelector('.devtools-toolbox-iframe'), 'закрылись'); return seen`);
      assert.equal(r.join(), "true,true,true,true,true");
      // A window that measures itself wrongly cuts off its words or buttons.
      // The remote control answers null while a question is open, so the findings are left in the window and read afterwards.
      await run(`window.velmSeen = null; (async () => { const ask = Services.prompt.asyncPromptUsernameAndPassword(gBrowser.selectedBrowser.browsingContext, Services.prompt.MODAL_TYPE_CONTENT, 'x', 'Вопрос страницы', '', ''); let f; const all = () => { const b = gBrowser.getTabDialogBox(gBrowser.selectedBrowser); return [...b.getContentDialogManager()._dialogs, ...b.getTabDialogManager()._dialogs]; };
        await until(() => (f = all()[0]?._frame)?.contentDocument?.getElementById('infoBody')?.textContent && f.getBoundingClientRect().height > 100, 'диалог'); await wait(500); const doc = f.contentDocument, box = doc.querySelector('dialog'), out = [box.getBoundingClientRect().height <= f.getBoundingClientRect().height + 1, doc.getElementById('infoBody').getBoundingClientRect().height > 15, doc.defaultView.getComputedStyle(box.getButton('accept')).fontFamily.includes('Velm')];
        box.getButton('cancel').click(); await ask.catch(() => {}); window.velmSeen = out; })().catch((e) => { window.velmSeen = [String(e)]; })`);
      await sleep(2500);
      const d = await run(`await until(() => window.velmSeen, 'диалог измерен', 150); const seen = window.velmSeen; delete window.velmSeen; return seen`) ?? [];
      assert.equal(d.join(), "true,true,true");
    });
    await step('редкие окна и ни одной лисы', async () => {
      await open(home + '/one');
      // The pictures of the engine carry our mark; its rare windows carry our sheet.
      const r = await run(`const get = async (u) => (await fetch(u)).text(), bad = [];
        for (const u of ['chrome://global/content/megalist/icons/cpm-fox-illustration.svg', 'chrome://global/skin/illustrations/kit-holding-lock.svg', 'chrome://browser/skin/trustpanel-graphic-enabled.svg', 'chrome://browser/skin/addons/extensions-panel-empty.svg', 'chrome://browser/content/firefoxview/history-empty.svg', 'chrome://browser/content/kit-signed-out.svg', 'resource://content-accessible/illustrations/no-connection.svg', 'resource://content-accessible/illustrations/security-error.svg']) if (!(await get(u).catch(() => '')).includes('<!-- Velm -->')) bad.push(u);
        for (const u of ['chrome://global/skin/datetimeinputpickers.css', 'chrome://mozapps/skin/downloads/unknownContentType.css', 'chrome://browser/skin/pageInfo.css', 'chrome://browser/skin/places/organizer.css', 'chrome://mozapps/content/handling/handler.css', 'chrome://pippki/content/clientauthask.css', 'chrome://browser/skin/webRTC-indicator.css', 'chrome://global/skin/in-content/common-shared.css']) if (!(await get(u).catch(() => '')).includes('Velm: from here')) bad.push(u);
        const seen = async (name, start) => { start(); let w; await until(() => (w = [...Services.wm.getEnumerator(null)].find((x) => x.location.href.includes(name)))?.document.readyState == 'complete', name); await wait(400); const s = w.getComputedStyle(w.document.documentElement).fontFamily; w.close(); if (!s.includes('Velm')) bad.push(name + ' ' + s); };
        await seen('pageInfo', () => BrowserCommands.pageInfo()); await seen('places.xhtml', () => PlacesCommandHook.showPlacesOrganizer('AllBookmarks')); return bad`);
      assert.deepEqual(r, []);
      const p = await run(`cmd('goNew', 'about:logins'); await until(() => gBrowser.selectedBrowser.contentTitle && url() == 'about:logins'); await wait(800); return gBrowser.selectedBrowser.contentTitle`);
      shot('shell-passwords'); assert.ok(p);
    });
    // Windows itself is not asked here, and the clipboard of the person is left alone.
    await step('пароли: своя карточка', async () => {
      const r = await run(`const { VelmPasswords: V } = ChromeUtils.importESModule(velm.BASE + 'VelmPasswords.sys.mjs'), { LoginHelper: L } = ChromeUtils.importESModule('resource://gre/modules/LoginHelper.sys.mjs');
        const was = [L.requestReauth, V.copy], copied = [], out = {}; let yes = false, asked = 0;
        L.requestReauth = async () => { asked++; return { isAuthorized: yes }; }; V.copy = (w, text) => copied.push(text);
        const rows = () => [...$$('overlay', '#list .pass')], tool = (el, i) => el.querySelectorAll('.inside .ic')[i], fill = (n, v) => { $('overlay', '.key-form [name=' + n + ']').value = v; };
        try {
          await V.save({ site: 'https://shop.example.com/login?a=1', user: 'anna', password: 'one-Secret-1' }); await V.save({ site: 'mail.example.org', user: 'boris', password: 'two-Secret-2' });
          out.bad = [await V.save({ site: 'не адрес', user: 'x', password: 'y' }), await V.save({ site: 'a.example', user: 'x', password: '' }), await V.save({ site: 'mail.example.org', user: 'boris', password: 'z' })];
          cmd('popup', 'library:passwords'); await until(() => rows().length === 2, 'список'); await wait(500);
          out.hosts = rows().map((x) => x.querySelector('.title').textContent); out.leak = /Secret/.test($('overlay', '#list').innerHTML);
          const find = $('overlay', '#find'); find.value = 'ANNA'; find.oninput(); await until(() => rows().length === 1, 'поиск'); find.value = ''; find.oninput(); await until(() => rows().length === 2, 'поиск назад');
          rows()[1].querySelector('.go').click(); await wait(500); const word = () => rows()[1].querySelector('.secret-word').textContent;
          tool(rows()[1], 1).click(); await wait(300); out.refused = word(); yes = true; tool(rows()[1], 1).click(); await until(() => word() === 'one-Secret-1', 'показать'); tool(rows()[1], 2).click(); tool(rows()[1], 0).click(); await until(() => copied.length === 2, 'копировать');
          out.did = rows()[1].querySelectorAll('.did').length; return Object.assign(out, { copied, asked: asked >= 3 });
        } finally { velm.back = () => { [L.requestReauth, V.copy] = was; }; velm.yes = () => { yes = true; }; }`);
      shot('shell-keys');
      assert.deepEqual(r.bad, ['site', 'password', 'twin']); assert.deepEqual(r.hosts, ['mail.example.org', 'shop.example.com']); assert.equal(r.leak, false); assert.match(r.refused, /^•+$/); assert.deepEqual(r.copied.sort(), ['anna', 'one-Secret-1']); assert.ok(r.asked);
      const f = await run(`const { VelmPasswords: V } = ChromeUtils.importESModule(velm.BASE + 'VelmPasswords.sys.mjs'), rows = () => [...$$('overlay', '#list .pass')], field = (n) => $('overlay', '.key-form [name=' + n + ']'), out = {};
        $('overlay', '#add-pass').click(); await wait(400); [...$$('overlay', '.key-form .plain')][0].click(); await until(() => field('password').value.length >= 15, 'придумать'); out.made = field('password').value; $('overlay', '.key-form .main').click(); await until(() => $('overlay', '.key-form .wrong').textContent, 'ошибка');
        field('site').value = 'new.example.net'; field('user').value = 'vera'; await wait(400); return out`);
      shot('shell-keys-new');
      const g = await run(`const { VelmPasswords: V } = ChromeUtils.importESModule(velm.BASE + 'VelmPasswords.sys.mjs'), rows = () => [...$$('overlay', '#list .pass')], out = {};
        $('overlay', '.key-form .main').click(); await until(() => rows().length === 3, 'сохранить'); const kept = await Services.logins.searchLoginsAsync({ origin: 'https://new.example.net' }); out.kept = kept[0].password;
        const at = () => rows().find((x) => x.textContent.includes('vera') || x.textContent.includes('olga')); at().querySelector('.go').click(); await wait(400); at().querySelectorAll('.acts button')[1].click(); await wait(300); $('overlay', '.key-form [name=user]').value = 'olga'; $('overlay', '.key-form .main').click(); await until(() => at()?.textContent.includes('olga'), 'изменить');
        out.same = (await Services.logins.searchLoginsAsync({ origin: 'https://new.example.net' }))[0].password === out.kept;
        await wait(300); if (!at().classList.contains('open')) at().querySelector('.go').click(); await wait(400); const drop = [...at().querySelectorAll('.acts button')].at(-1); drop.click(); await wait(200); out.stays = rows().length; drop.click(); await until(() => rows().length === 2, 'удалить');
        rows()[0].querySelector('.go').click(); await wait(300); rows()[0].querySelectorAll('.inside .ic')[1].click(); await until(() => /Secret/.test($('overlay', '#list').textContent), 'виден'); key('overlay', 'Escape'); await until(() => !velm.popup); await wait(100); out.after = /Secret/.test($('overlay', '#list').textContent);
        velm.back(); for (const l of await Services.logins.getAllLogins()) await Services.logins.removeLoginAsync(l); return out`);
      assert.equal(g.kept, f.made); assert.deepEqual([g.same, g.stays, g.after], [true, 3, false]);
    });
    // Only the card: the translation itself needs the internet and is looked at in check.js.
    await step('карточка перевода', async () => {
      await open(home + '/english');
      const r = await run(`await until(() => !$('main', '#translate').hidden, 'кнопка перевода'); $('main', '#translate').click(); await wait(700); return [$('overlay', '#from span').textContent, $('overlay', '#to span').textContent, $('overlay', '#translate-go').disabled]`);
      shot('shell-translate-light'); assert.deepEqual(r, ['Английский', 'Русский', false]);
      const s = await run(`$('overlay', '#to').click(); await wait(400); const n = $$('overlay', '#tongues button').length; [...$$('overlay', '#tongues button')].find((b) => b.textContent === 'Польский').click(); await wait(300); const to = $('overlay', '#to span').textContent; key('overlay', 'Escape'); await until(() => !velm.popup); return [n > 20, to]`);
      assert.deepEqual(s, [true, 'Польский']);
      await open(home + '/long'); assert.ok(await run(`await wait(1500); return $('main', '#translate').hidden`), 'кнопка на русской странице');
    });
    await step('перевод выделенного: своя карточка', async () => {
      await open(home + '/english');
      const r = await run(`await SelectTranslationsPanel.open(null, mozInnerScreenX + 400, mozInnerScreenY + 300, 'Bread', true, SelectTranslationsPanel.getLangPairPromise('Bread is a baked food made from water and flour.')); await wait(600); const out = [$('overlay', '#from small').textContent, $('overlay', '#from span').textContent, $('overlay', '#to span').textContent, $('overlay', '#translate-always').hidden, !!document.getElementById('select-translations-panel')?.state?.startsWith('open')]; cmd('closePopup'); await wait(400); return out`);
      assert.deepEqual(r, ['Язык текста', 'Английский', 'Русский', true, false]);
    });
    // The mouse is synthesized by the window, so pressing, carrying and letting go take the way of a real one.
    const CARRY = `const T = () => $$('main', '.' + args[0] + ' .tab'), names = () => gBrowser.visibleTabs.map((t) => t.label[0]).join('');
      const mouse = (type, x, y) => { const f = velm.parts.main.el.getBoundingClientRect(); window.synthesizeMouseEvent(type, x + f.x, y + f.y, { button: 0, buttons: type == 'mouseup' ? 0 : 1, clickCount: type == 'mousemove' ? 0 : 1, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true }); };
      const mid = (e) => { const r = e.getBoundingClientRect(); return [r.x + Math.min(60, r.width / 2), r.y + r.height / 2]; };
      const carry = async (from, to) => { const [x, y] = mid(T()[from]), [X, Y] = Array.isArray(to) ? to : mid(T()[to]).map((v, i) => { const r = T()[to].getBoundingClientRect(), d = v - [x, y][i]; return Math.abs(d) < 2 ? v : v + Math.sign(d) * (i ? r.height : r.width) * .4; }); mouse('mousedown', x, y); for (let i = 1; i <= 12; i++) { mouse('mousemove', x + (X - x) * i / 12, y + (Y - y) * i / 12); await wait(16); } await wait(260); mouse('mouseup', X, Y); await wait(700); };`;
    await step('вкладка, брошенная у края страницы, встаёт рядом', async () => {
      const r = await run(CARRY + `cmd('layout', 'side'); while (gBrowser.tabs.length > 1) gBrowser.removeCurrentTab({ animate: false }); const old = gBrowser.selectedTab; for (const n of 'ABC') gBrowser.addTrustedTab('data:text/html,<title>' + n + '</title>' + n); gBrowser.selectedTab = gBrowser.tabs[1]; gBrowser.removeTab(old); await wait(900);
        const area = $('main', '#panes').getBoundingClientRect(), pair = () => gBrowser.selectedTab.splitview?.tabs.map((t) => t.label).join('') || gBrowser.selectedTab.label, out = [];
        await carry(1, [area.right - 60, 500]); await wait(500); out.push(pair()); cmd('split'); await wait(1000); gBrowser.selectedTab = gBrowser.visibleTabs.find((t) => t.label === 'A'); await wait(400);
        await carry(gBrowser.visibleTabs.findIndex((t) => t.label === 'C'), [area.x + 120, 500]); await wait(500); out.push(pair()); cmd('split'); await wait(1000); out.push($$('main', '.pane').length, document.querySelectorAll('[velm-seam]').length); return out`, ['tabs-side']);
      assert.deepEqual(r, ['AB', 'CA', 1, 0]);
    });
    await step('перетаскивание вкладок', async () => {
      const notes = [];
      for (const layout of ['side', 'top']) {
        const r = await run(CARRY + `cmd('layout', args[1]); const old = [...gBrowser.tabs]; for (const n of 'ABCD') gBrowser.addTrustedTab('data:text/html,<title>' + n + '</title>' + n); await wait(1200); old.forEach((t) => gBrowser.removeTab(t)); await wait(900);
          const o = [names()]; await carry(0, 2); o.push(names()); await carry(3, 0); o.push(names());
          const gone = gBrowser.visibleTabs[1].label; const area = $('main', '#panes').getBoundingClientRect(); await carry(1, [area.x + area.width / 2, 500]); let w; await until(() => (w = [...Services.wm.getEnumerator('navigator:browser')].find((x) => x != window))?.velm?.parts.main?.ready, 'новое окно'); await wait(600);
          o.push(names().length, w.gBrowser.selectedTab.label == gone); w.close(); await wait(500); window.focus(); return o;`, ['tabs-' + layout, layout]);
        assert.deepEqual(r, ['ABCD', 'BCAD', 'DBCA', 3, true], layout); notes.push(layout);
      }
      await run("cmd('layout', 'side'); cmd('new'); await wait(500)");
      return notes.join(', ');
    });
    await step('группы вкладок: мышью, имя, свёртывание, без панелей', async () => {
      const G = CARRY + `const list = () => [...$('main', '.' + args[0]).children].filter((e) => e.dataset.id || e.dataset.group), said = (e) => (e.dataset.group ? '[' + e.querySelector('.name').textContent + (e.classList.contains('folded') ? '-' : '') + ']' : (e.dataset.in ? '>' : '') + e.querySelector('.name').textContent), heads = () => list().map(said).join(' '), el = (n) => list().find((e) => e.querySelector('.name').textContent === n), side = args[0] === 'tabs-side';
        const drag = async (a, b, past = 0, hold = 320) => { const p = el(a).getBoundingClientRect(), q = b ? el(b).getBoundingClientRect() : p, x = p.x + p.width / 2, y = p.y + p.height / 2, X = side ? x : q.x + q.width / 2 + past, Y = side ? q.y + q.height / 2 + past : y; mouse('mousedown', x, y); for (let i = 1; i <= 12; i++) { mouse('mousemove', x + (X - x) * i / 12, y + (Y - y) * i / 12); await wait(16); } await wait(hold); mouse('mouseup', X, Y); await wait(650); };
        const call = async (name, way = 'Enter') => { let i; await until(() => (i = $('main', '.group input')) && i.matches(':focus'), 'поле имени'); i.value = name; i.dispatchEvent(new (velm.parts.main.win.KeyboardEvent)('keydown', { key: way, bubbles: true })); await wait(300); };`;
      for (const [list, layout] of [['tabs-side', 'side'], ['tabs-top', 'top']]) {
        const r = await run(G + `cmd('layout', args[1]); const old = [...gBrowser.tabs]; for (const n of 'ABCDE') gBrowser.addTrustedTab('data:text/html,<title>' + n + '</title>' + n); await wait(1000); gBrowser.selectedTab = gBrowser.tabs[old.length + (side ? 1 : 4)]; /* the one in front says its address at the top */ old.forEach((t) => gBrowser.removeTab(t)); await wait(700); if (!side) { $('main', '.tabs-top').scrollLeft = 0; await wait(300); }
          const o = []; await drag('A', 'B'); await call('Учёба'); o.push(heads()); await drag('C', 'Учёба'); o.push(heads()); await drag('A', 'B', side ? -8 : -40); o.push(heads());
          el('Учёба').querySelector('.open').click(); await wait(600); o.push(heads()); el('Учёба').querySelector('.open').click(); await wait(600); o.push(heads());
          const tone = gBrowser.tabGroups[0].color; el('Учёба').querySelector('.tone').click(); await until(() => velm.parts.overlay.win.document.activeElement.value === 'Учёба', 'карточка группы'); await wait(300); $('overlay', '.tint [data-tone=red]').click(); await wait(100); o.push(tone !== 'red' && gBrowser.tabGroups[0].color === 'red'); cmd('closePopup'); await wait(400); return o`, [list, layout]);
        assert.deepEqual(r, layout === 'side' ? ['[Учёба] >B >A C D E', '[Учёба] >B >A >C D E', '[Учёба] >A >B >C D E', '[Учёба-] >B D E', '[Учёба] >A >B >C D E', true] : r, JSON.stringify(r));
        assert.match(r[0], /^\[Учёба\] >B >A C/); assert.match(r[3], layout === 'side' ? /^\[Учёба-\] >B D/ : /^\[Учёба-\] D/);
        if (layout === 'side') {
          const s = await run(G + `const o = []; await drag('C', 'D', 22); o.push(heads()); await drag('Учёба', 'E', 30); o.push(heads()); 
            const p = el('B').getBoundingClientRect(); mouse('mousedown', p.x + 60, p.y + 18); for (let i = 1; i <= 8; i++) { mouse('mousemove', p.x + 60, p.y + 18 + i * 8); await wait(16); } await wait(200); mouse('mouseup', p.x + 60, p.y + 82); await wait(600); o.push(heads());
            cmd('split'); await wait(900); cmd('unchoose'); await wait(700); o.push(heads()); cmd('closeGroup', gBrowser.tabGroups[0].id); await wait(500); o.push(heads(), gBrowser.tabGroups.length); return o`, [list]);
          assert.deepEqual(s, ['[Учёба] >A >B D C E', 'D C E [Учёба] >A >B', 'D C E [Учёба] >A B', 'D C E [Учёба] >A B', 'D C E B', 0], JSON.stringify(s));
        } else await run("cmd('closeGroup', gBrowser.tabGroups[0].id); await wait(500)");
      }
      // Without panels the name is asked for on the card with the list.
      const n = await run(`cmd('layout', 'none'); for (const n of 'XY') gBrowser.addTrustedTab('data:text/html,<title>' + n + '</title>' + n); await wait(900); const [a, b] = [...gBrowser.tabs].slice(-2);
        cmd('popup', 'tabs'); await wait(500); const ids = [...$$('overlay', '.tabs .tab')].slice(-2).map((e) => Number(e.dataset.id)); cmd('joinTabs', { id: ids[1], mate: ids[0] }); let i; await until(() => (i = $('overlay', '.group input')) && i.matches(':focus'), 'имя в карточке'); i.value = 'Дом'; i.dispatchEvent(new (velm.parts.overlay.win.KeyboardEvent)('keydown', { key: 'Enter', bubbles: true })); await wait(300);
        const out = [a.group?.label, a.group === b.group]; cmd('closePopup'); cmd('closeGroup', a.group.id); await wait(400); return out`);
      assert.deepEqual(n, ['Дом', true]);
      await run("cmd('layout', 'side'); await wait(400)");
    });
    await step('полка «Потом»: туда, обратно, не из приватного окна', async () => {
      const r = await run(`const out = {}, put = () => [...$$('main', '.put .name')].map((e) => e.textContent); const put_ = async (b, text = 'Просто потом') => { b.click(); await until(() => document.getElementById('velm-tab-menu')?.state === 'open', 'меню времени'); const q = document.getElementById('velm-tab-menu'); [...q.children].find((i) => i.getAttribute('label') === text).doCommand(); q.hidePopup(); };
        for (const p of ['/one', '/two']) { cmd('visit', { url: args[0] + p, fresh: true }); await until(() => url() === args[0] + p && !gBrowser.selectedTab.hasAttribute('busy')); } cmd('new'); await until(() => url().endsWith('start.html')); await wait(400);
        const n = gBrowser.tabs.length, field = $('main', '.pane.start .search').getBoundingClientRect().y; const tiles = [...$$('main', '.tabs-side .tab.puts')]; await put_(tiles.at(-1).querySelector('.aside')); await until(() => put().length === 1, 'полка'); await wait(500); await put_(tiles.at(-2).querySelector('.aside')); await until(() => put().length === 2, 'вторая'); await wait(700);
        out.closed = n - gBrowser.tabs.length; out.still = Math.abs($('main', '.pane.start .search').getBoundingClientRect().y - field) < 1; out.drop = !!$('island', '[data-kind=later]'); out.file = (await IOUtils.readJSON(PathUtils.join(PathUtils.profileDir, 'velm-later.json'))).length; out.hidden = !$('main', '.flying'); return out`, [home]);
      shot('shell-shelf');
      assert.deepEqual(r, { closed: 2, still: true, drop: true, file: 2, hidden: true }, JSON.stringify(r));
      const s = await run(`const put = () => [...$$('main', '.put .name')].length, out = {}; $('island', '[data-kind=later] [data-act=back]').click(); await until(() => url().startsWith(args[0]), 'вернуть'); cmd('new'); await until(() => put() === 1, 'одна'); await wait(300); cmd('popup', 'library:settings/look'); await wait(700); const sw = $('overlay', '[data-set=shelfOn]'), box = $('main', '.shelf'); sw.click(); await until(() => !box.offsetWidth && sw.getAttribute('aria-checked') === 'false', 'полка спрятана'); sw.click(); await until(() => box.offsetWidth && sw.getAttribute('aria-checked') === 'true', 'полка снова видна'); cmd('closePopup'); await wait(400); $('main', '.put .take').click(); await until(() => url().startsWith(args[0]) && !$('main', '.put'), 'взять'); 
        cmd('later'); await until(() => $('main', '.tabs-side .tab')); await wait(400); cmd('popup', 'library:later'); await until(() => $$('overlay', '#list .row').length === 1, 'раздел'); $('overlay', '#list .row .x').click(); await until(() => $('overlay', '#list .empty'), 'пусто'); cmd('closePopup'); await wait(300); return true`, [home]);
      assert.equal(s, true);
    });
    await step('кнопки на вкладке нажимаются настоящей мышью: звезда, часы, крестик; луна уступает часам', async () => {
      const r = await run(`const out = {}, w = velm.parts.main.win, was = Services.prefs.getStringPref('velm.layout', 'side'), f = () => velm.parts.main.el.getBoundingClientRect();
        const m = (t, x, y, on = 0) => window.synthesizeMouseEvent(t, x, y, { button: 0, buttons: on, clickCount: t === 'mousemove' ? 0 : 1, inputSource: 1 }, { ignoreRootScrollFrame: true });
        const at = (el) => { const a = f(), r = el.getBoundingClientRect(); return [a.x + r.x + r.width / 2, a.y + r.y + r.height / 2]; };
        // Aimed once more when the cursor is there: under it the buttons of a tab may still move.
        const press = async (el) => { m('mousemove', ...at(el)); await wait(350); const [x, y] = at(el); m('mousemove', x, y); await wait(60); m('mousedown', x, y, 1); await wait(40); m('mouseup', x, y); await wait(700); };
        const address = 'https://example.com/?mouse', open = (front) => { const t = gBrowser.addTab(address, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() }); if (front) gBrowser.selectedTab = t; return t; };
        const starred = async () => !!(await PlacesUtils.bookmarks.fetch({ url: address }));
        cmd('layout', 'top'); const t = open(true); await until(() => $('main', '.tabs-top .tab.on .mark')?.offsetWidth && !t.hasAttribute('busy'), 'звезда', 12000); await wait(700);
        await press($('main', '.tabs-top .tab.on .mark')); out.given = await starred() && part('main').body.classList.contains('starred'); await press($('main', '.tabs-top .tab.on .mark')); out.taken = !(await starred());
        await press($('main', '.tabs-top .tab.on .shut')); out.shut = !t.isConnected || t.closing;
        for (const layout of ['side', 'top']) { cmd('layout', layout); const s = open(false); await until(() => !s.hasAttribute('busy'), 'сайт', 12000); await wait(700); gBrowser.discardBrowser(s, true); velm.push(); await wait(600); const el = [...part('main').querySelectorAll('.tabs-' + layout + ' .tab.asleep')].at(-1), a = f(), r = el.getBoundingClientRect(), see = (q) => +w.getComputedStyle(el.querySelector(q)).opacity; m('mousemove', a.x + 600, a.y + 500); await wait(350); const moon = see('.moon'); m('mousemove', a.x + r.x + r.width / 2, a.y + r.y + r.height / 2); await wait(450); out[layout] = moon === 1 && see('.moon') === 0 && see('.aside') > .5; await press(el.querySelector('.aside')); const q = document.getElementById('velm-tab-menu'); if (q?.state === 'open') { [...q.children].find((i) => i.getAttribute('label') === 'Просто потом').doCommand(); q.hidePopup(); await wait(600); } out[layout + 'Later'] = !s.isConnected || s.closing; }
        m('mousemove', 700, 600); cmd('layout', was); await ChromeUtils.importESModule(velm.BASE + 'VelmLater.sys.mjs').VelmLater.remove(address); await wait(300); out.empty = !(await IOUtils.readJSON(PathUtils.join(PathUtils.profileDir, 'velm-later.json'))).length; return out`);
      assert.deepEqual(r, { given: true, taken: true, shut: true, side: true, sideLater: true, top: true, topLater: true, empty: true }, JSON.stringify(r));
    });
    await step('свой голос: сначала спрашивает о скачивании', async () => {
      const r = await run(`const { VelmVoice: V } = ChromeUtils.importESModule(velm.BASE + 'VelmVoice.sys.mjs'); cmd('popup', 'library:settings'); await wait(700); $('overlay', '#own-voice').click(); for (let i = 0; i < 150 && !V.state.size && V.state.state != 'failed'; i++) await wait(100); await wait(200);
        const text = $('overlay', '#own-voice small').textContent, size = V.state.size; cmd('closePopup'); await wait(1500); return { text, size, state: V.state.state, own: V.own }`);
      assert.ok(r.size > 100, 'размер: ' + r.size); assert.match(r.text, /Нужно скачать/); assert.equal(r.state, ''); assert.equal(r.own, false);
      const words = await run(`cmd('popup', 'palette'); await wait(500); velm.emit('overlay', 'spoken', { state: 'on' }); velm.emit('overlay', 'spoken', { state: 'on', text: 'погода завтра', last: true }); await wait(400); const o = [$('overlay', '#query').value, $('overlay', '.palette .mic').classList.contains('listening')]; velm.emit('overlay', 'spoken', { state: 'off' }); cmd('closePopup'); await wait(300); return o`);
      assert.deepEqual(words, ['погода завтра', true]);
      return r.size + ' МБ';
    });
    await step('сон вкладок, таймер', async () => {
      await open('https://example.com/');
      await run(`cmd('new'); await wait(500); cmd('sleepOthers'); await until(() => $('main', '.tab.asleep'), 'спящая вкладка'); cmd('timer', 90); await until(() => $$('island', '.drip[data-kind=timer]').length); await wait(900); if (!/^1:[23]/.test($('island', '.drip[data-kind=timer] .text').textContent)) throw new Error($('island', '.drip[data-kind=timer] .text').textContent); cmd('live', { kind: 'timer', act: 'stop' }); $$('main', '.tab .open')[0].click(); await wait(500);`);
    });
    await step('приватное окно', async () => {
      const r = await run(`cmd('private'); let w; await until(() => (w = [...Services.wm.getEnumerator('navigator:browser')].find((x) => PrivateBrowsingUtils.isWindowPrivate(x)))?.velm?.parts.main?.ready); await wait(1500); const d = w.velm.parts.main.win.document; const out = [!!d.querySelector('.veil').offsetWidth, !!d.querySelector('.pane.start'), w.gBrowser.currentURI.spec]; return out`);
      shot('shell-private'); assert.equal(execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'icon-of.ps1'), '-Id', pid, '-Out', path.join(shots, 'icons-of-windows.png')]).toString().trim(), '2');
      assert.deepEqual(r.slice(0, 2), [true, true], r.join());
      await run(`[...Services.wm.getEnumerator('navigator:browser')].find((x) => PrivateBrowsingUtils.isWindowPrivate(x)).close(); await wait(800);`);
    });
    await step('вперёд появляется, когда есть куда, масштаб виден', async () => {
      await open(home + '/'); await open(home + '/music');
      const r = await run(`const on = (p) => $(p, '[data-cmd=forward]'), wide = (p) => Math.round(on(p).getBoundingClientRect().width), out = {}; await wait(500); out.before = [wide('main'), on('main').disabled];
        $('main', '[data-cmd=back]').click(); await until(() => gBrowser.canGoForward && !on('main').disabled, 'назад'); await wait(600); out.after = wide('main');
        on('main').click(); await until(() => url().endsWith('/music'), 'вперёд'); await wait(600); out.end = wide('main'); return out;`);
      assert.deepEqual(r, { before: [0, true], after: 34, end: 0 });
      const drop = "const drop = () => $$('island', '.drip[data-kind=zoom]').find((d) => !d.sinking), said = () => drop()?.querySelector('.text').textContent;";
      const z = await run(`${drop} const out = [], click = (act) => $('island', '.drip[data-kind=zoom] [data-act=' + act + ']').click();
        document.getElementById('cmd_fullZoomEnlarge').doCommand(); await until(() => said() === '110%', '110%'); await wait(900); const box = drop().getBoundingClientRect(), view = velm.parts.island.win.innerWidth; out.push(box.left >= 0 && box.right <= view, Math.round(box.width));
        click('enlarge'); await until(() => said() === '120%', '120%'); click('reduce'); await until(() => said() === '110%', 'снова 110%'); gBrowser.selectedBrowser.dispatchEvent(new CustomEvent('DoZoomReduce', { bubbles: true })); await until(() => said() === '100%', 'колесо');
        click('enlarge'); await until(() => said() === '110%', 'крупнее'); click('reset'); await until(() => said() === '100%', 'обычный размер'); await until(() => !drop(), 'капля ушла'); await wait(700); out.push($$('island', '.drip[data-kind=zoom]').length, ZoomManager.zoom); return out;`);
      assert.deepEqual([z[0], z[2], z[3]], [true, 0, 1]); assert.ok(z[1] > 120 && z[1] < 160, 'ширина ' + z[1]);
      // A site which remembers its size says nothing when it is opened.
      const quiet = await run(`${drop} FullZoom.enlarge(); await until(() => said(), 'капля'); await until(() => !drop(), 'ушла'); cmd('go', args[0]); await until(() => url().endsWith('/music?again')); await wait(700); const seen = !!drop(), kept = ZoomManager.zoom; FullZoom.reset(); await wait(300);
        cmd('layout', 'none'); await wait(900); cmd('back'); await until(() => gBrowser.canGoForward, 'назад в островке'); { const f = velm.parts.island.el.getBoundingClientRect(), i = $('island', '.island').getBoundingClientRect(); for (const k of [3, 0]) { window.synthesizeMouseEvent('mousemove', f.x + i.x + i.width / 2 + k, f.y + i.y + i.height / 2, { button: 0, buttons: 0, clickCount: 0, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true }); await wait(60); } await wait(1000); } FullZoom.enlarge(); await until(() => said() === '110%', '110% в островке'); await wait(1000);
        const edge = velm.parts.island.win.innerWidth, all = [$('island', '.island'), drop()].map((e) => e.getBoundingClientRect()); return [seen, kept, all.every((b) => b.left >= 0 && b.right <= edge), Math.round($('island', '[data-cmd=forward]').getBoundingClientRect().width)]`, [home + '/music?again']);
      shot('shell-zoom');
      await run("FullZoom.reset(); cmd('layout', 'side'); await wait(600)");
      assert.deepEqual(quiet, [false, 1.1, true, 34], JSON.stringify(quiet));
    });
    await step('меню правой кнопки у вкладки', async () => {
      await run(`gBrowser.removeAllTabsBut(gBrowser.selectedTab, { animate: false }); await wait(300)`);
      await open(home + '/one'); await run(`for (const u of args[0]) { cmd('visit', { url: u, fresh: true }); await until(() => url() === u && !gBrowser.selectedTab.hasAttribute('busy'), u); } await wait(500)`, [[home + '/two', home + '/music']]);
      const MENU = `const menu = () => document.getElementById('velm-tab-menu'), row = (n) => $$('main', '.tabs-side .tab')[n];
        const pick = async (n, label) => { const r = row(n).getBoundingClientRect(), w = velm.parts.main.win; row(n).dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, screenX: w.mozInnerScreenX + r.x + 20, screenY: w.mozInnerScreenY + r.y + 10, clientX: r.x + 20, clientY: r.y + 10 }));
          await until(() => menu()?.state === 'open', 'меню открыто'); const item = [...menu().children].find((i) => i.label === label), out = [...menu().children].filter((i) => i.label).map((i) => i.label + (i.hasAttribute('disabled') ? ' -' : ''));
          if (item) menu().activateItem(item); else menu().hidePopup(); await until(() => menu().state === 'closed', 'меню закрыто'); await wait(400); return out; };`;
      const r = await run(`${MENU} const out = {}, names = () => gBrowser.visibleTabs.map((t) => t.linkedBrowser.currentURI.filePath + (t.pinned ? '*' : '') + (t.muted ? '!' : ''));
        out.lines = await pick(0, 'нет такого'); await pick(2, 'Закрепить'); out.pinned = names(); out.sign = [row(0).classList.contains('pinned'), velm.parts.main.win.getComputedStyle(row(0).querySelector('.shut')).display];
        await pick(1, 'Выключить звук'); out.muted = names(); out.hush = row(1).classList.contains('hushed'); await pick(1, 'Дублировать'); await until(() => gBrowser.visibleTabs.length === 4 && url().endsWith('/one'), 'копия'); out.copy = names();
        return out;`);
      shot('shell-tab-menu');
      const z = await run(`${MENU} const names = () => gBrowser.visibleTabs.map((t) => t.linkedBrowser.currentURI.filePath + (t.pinned ? '*' : '')); await pick(3, 'Закрыть остальные'); const left = names(); await pick(0, 'Открепить'); const free = names(); await pick(0, 'Закрыть вкладку'); return [left, free, names()];`);
      assert.deepEqual(r.lines, ['Закрепить', 'Отложить на потом', 'Дублировать', 'Открыть отдельным окном', 'Открыть с другим входом', 'Выключить звук', 'Новая группа', 'Закрыть вкладку', 'Закрыть остальные', 'Вернуть закрытую вкладку', 'Настройки вкладок']);
      assert.deepEqual(r.pinned, ['/music*', '/one', '/two']); assert.deepEqual(r.sign, [true, 'none']); assert.deepEqual(r.muted, ['/music*', '/one!', '/two']); assert.equal(r.hush, true);
      assert.equal(r.copy.length, 4); assert.ok(r.copy[2].startsWith('/one'), r.copy.join());
      assert.deepEqual(z, [['/music*', '/two'], ['/music', '/two'], ['/two']]);
    });
    await step('орфография: русский, украинский, английский', async () => {
      const r = await run(`const C = Cc['@mozilla.org/spellchecker/engine;1'].getService(Ci.mozISpellCheckingEngine), had = C.getDictionaryList();
        cmd('popup', 'feedback'); await wait(500); const box = $('overlay', '#say'); box.spellcheck = true; box.focus(); const inline = box.editor.getInlineSpellChecker(true); inline.enableRealTimeSpell = true;
        await until(() => inline.spellChecker?.getCurrentDictionaries().length, 'словари'); const check = inline.spellChecker, used = check.getCurrentDictionaries(), one = C; one.dictionaries = used; const bad = ['привет', 'превет', 'дякую', 'дякуюю', 'hello', 'helo'].map((w) => !one.check(w)); cmd('closePopup'); return { had, used, bad };`);
      for (const name of ['x-velm-ru', 'x-velm-uk', 'x-velm-en']) assert.ok(r.had.includes(name) && r.used.includes(name), name + ': ' + r.had + ' / ' + r.used);
      assert.equal(r.bad.join(), 'false,true,false,true,false,true');
    });
    await step('островок встаёт над панелью сайта, переносится мышью и помнит место сайта', async () => {
      const other = home.replace('127.0.0.1', 'localhost');
      const TOOLS = `const el = velm.parts.island.el, f = () => el.getBoundingClientRect(), cap = () => { const r = $('island', '.island').getBoundingClientRect(), b = f(); return { x: Math.round(b.x + r.x + r.width / 2), low: Math.round(innerHeight - b.y - r.bottom), top: Math.round(b.y + r.y), w: Math.round(r.width) }; };
        const m = (t, x, y, on = 0) => window.synthesizeMouseEvent(t, x, y, { button: 0, buttons: on, clickCount: t === 'mousemove' ? 0 : 1, inputSource: 1 }, { ignoreRootScrollFrame: true });
        const mid = () => { const c = cap(), b = f(), r = $('island', '.island').getBoundingClientRect(); return [c.x, Math.round(b.y + r.y + r.height / 2)]; };
        const take = async (x, y, up = true) => { const [a, b] = mid(); m('mousemove', a, b); await wait(500); const [c, d] = mid(); m('mousedown', c, d, 1); for (let i = 1; i <= 12; i++) { m('mousemove', c + (x - c) * i / 12, d + (y - d) * i / 12, 1); await wait(16); } await wait(250); if (up) { m('mouseup', x, y); await wait(60); m('mousemove', innerWidth / 2, innerHeight / 2); await wait(1300); } };
        const calm = async () => { m('mousemove', innerWidth / 2, innerHeight / 2); await wait(900); }, W = innerWidth, H = innerHeight, saved = () => Services.prefs.getStringPref('velm.island.places', '');`;
      await run(`Services.prefs.clearUserPref('velm.island.places'); cmd('layout', 'none'); await wait(500)`);
      const lows = {};
      for (const name of ['plain', 'player', 'chat', 'plain']) { await open(home + '/' + name); lows[name] = await run(TOOLS + 'await calm(); await wait(1200); return cap().low'); }
      assert.deepEqual(lows, { plain: 20, player: 88, chat: 74 }, JSON.stringify(lows));
      await open(home + '/player');
      const r = await run(TOOLS + `const out = {}; await calm(); await wait(1200); shotReady = true;
        cmd('popup', 'menu'); await wait(700); const over = (sel) => { const r = $('overlay', sel).getBoundingClientRect(), c = cap(); return [Math.round(innerHeight - r.bottom - c.low - c.top * 0) , r.top >= 0]; }; out.menu = Math.round(innerHeight - $('overlay', '.menu').getBoundingClientRect().bottom); cmd('closePopup'); await wait(500);
        await take(100, 60); out.left = cap(); out.pref = saved(); out.opened = velm.popup?.kind || ''; out.slots = !!document.getElementById('velm-slots');
        cmd('popup', 'menu'); await wait(700); { const r = $('overlay', '.menu').getBoundingClientRect(); out.menuUp = [Math.round(r.x), Math.round(r.y)]; } cmd('closePopup'); await wait(500);
        cmd('popup', 'palette'); await wait(800); { const r = $('overlay', '.palette').getBoundingClientRect(); out.search = [Math.round(r.x), Math.round(r.y)]; } cmd('closePopup'); await wait(500);
        await take(W - 100, H - 60, false); key('', 'Escape', {}, 'Escape'); await wait(700); m('mouseup', W - 100, H - 60); await calm(); out.esc = [cap().x === out.left.x, saved() === out.pref, el.style.transform]; return out;`.replace('shotReady = true;', ''));
      const there = await (async () => { await open(other + '/player'); return run(TOOLS + 'await calm(); await wait(1200); return cap()'); })();
      await open(home + '/player');
      const back = await run(TOOLS + `const out = {}; await calm(); await wait(1200); out.kept = cap(); await take(W - 100, H - 100); out.right = cap(); out.gap = Math.round(W - f().x - $('island', '.island').getBoundingClientRect().right); await take(W / 2, H - 100); out.home = cap(); out.pref = saved(); m('mousemove', ...mid()); await wait(500); const b = $('island', '.island [data-value=menu]').getBoundingClientRect(), p = f(); m('mousemove', p.x + b.x + b.width / 2, p.y + b.y + b.height / 2); m('mousedown', p.x + b.x + b.width / 2, p.y + b.y + b.height / 2, 1); m('mousemove', p.x + b.x + b.width / 2 + 3, p.y + b.y + b.height / 2, 1); m('mouseup', p.x + b.x + b.width / 2 + 3, p.y + b.y + b.height / 2); await wait(600); out.pressed = velm.popup?.kind || ''; cmd('closePopup'); await wait(400); await calm(); cmd('layout', 'side'); await wait(500); out.W = W; return out`);
      const all = JSON.stringify({ r, there, back });
      assert.equal(r.menu, 146, all); assert.deepEqual([r.left.top, r.pref, r.opened, r.slots], [14, JSON.stringify({ [new URL(home).host]: '-1up' }), '', false], all); assert.ok(r.left.x < 120, all);
      assert.deepEqual([r.menuUp, r.search, r.esc], [[16, 70], [16, 14], [true, true, '']], all);
      assert.equal(there.low, 88, all); assert.ok(Math.abs(there.x - back.W / 2) < 2, all);
      assert.deepEqual([back.kept.top, back.kept.x], [r.left.top, r.left.x], all); assert.deepEqual([back.right.low, back.gap], [88, 16], all);
      assert.deepEqual([back.home.low, back.pref, back.pressed], [88, '{}', 'menu'], all); assert.ok(Math.abs(back.home.x - back.W / 2) < 2, all);
    });
    await step('островок сжимается, только когда мышь ушла подальше, на маленьком одно имя', async () => {
      const r = await run(`const I = $('island', '.island'), el = velm.parts.island.el, box = () => { const r = I.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.x + r.x + r.width / 2, y: b.y + r.y, h: r.height }; }, m = (x, y) => window.synthesizeMouseEvent('mousemove', x, y, { button: 0, buttons: 0, clickCount: 0, inputSource: 1 }, { ignoreRootScrollFrame: true }), big = () => !I.classList.contains('compact'), out = {};
        cmd('layout', 'none'); m(300, 200); await wait(1300); out.name = [...I.children].filter((e) => e.offsetWidth > 1 && getComputedStyle(e).opacity > 0).every((e) => e.id === 'address' || !e.textContent.trim() && !e.querySelector('.ic')) || [...I.querySelectorAll('.ic')].every((e) => e.offsetWidth === 0);
        const b = box(); m(b.x - 3, b.y + b.h / 2); m(b.x, b.y + b.h / 2); await wait(900); out.open = big(); m(b.x, box().y - 60); await wait(1500); out.near = big(); m(b.x, box().y - 130); await wait(600); out.far = big(); await wait(500); cmd('layout', 'side'); await wait(500); return out`);
      assert.deepEqual(r, { name: true, open: true, near: true, far: false }, JSON.stringify(r));
    });
    await step('свои горячие клавиши: занятую и простую не берёт, новая работает, старая молчит, обычные возвращаются', async () => {
      await open(home + '/long');
      const r = await run(`const out = {}, row = (id) => $('overlay', '.keys [data-id=' + id + ']'), said = (id) => row(id).querySelector('small').textContent, name = (id) => row(id).querySelector('.chord').textContent, snap = () => part('overlay').body.classList.contains('show-snap'), pref = (n) => Services.prefs.getStringPref(n, '');
        const press = async (...k) => { key('overlay', ...k); await wait(120); }, hear = async (id) => { row(id).focus(); row(id).click(); await wait(100); };
        cmd('popup', 'library:keys'); await wait(700); await hear('snap'); out.asks = said('snap'); await press('KeyA', {}, 'a'); out.plain = said('snap'); await press('KeyT', { ctrlKey: true }, 't'); out.velm = said('snap'); await press('KeyU', { ctrlKey: true }, 'u'); out.engine = said('snap'); await press('Escape', {}, 'Escape'); out.cancel = [said('snap'), pref('velm.snap.key'), !!velm.popup];
        await hear('snap'); await press('KeyY', { altKey: true, ctrlKey: true }, 'y'); out.done = [said('snap'), pref('velm.snap.key'), name('snap'), row('snap').nextElementSibling.hidden];
        await hear('new'); await press('KeyE', { altKey: true, ctrlKey: true }, 'e'); await hear('split'); await press('KeyT', { ctrlKey: true }, 't'); out.swap = [name('new'), name('split')]; cmd('closePopup'); await wait(400);
        key('', 'F8', {}, 'F8'); await wait(400); out.f8 = snap(); key('', 'KeyY', { altKey: true, ctrlKey: true }, 'y'); await until(snap, 'своя клавиша'); cmd('closePopup'); await wait(400);
        const n = gBrowser.tabs.length; key('', 'KeyE', { altKey: true, ctrlKey: true }, 'e'); await wait(500); out.tab = gBrowser.tabs.length - n; gBrowser.removeTab(gBrowser.selectedTab); await wait(400);
        cmd('popup', 'library:keys'); await wait(600); row('new').nextElementSibling.click(); await wait(200); out.back = [name('new'), name('split')]; $('overlay', '#keys-usual').click(); await wait(200); out.usual = [name('split'), name('snap'), pref('velm.keys'), pref('velm.snap.key'), $('overlay', '#keys-usual').hidden]; cmd('closePopup'); await wait(400); return out`);
      const ask = 'Нажмите новое сочетание. Esc отменяет.';
      assert.deepEqual(r, { asks: ask, plain: 'Этим печатают текст. Добавьте Ctrl или Alt.', velm: 'Ctrl + T уже занято. Попробуйте другое.', engine: 'Ctrl + U уже занято. Попробуйте другое.', cancel: ['', '', true], done: ['Готово', 'Ctrl+Alt+KeyY', 'CtrlAltY', false], swap: ['CtrlAltE', 'CtrlT'], f8: false, tab: 1, back: ['CtrlT', 'CtrlAltE'], usual: ['Ctrl\\', 'F8', '', '', true] }, JSON.stringify(r));
    });
    await step('закладки: папки, перетаскивание, имя; история по сайтам и очистка за час', async () => {
      const r = await run(`const B = PlacesUtils.bookmarks, out = {}, rows = () => [...$$('overlay', '#list > .row')], by = (t) => rows().find((e) => e.querySelector('.title').textContent === t);
        const names = () => rows().map((e) => (e.dataset.shelf ? '*' : e.classList.contains('deep') ? '-' : '') + e.querySelector('.title').textContent).join(' ');
        await B.eraseEverything(); const f = await B.insert({ type: B.TYPE_FOLDER, parentGuid: B.unfiledGuid, title: 'Рецепты' }); let n = 0;
        for (const [p, t] of [[f.guid, 'Хлеб'], [f.guid, 'Пирог'], [B.unfiledGuid, 'Первая'], [B.unfiledGuid, 'Вторая'], [B.unfiledGuid, 'Третья']]) await B.insert({ parentGuid: p, title: t, url: 'https://site' + n++ + '.example/' });
        await wait(400); cmd('popup', 'library:bookmarks'); await until(() => rows().length === 4, 'список'); await wait(600); out.shut = names(); by('Рецепты').querySelector('.go').click(); await until(() => rows().length === 6, 'папка'); await wait(500);
        const W = velm.parts.overlay.win, fr = W.frameElement.getBoundingClientRect(), M = (type, x, y, on) => window.synthesizeMouseEvent(type, x + fr.x, y + fr.y, { button: 0, buttons: on, clickCount: type === 'mousemove' ? 0 : 1, pressure: 0, inputSource: 1 }, { ignoreRootScrollFrame: true });
        const drag = async (t, to, k) => { const b = by(t).getBoundingClientRect(), g = by(to).getBoundingClientRect(), x = b.x + 200, y = b.y + b.height / 2, end = g.y + g.height * k; M('mousemove', x, y, 0); M('mousedown', x, y, 1); for (let i = 1; i <= 6; i++) { M('mousemove', x, y + (end - y) * i / 6, 1); await wait(20); } M('mouseup', x, end, 0); await wait(800); };
        await drag('Третья', 'Рецепты', .5); out.into = names(); await drag('Третья', 'Хлеб', .2); out.first = names(); await drag('Хлеб', 'Вторая', .2); out.outside = names(); out.stays = velm.popup?.kind;
        cmd('newFolder'); await until(() => $('overlay', '.naming'), 'имя'); const i = $('overlay', '.naming'); i.value = 'Поездка'; i.blur(); await wait(700); by('Рецепты').querySelector('.ic.x').click(); await wait(800); out.left = names().split(' ').sort().join(' ');
        cmd('closePopup'); await PlacesUtils.history.clear(); const now = Date.now(), v = (u, t, ago) => ({ url: u, title: t, visits: [{ date: new Date(now - ago) }] });
        await PlacesUtils.history.insertMany([1, 2, 3, 4].map((n) => v('https://video.example/' + n, 'Ролик' + n, n * 60000)).concat([v('https://news.example/a', 'Новости', 90000), v('https://wiki.example/old', 'Старая', 50 * 36e5)]));
        await wait(400); cmd('popup', 'library:history'); await until(() => rows().length === 3, 'история'); out.sites = names(); $('overlay', '#list .fold .go').click(); await wait(400); out.pages = rows().length;
        $('overlay', '#wipe').click(); await wait(400); out.kinds = $$('overlay', '.wiping [role=switch]').length; $('overlay', '.wiping .main').click(); await until(() => !$('overlay', '.wiping') && rows().length === 1, 'очистка'); out.after = names();
        await PlacesUtils.history.clear(); await B.eraseEverything(); cmd('closePopup'); await wait(400); return out`);
      assert.deepEqual(r, { shut: '*Рецепты Третья Вторая Первая', into: '*Рецепты -Хлеб -Пирог -Третья Вторая Первая', first: '*Рецепты -Третья -Хлеб -Пирог Вторая Первая', outside: '*Рецепты -Третья -Пирог Хлеб Вторая Первая', stays: 'library', left: '*Поездка Вторая Первая Пирог Третья Хлеб', sites: 'video.example Новости Старая', pages: 7, kinds: 3, after: 'Старая' }, JSON.stringify(r));
    });
    await step('копия Velm: сделать, запереть паролем, вернуть; метки у слабых паролей', async () => {
      const r = await run(`const out = {}, B = PlacesUtils.bookmarks, load = (n) => ChromeUtils.importESModule(velm.BASE + n + '.sys.mjs')[n], V = load('VelmPasswords'), C = load('VelmCopy'), S = load('VelmLater'), { LoginHelper: L } = ChromeUtils.importESModule('resource://gre/modules/LoginHelper.sys.mjs'), was = L.requestReauth;
        const dir = PathUtils.join(PathUtils.profileDir, 'copies'), button = (t) => [...$$('overlay', '#list button')].find((b) => b.textContent === t), clean = async () => { for (const p of await V.list()) await V.remove(p.id); };
        L.requestReauth = async () => ({ isAuthorized: true }); Services.prefs.setStringPref('velm.copy.dir', dir);
        try {
          await clean(); await B.eraseEverything(); for (const [s, w] of [['one.example', 'same-Pass-99'], ['two.example', 'same-Pass-99'], ['weak.example', 'abc12'], ['xgood.example', 'Tr0ub4dor-long-x']]) await V.save({ site: s, user: 'anna', password: w });
          cmd('popup', 'library:passwords'); await until(() => $$('overlay', '#list .pass').length === 4, 'пароли'); out.marks = [...$$('overlay', '#list .pass')].map((e) => e.querySelector('.weak')?.textContent || '-').join(' ');
          const f = await B.insert({ type: B.TYPE_FOLDER, parentGuid: B.unfiledGuid, title: 'Рецепты' }); await B.insert({ parentGuid: f.guid, title: 'Хлеб', url: 'https://bread.example/' }); await S.add({ url: 'https://later.example/', title: 'Потом' });
          cmd('closePopup'); await wait(300); cmd('popup', 'library:copy'); await until(() => button('Задать пароль'), 'страница копии'); button('Задать пароль').click(); await wait(200); const i = $('overlay', '.ask-word input'); i.value = 'long-word-1'; i.form.requestSubmit(); await until(() => button('Убрать'), 'пароль');
          button('Сделать сейчас').click(); await until(async () => (await C.files()).length === 1, 'файл'); await wait(400); const file = (await C.files())[0].path; out.leak = /same-Pass|Tr0ub/.test(await IOUtils.readUTF8(file)); out.said = $('overlay', '#copy-said').textContent;
          await B.eraseEverything(); await S.remove('https://later.example/'); await clean(); out.wrong = await C.bring(file, 'not this'); velm.copyFile = file; cmd('copyBack', { password: '' }); await until(() => $('overlay', '.ask-word.back'), 'вопрос'); const w = $('overlay', '.ask-word.back input'); w.value = 'long-word-1'; w.form.requestSubmit(); await until(() => $('overlay', '#copy-said').textContent.startsWith('Вернулось'), 'возврат');
          out.back = $('overlay', '#copy-said').textContent.replace(/ · Настройки$/, ''); out.tree = (await PlacesUtils.promiseBookmarksTree(B.unfiledGuid)).children.map((c) => c.title + ':' + c.children?.map((x) => x.title)).join(); const twice = await C.bring(file, 'long-word-1'); out.twice = twice.marks + twice.later + twice.passwords;
          const bad = PathUtils.join(PathUtils.profileDir, 'bad.json'); await IOUtils.writeUTF8(bad, '[]'); out.bad = await C.bring(bad);
          for (const n of ['2020-01-01', '2020-01-02', '2020-01-03']) await IOUtils.writeUTF8(PathUtils.join(dir, 'Velm ' + n + '.json'), '{}'); await IOUtils.writeUTF8(PathUtils.join(dir, 'mine.json'), '{}'); await C.make(); const left = (await IOUtils.getChildren(dir)).map((p) => PathUtils.filename(p)); out.left = [left.length, left.includes('mine.json'), left.includes('Velm 2020-01-01.json')];
        } finally { L.requestReauth = was; await C.lock(''); Services.prefs.clearUserPref('velm.copy.dir'); await clean(); await B.eraseEverything(); await S.remove('https://later.example/'); cmd('closePopup'); await wait(400); }
        return out`);
      assert.deepEqual(r, { marks: 'Повтор Повтор Слабый -', leak: false, said: 'Копия готова', wrong: 'wrong', back: 'Вернулось: Закладки 1 · Потом 1 · Пароли 4', tree: 'Рецепты:Хлеб', twice: 0, bad: 'file', left: [4, true, false] }, JSON.stringify(r));
    });
    await step('поиск: закрытые вкладки, поиск внутри сайта, счёт, свой поисковик', async () => {
      await open(home + '/long');
      const r = await run(`const out = {}, type = async (t) => { cmd('closePopup'); await wait(300); cmd('popup', 'palette'); await wait(300); const f = $('overlay', '.palette input'); f.value = t; f.oninput(); await wait(250); return [...$('overlay', '.palette .chosen .words').children].map((e) => e.textContent).join(' / ').replace(/\\u00a0/g, ' '); };
        cmd('visit', { url: args[0] + '/one', fresh: true }); await until(() => gBrowser.selectedBrowser.currentURI.spec.endsWith('/one')); await wait(500); gBrowser.removeTab(gBrowser.selectedTab); await wait(700); const n = gBrowser.tabs.length;
        out.sum = await type('340 * 12'); let got = ''; const real = velm.copy; velm.copy = (t) => { got = t; }; $('overlay', '.palette .chosen').click(); await wait(500); velm.copy = real; out.got = [got, $$('island', '[data-kind=said]').map((e) => e.textContent.trim()).join()];
        out.share = await type('200 + 15%'); out.date = await type('24/7'); out.unit = await type('100 кг в фунтах'); out.yt = await type('yt котики');
        out.closed = await type('закрытые'); $('overlay', '.palette .chosen').click(); await wait(700); out.back = [gBrowser.tabs.length - n, gBrowser.selectedBrowser.currentURI.spec.endsWith('/one')]; gBrowser.removeTab(gBrowser.selectedTab);
        cmd('popup', 'library:settings/find'); await wait(700); $('overlay', '#engine').click(); await wait(300); out.list = $$('overlay', '#engines button').map((b) => b.textContent).join(); $('overlay', '#pick-own').click(); await wait(300); const f = $('overlay', '#own-engine'), e = f.elements, go = () => f.querySelector('.main').click(); e.name.value = 'Моя'; e.word.value = 'моя'; e.url.value = 'https://example.com/'; go(); await wait(100); out.bad = [e.url.classList.contains('wrong'), f.hidden]; e.url.value = 'https://example.com/?s=%s&x=1'; go(); await wait(700);
        const { SearchService: S } = ChromeUtils.importESModule('moz-src:///toolkit/components/search/SearchService.sys.mjs'); out.own = [f.hidden, $('overlay', '#engine span').textContent, S.defaultEngine.name, VelmAddress.parseAddress('a b', 'own').url]; cmd('ownEngine', null); await wait(600); out.gone = [$('overlay', '#engine span').textContent, S.defaultEngine.name]; cmd('closePopup'); await wait(300); return out`, [home]);
      assert.deepEqual(r, { sum: '340 * 12 = 4 080', got: ['4080', 'Скопировано: 4080'], share: '200 + 15% = 230', date: '24/7', unit: '100 кг = 220,46 фнт', yt: 'котики / Искать в YouTube', closed: r.closed, back: [1, true], list: 'Google,DuckDuckGo,Bing,Brave,Ecosia,Startpage,Свой поиск', bad: [true, false], own: [true, 'Моя', 'Моя', 'https://example.com/?s=a%20b&x=1'], gone: ['Google', 'Google'] }, JSON.stringify(r));
      assert.match(r.closed, /только что/);
    });
    await step('размер Velm меняется, страницы остаются прежними; тема по часам', async () => {
      await open(home + '/long');
      const r = await run(`const b = () => gBrowser.selectedBrowser, page = () => window.devicePixelRatio * b().fullZoom, was = page(), out = [], w = innerWidth; for (const v of ['large', 'huge', 'usual']) { cmd('set', { key: 'size', value: v }); await wait(900); out.push([innerWidth < w, Math.abs(page() / was - 1) < 0.012, ZoomManager.zoom]); }
        const h = new Date().getHours(), dark = () => velm.parts.main.win.matchMedia('(prefers-color-scheme:dark)').matches; cmd('set', { key: 'theme', value: 'time' }); cmd('set', { key: 'themeFrom', value: h }); cmd('set', { key: 'themeTo', value: (h + 2) % 24 }); await wait(300); out.push(dark()); cmd('set', { key: 'themeFrom', value: (h + 1) % 24 }); await wait(300); out.push(dark()); cmd('set', { key: 'theme', value: 'light' }); await wait(200); return out`);
      assert.deepEqual(r, [[true, true, 1], [true, true, 1], [false, true, 1], true, false], JSON.stringify(r));
    });
    await step('снимок страницы: часть, видимое, вся', async () => {
      await open(home + '/long');
      const TAKE = `const pics = async () => (await IOUtils.getChildren(args[0])).filter((f) => f.endsWith('.png')), drip = () => $$('island', '.drip[data-kind=shot]').find((d) => !d.sinking), said = () => drop = drip()?.querySelector('.text').textContent; let drop;
        const save = async () => { await until(() => said() === 'Снимок скопирован', 'скопирован'); const had = await pics(); drip().querySelector('.ic[data-act=save]').click(); await until(() => said() === 'Снимок сохранён', 'сохранён'); const file = (await pics()).find((f) => !had.includes(f)), b = await createImageBitmap(new Blob([await IOUtils.read(file)])); drip().querySelector('[data-act=hide]').click(); await until(() => !drip(), 'капля ушла'); return [b.width, b.height]; };`;
      const r = await run(`${TAKE} const { BrowserUtils: B } = ChromeUtils.importESModule('resource://gre/modules/BrowserUtils.sys.mjs'), real = B.copyImageToClipboard; let copied = 0; B.copyImageToClipboard = (b) => { copied += b.byteLength > 100; }; // the clipboard of the person stays as it is
        try { const out = {}, D = devicePixelRatio, o = velm.parts.overlay.win, box = gBrowser.selectedBrowser.getBoundingClientRect(); out.box = [box.width * D, box.height * D].map(Math.round);
        key('', 'KeyS', { ctrlKey: true, shiftKey: true }, 'S'); document.getElementById('key_screenshot').doCommand(); await wait(500); out.old = part('overlay').body.classList.contains('show-snap'); key('', 'F8', {}, 'F8'); await until(() => part('overlay').body.classList.contains('show-snap'), 'открылось'); await wait(500);
        const cut = $('overlay', '#cut'); cut.setPointerCapture = () => {}; const go = (t, x, y) => cut.dispatchEvent(new o.PointerEvent(t, { clientX: x, clientY: y, bubbles: true, button: 0, pointerId: 1 })); const x = box.x + 40, y = box.y + 40;
        go('pointerdown', x, y); go('pointermove', x + 200, y + 100); go('pointerup', x + 200, y + 100); out.area = await save(); out.want = [200 * D, 100 * D].map(Math.round);
        cmd('snap', { kind: 'seen' }); out.seen = await save(); cmd('snap', { kind: 'whole' }); out.whole = await save();
        cmd('popup', 'snap'); await wait(400); key('overlay', 'Escape', {}, 'Escape'); await wait(400); out.closed = !part('overlay').body.classList.contains('show-snap'); out.clip = copied; return out; } finally { B.copyImageToClipboard = real; }`, [loads]);
      const near = (a, b, d, what) => assert.ok(Math.abs(a[0] - b[0]) <= d && Math.abs(a[1] - b[1]) <= 3, what + ': ' + a + ' и ' + b);
      assert.equal(r.old, false, 'Ctrl+Shift+S ещё занято');
      near(r.area, r.want, 2, 'часть'); near(r.seen, r.box, 24, 'видимое'); assert.ok(r.whole[1] > r.seen[1] * 3, 'вся: ' + r.whole); assert.deepEqual([r.closed, r.clip], [true, 3]);
    });
    await step('видео на весь экран и обратно', async () => {
      await open(home + '/full');
      const rect = `const b = gBrowser.selectedBrowser.getBoundingClientRect(); return [b.x, b.y, b.width - innerWidth, b.height - innerHeight].map(Math.round)`;
      await run('window.focus(); Services.focus.activeWindow = window; await wait(300)'); // on a hidden desktop Windows gives nobody the focus back
      const before = await run(rect);
      await run(`gBrowser.selectedBrowser.messageManager.loadFrameScript('data:,' + encodeURIComponent('content.document.notifyUserGestureActivation(); content.document.body.requestFullscreen()'), false); await until(() => document.fullscreenElement && window.fullScreen); await wait(1500);`);
      const full = await run(rect); shot('shell-full');
      const seen = await run(`return ['velm-main', 'velm-island', 'velm-corner'].filter((id) => { const e = document.getElementById(id); return e.checkVisibility({ visibilityProperty: true }) && id !== 'velm-main'; })`);
      await run(`document.exitFullscreen(); await until(() => !window.fullScreen); await wait(1200);`);
      assert.deepEqual(full, [0, 0, 0, 0]); assert.deepEqual(await run(rect), before); assert.deepEqual(seen, []);
    });
    await step('ошибки Velm в журнале', async () => {
      const list = await velm.chrome(`const own = Cc['@mozilla.org/consoleAPI-storage;1'].getService(Ci.nsIConsoleAPIStorage).getEvents().map((e) => e.wrappedJSObject || e).filter((e) => e.level === 'error' && /^velm/.test(String(e.arguments?.[0]))).map((e) => [...e.arguments].map(String).join(' ').slice(0, 220)); return own.concat(Services.console.getMessageArray().filter((m) => !(m instanceof Ci.nsIScriptError && m.flags & Ci.nsIScriptError.warningFlag)).filter((m) => /content\\/velm|velm[:.-]/.test(m instanceof Ci.nsIScriptError ? m.sourceName + m.errorMessage : m.message || '')).map((m) => (m.errorMessage || m.message).slice(0, 220) + ' ' + (m.sourceName || '') + ':' + (m.lineNumber || '')))`);
      assert.deepEqual([...new Set(list)], []);
    });
    if (process.env.COVER) fs.writeFileSync(process.env.COVER, (await run('return [...window.velmCalled].sort()')).join('\n'));
    await velm.send('Marionette:Quit', { flags: ['eForceQuit'] }).catch(() => {});
  } catch (error) { failed++; console.log(error); }
  await Promise.race([new Promise((done) => child.on('exit', done)), sleep(8000)]);
  if (child.exitCode === null) child.kill();
  await sleep(500);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  if (!ran) failed = 1;
  console.log(!ran ? 'Нет таких шагов: ' + only.join(', ') : failed ? 'Не прошло: ' + failed : 'Готово, шагов: ' + ran);
  process.exit(failed ? 1 : 0);
})();
