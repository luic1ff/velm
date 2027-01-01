// Opens Velm with a new profile for the tests and closes it after them. VELM=folder: the one that has obj-velm/dist/bin in it.
const { spawn, execFileSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), http = require('node:http');
const { Remote } = require('../remote.js');

const IN = `const part = (p) => velm.parts[p].win.document, $ = (p, s) => part(p).querySelector(s), $$ = (p, s) => [...part(p).querySelectorAll(s)], wait = (ms) => new Promise((d) => setTimeout(d, ms));
  const until = async (test, what = String(test)) => { for (let i = 0; i < 120; i++) { try { if (await test()) return true; } catch {} await wait(50); } throw new Error('never came: ' + what); };
  const cmd = (n, v) => velm.commands[n](v), url = (t = gBrowser.selectedTab) => t.linkedBrowser.currentURI.spec, pref = Services.prefs, load = (n) => ChromeUtils.importESModule(velm.BASE + n + '.sys.mjs')[n], B = PlacesUtils.bookmarks;
  // The number the interface knows a tab by. Names of tabs are different in every test.
  const id = async (t) => { let el; await until(() => (el = $$('main', '.tabs-side .tab[data-id]').find((e) => e.querySelector('.name')?.textContent === t.label)), 'tab ' + t.label); return Number(el.dataset.id); };
  const add = (u, title) => gBrowser.addTrustedTab(u, { createLazyBrowser: true, lazyTabTitle: title || u });
  const names = () => gBrowser.tabs.map((t) => t.label).join(' ');
  // Everything the browser tells its card, from now on.
  const hear = () => { const was = velm.emit, all = []; velm.emit = (...a) => { all.push(a); return was.apply(velm, a); }; return { all, last: (name) => all.findLast((a) => a[1] === name)?.[2], end: () => { velm.emit = was; } }; };
  const clean = async () => { cmd('closePopup'); cmd('layout', 'side'); const t = gBrowser.addTrustedTab(velm.START); gBrowser.selectedTab = t; for (const o of [...gBrowser.tabs]) if (o !== t) gBrowser.removeTab(o, { animate: false }); await wait(120); };`;

exports.start = async (prefs = {}) => {
  const bin = path.join(process.env.VELM || 'C:/mozilla-source/velm', 'obj-velm/dist/bin'), profile = fs.mkdtempSync(path.join(os.tmpdir(), 'velm-test-')), port = 3900 + Math.floor(Math.random() * 90);
  const site = http.createServer((ask, reply) => { if (ask.url === '/slow') { reply.setHeader('content-length', 1e6); return reply.write('x'.repeat(1000)); } reply.setHeader('content-type', 'text/html; charset=utf-8'); reply.end(`<!doctype html><title>Page ${ask.url}</title><h1>${ask.url}</h1><div id="banner" style="position:fixed;bottom:0">banner</div>`); });
  await new Promise((done) => site.listen(0, '127.0.0.1', done));
  const all = { 'marionette.port': port, 'velm.welcomed': true, 'remote.prefs.recommended': false, 'velm.language': 'ru', 'velm.update.auto': false, 'browser.shell.checkDefaultBrowser': false, 'network.captive-portal-service.enabled': false, 'widget.windows.window_occlusion_tracking.enabled': false, 'velm.copy.dir': path.join(profile, 'copies'), 'velm.pet': false, ...prefs };
  fs.writeFileSync(path.join(profile, 'user.js'), Object.entries(all).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});\n`).join(''));
  const child = spawn(['velm.exe', 'firefox.exe'].map((n) => path.join(bin, n)).find((f) => fs.existsSync(f)), ['-no-remote', '-profile', profile, '-marionette'], { stdio: 'ignore', env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' } });
  const velm = await Remote.open(port);
  await velm.send('WebDriver:NewSession', { capabilities: { alwaysMatch: { pageLoadStrategy: 'eager' } } });
  await velm.send('WebDriver:SetTimeouts', { pageLoad: 30000, script: 30000 });
  const run = (code, ...args) => velm.chrome(`return (async (...args) => { ${IN} { ${code} } })(...arguments)`, args);
  // The clipboard of the person, the question of Windows and the folders on the screen are left alone.
  await run(`await until(() => ['main', 'overlay', 'island'].every((p) => velm.parts[p]?.ready && $(p, 'button')), 'window'); await wait(800);
    velm.copied = []; velm.copy = (t) => velm.copied.push(t); load('VelmPasswords').copy = (w, t) => velm.copied.push(t); velm.sure = true;
    ChromeUtils.importESModule('resource://gre/modules/LoginHelper.sys.mjs').LoginHelper.requestReauth = async () => ({ isAuthorized: velm.sure });`);
  const errors = () => run(`return Cc['@mozilla.org/consoleAPI-storage;1'].getService(Ci.nsIConsoleAPIStorage).getEvents().map((e) => e.wrappedJSObject || e).filter((e) => e.level === 'error' && /^velm/.test(String(e.arguments[0]))).map((e) => e.arguments.map(String).join(' ').slice(0, 200))`);
  if (process.env.COVER) await run(`const all = velm.commands; window.velmCalled = new Set(); for (const k of Object.keys(all)) { const was = all[k]; all[k] = (...a) => { window.velmCalled.add(k); return was(...a); }; }`);
  const stop = async () => {
    // Called commands, and with a ? all there are: all.test.js compares them.
    if (process.env.COVER) fs.writeFileSync(process.env.COVER, (await run(`return [...window.velmCalled, ...Object.keys(velm.commands).map((k) => '?' + k)]`)).join('\n'));
    site.close(); site.closeAllConnections();
    await velm.send('Marionette:Quit', { flags: ['eForceQuit'] }).catch(() => {});
    for (let i = 0; i < 40 && child.exitCode === null; i++) await new Promise((d) => setTimeout(d, 200));
    if (child.exitCode === null) try { execFileSync('taskkill', ['/T', '/F', '/PID', String(child.pid)], { stdio: 'ignore' }); } catch { /* gone by itself */ }
    velm.socket.destroy();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  };
  return { run, errors, stop, home: `http://127.0.0.1:${site.address().port}`, profile };
};
