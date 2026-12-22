// Measures speed on a heavy profile: 30 tabs, 5000 history lines, a page that changes all the time.
const { _electron } = require('playwright-core');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'velm-test-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = {};

(async () => {
  const server = http.createServer((q, r) => {
    r.setHeader('content-type', 'text/html; charset=utf-8');
    // Tracker-like requests and title changes: what a busy news site does to the browser around it.
    r.end(`<!doctype html><title>Busy</title><body><h1>${q.url}</h1>${'<p>text</p>'.repeat(3000)}<script>
      let n = 0; if (location.pathname === '/busy') setInterval(() => { document.title = 'Busy ' + ++n; new Image().src = 'https://www.google-analytics.com/collect?v=' + n; new Image().src = 'https://securepubads.g.doubleclick.net/x?' + n; }, 4);
    </script>`);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const now = Date.now();
  fs.writeFileSync(path.join(profile, 'history.json'), JSON.stringify(Array.from({ length: 5000 }, (_, i) => ({ url: `https://site${i}.example.com/%D1%81%D1%82%D0%B0%D1%82%D1%8C%D1%8F/${i}?q=${i}`, title: 'Статья номер ' + i, color: null, time: now - i * 60000 }))));
  fs.writeFileSync(path.join(profile, 'velm.json'), JSON.stringify({ active: 0, tabs: Array.from({ length: 30 }, (_, i) => ({ url: `${base}/${i}`, title: 'Вкладка ' + i, color: '#2e7d5b' })) }));
  const cache = path.join(process.env.APPDATA || '', 'velm', 'filters.bin'); // as on an ordinary start, not the first one
  if (fs.existsSync(cache)) fs.copyFileSync(cache, path.join(profile, 'filters.bin'));

  const started = Date.now();
  const app = await _electron.launch({ args: ['--user-data-dir=' + profile, path.join(__dirname, '..')], timeout: 30000, colorScheme: null });
  const part = (name, code) => app.evaluate(({ webContents }, [name, code]) => webContents.getAllWebContents().find((w) => w.getURL().endsWith('#' + name)).executeJavaScript(code, true), [name, code]);
  const until = async (check) => { const end = Date.now() + 15000; while (Date.now() < end) { if (await check().catch(() => false)) return Date.now(); await sleep(15); } throw new Error('timeout ' + check); };
  try {
    report['окно на экране, мс'] = await until(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isVisible())) - started;
    report['первая страница готова, мс'] = await until(() => part('main', 'state.tabs[0].title === "Busy" && !state.tabs[0].loading')) - started;
    await sleep(1500);

    const watch = () => app.evaluate(({ BrowserWindow }) => {
      const { monitorEventLoopDelay } = process.getBuiltinModule('node:perf_hooks');
      const win = BrowserWindow.getAllWindows()[0];
      globalThis.lag = monitorEventLoopDelay({ resolution: 5 });
      globalThis.sent = 0;
      for (const c of [win.webContents, ...win.contentView.children.map((v) => v.webContents)]) if (!c.counted) { c.counted = true; const send = c.send.bind(c); c.send = (...a) => { globalThis.sent++; send(...a); }; }
      globalThis.cpu = process.cpuUsage();
      globalThis.lag.enable();
    });
    const read = () => app.evaluate(() => { lag.disable(); const c = process.cpuUsage(cpu); return { max: Math.round(lag.max / 1e6), p99: Math.round(lag.percentile(99) / 1e6), sent, cpu: Math.round((c.user + c.system) / 1000) }; });
    const frames = (name, ms) => part(name, `new Promise((done) => { const gaps = []; let last = performance.now(); const end = last + ${ms}; const f = (t) => { gaps.push(t - last); last = t; t < end ? requestAnimationFrame(f) : done({ frames: gaps.length, worst: Math.round(Math.max(...gaps.slice(2))), slow: gaps.slice(2).filter((g) => g > 25).length }); }; requestAnimationFrame(f); })`);

    await watch(); await sleep(3000);
    report['покой 3 с'] = await read();

    await part('main', `velm.send('go', ${JSON.stringify(base + '/busy')})`);
    await sleep(800);
    await watch();
    report['кадры интерфейса, шумная страница'] = await frames('main', 3000);
    report['шумная страница 3 с'] = await read();

    await part('main', `velm.send('go', ${JSON.stringify(base + '/0')})`);
    await sleep(800);
    report['подсказки по истории, мс'] = await part('overlay', `(async () => { const times = []; for (const q of ['с', 'ст', 'нетакого', 'site4999', 'номер 42']) { const t = performance.now(); await new Promise((done) => { velm.on('found', ({ text }) => { if (text === q) done(); }); velm.send('find', q); }); times.push(Math.round(performance.now() - t)); } return times.join(' '); })()`);
    report['палитра открылась, мс'] = await part('main', `velm.send('popup', 'palette'); performance.now()`) && await (async () => { const t = Date.now(); await until(() => part('overlay', '!document.querySelector(".palette").hidden')); return Date.now() - t; })();
    await part('main', `velm.send('closePopup')`);
    report['переключение 10 вкладок'] = await (async () => {
      await watch();
      for (let i = 2; i < 12; i++) { await part('main', `velm.send('pick', ${i})`); await sleep(120); }
      return read();
    })();
    await part('main', `velm.send('layout', 'none')`);
    await until(() => part('island', '!!state'));
    await sleep(500);
    const tab = () => app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.isFocused = () => false; const v = w.contentView.children.find((c) => c.getVisible() && c.webContents.getURL().startsWith('http')); return v.webContents.executeJavaScript('scrollBy(0, 500)'); });
    const f = frames('island', 700); await tab();
    report['кадры сжатия островка'] = await f;
    report['память, МБ'] = await app.evaluate(({ app }) => { const all = app.getAppMetrics(); const mb = (t) => Math.round(all.filter((p) => !t || p.type === t).reduce((s, p) => s + p.memory.workingSetSize, 0) / 1024); return { всего: mb(), процессов: all.length, главный: mb('Browser'), видеокарта: mb('GPU') }; });
  } finally {
    console.log(JSON.stringify(report, null, 1));
    await app.close().catch(() => {});
    server.closeAllConnections(); server.close();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
})().catch((error) => { console.error(error); process.exit(1); });
