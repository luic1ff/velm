// Links from other programs: the closed Velm opens with the address, the open one shows it in a new tab, orders hidden in an address go nowhere. And an old opener is replaced after an update.
//   node firefox/link.js <VelmSetup.exe>
const { spawnSync, execFileSync } = require('node:child_process'), fs = require('node:fs'), http = require('node:http'), os = require('node:os'), path = require('node:path'), assert = require('node:assert/strict');
const { Remote, sleep } = require('./remote.js');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'velm link ')), port = 3800 + Math.floor(Math.random() * 90), asked = [], exe = path.join(root, 'Velm.exe');
const site = http.createServer((ask, reply) => { asked.push(ask.url); reply.setHeader('content-type', 'text/html'); reply.end('<title>' + ask.url + '</title>ok'); });
const env = { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1', MOZ_MARIONETTE: '1' };
const link = (...args) => spawnSync(exe, args, { env, stdio: 'ignore' }).status;
const until = async (test, what) => { for (let i = 0; i < 100; i++) { if (await test()) return; await sleep(200); } throw new Error('не дождались: ' + what); };
(async () => {
  let v, failed = '';
  try {
    assert.equal(spawnSync(path.resolve(process.argv[2]), ['/S', '/N', '/D=' + root]).status, 0);
    await new Promise((done) => site.listen(0, '127.0.0.1', done));
    const home = 'http://127.0.0.1:' + site.address().port;
    fs.mkdirSync(path.join(root, 'profile'), { recursive: true });
    fs.writeFileSync(path.join(root, 'profile', 'user.js'), `user_pref("marionette.port", ${port});\nuser_pref("velm.welcomed", true);\nuser_pref("widget.windows.window_occlusion_tracking.enabled", false);\nuser_pref("remote.prefs.recommended", false);\n`);
    fs.appendFileSync(exe, 'old'); // as if it came with an earlier Velm
    assert.equal(link('-osint', '-url', home + '/cold?a=1&b=%22x'), 0);
    await until(() => asked.includes('/cold?a=1&b=%22x'), 'холодный запуск по ссылке'); console.log('ok  закрытый Velm открылся по ссылке');
    v = await Remote.open(port); await v.send('WebDriver:NewSession', { capabilities: { alwaysMatch: {} } }); await v.send('WebDriver:SetTimeouts', { script: 20000 });
    const tabs = () => v.chrome(`return [...Services.wm.getEnumerator('navigator:browser')].map((w) => w.gBrowser.tabs.map((t) => t.linkedBrowser.currentURI.spec))`);
    link('-osint', '-url', home + '/warm'); await until(() => asked.includes('/warm'), 'вторая ссылка'); await sleep(800);
    let now = await tabs(); assert.equal(now.length, 1, 'окон: ' + now.length); assert.ok(now[0].includes(home + '/warm')); console.log('ok  открытый показал вторую в новой вкладке:', now[0].length);
    const file = path.join(root, 'моя страница.html'); fs.writeFileSync(file, '<title>file</title>'); link('-osint', '-url', file);
    await until(async () => (await tabs())[0].some((u) => u.startsWith('file:') && u.endsWith('.html')), 'файл'); console.log('ok  файл с пробелом и русским именем');
    // What a link must never do.
    const before = JSON.stringify(await tabs()), bad = [[home + '/x" -headless "'], [home + '/y', '-no-remote'], ['-headless'], ['javascript:alert(1)'], ['chrome://browser/content/browser.xhtml'], ['about:config'], ['data:text/html,x'], [path.join(root, 'нет такого.html')], ['']];
    for (const args of bad) assert.equal(link('-osint', '-url', ...args), 1, 'принял: ' + args);
    assert.equal(link('-headless', '-osint', '-url', home + '/z'), 1);
    await sleep(1500); assert.equal(JSON.stringify(await tabs()), before); assert.ok(!asked.some((u) => /^\/[xyz]/.test(u))); console.log('ok  подделки не прошли:', bad.length + 1);
    await until(() => fs.readFileSync(exe).equals(fs.readFileSync(path.join(root, 'program', 'setup', 'Velm.exe'))), 'новый Velm.exe'); console.log('ok  старый Velm.exe заменён');
    const row = await v.chrome(`return (async () => { velm.commands.popup('library:settings/velm'); await new Promise((d) => setTimeout(d, 1200)); const el = velm.parts.overlay.win.document.querySelector('.library .home'); el.scrollIntoView({ block: 'center' }); await new Promise((d) => setTimeout(d, 400)); const r = el.getBoundingClientRect();
      const s = await velm.parts.overlay.win.browsingContext.currentWindowGlobal.drawSnapshot(new DOMRect(0, 0, innerWidth, innerHeight), 1, 'rgb(200,214,218)'), c = document.createElementNS('http://www.w3.org/1999/xhtml', 'canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0);
      return { hidden: el.hidden, text: el.innerText, height: Math.round(r.height), pic: c.toDataURL().split(',')[1] }; })()`);
    fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'shots', 'shell-home.png'), Buffer.from(row.pic, 'base64'));
    assert.equal(row.hidden, false); assert.ok(row.height > 40); console.log('ok  строка в настройках:', row.text.replace(/\s+/g, ' '));
  } catch (error) { failed = error.message; }
  try { await v?.chrome('Services.startup.quit(Ci.nsIAppStartup.eForceQuit)'); } catch { /* it is gone */ }
  await sleep(2500); site.close(); site.closeAllConnections();
  const left = execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='velm.exe'" | Where-Object { $_.ExecutablePath -like '${root}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; $_.ProcessId }`]).toString().trim();
  if (left) await sleep(1000);
  try { fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }); } catch { console.log('осталась папка', root); }
  if (failed) { console.log('НЕТ ' + failed); process.exit(1); }
  console.log('Готово');
})();
