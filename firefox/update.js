// Velm renews itself: the whole way, with an own server instead of GitHub. To be run before every release.
//   node firefox/update.js <VelmSetup.exe of an older build> <folder made by release.js>
//   LIVE=1: from GitHub itself, after release.js upload; the spoilt answers are left out then.
// First everything that must not get through (another signature, another file, a broken connection, an older list), then the update by the button and by closing the window.
const { spawnSync, execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), http = require('http'), zlib = require('zlib');
const { Remote, sleep } = require('./remote.js');
const [setup, site] = process.argv.slice(2).map((p) => path.resolve(p)), port = 3700 + Math.floor(Math.random() * 900), env = { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' };
const root = fs.mkdtempSync(path.join(require('os').tmpdir(), 'velm update ')), list = fs.readFileSync(path.join(site, 'velm.list')), told = JSON.parse(list.subarray(list.indexOf(10) + 1)), wrong = [];
process.on('exit', (code) => { if (code || wrong.length) return console.log('осталась папка', root); try { fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }); } catch { console.log('осталась папка', root); } }); // The folder is large (up to 800 MB): kept only when something went wrong
let bad = '', files = 0, sent = 0, pid = 0;
const server = http.createServer((ask, answer) => {
  const name = path.basename(ask.url), file = path.join(site, name);
  if (!fs.existsSync(file)) { answer.writeHead(404); return answer.end(); }
  let data = fs.readFileSync(file);
  if (name === 'velm.list') {
    if (bad === 'list') data = Buffer.concat([data, Buffer.from(' ')]);
    if (bad === 'page') data = Buffer.from('<!doctype html>\n<title>Sign in</title>');
  } else {
    files++;
    if (bad === 'file') data = zlib.gzipSync(Buffer.from('not Velm'));
    if (bad === 'cut') { answer.writeHead(200, { 'content-length': data.length }); answer.write(data.subarray(0, data.length >> 1)); return setTimeout(() => answer.destroy(), 200); }
    sent += data.length;
  }
  answer.end(data);
});
const ok = (name, yes, more = '') => { console.log((yes ? 'ok  ' : 'НЕТ ') + name, more); if (!yes) wrong.push(name); };
const build = () => JSON.parse(fs.readFileSync(path.join(root, 'program', 'velm.json'))).build;
const inside = (name) => fs.existsSync(path.join(root, name));
async function join() {
  const v = await Remote.open(port);
  await v.send('WebDriver:NewSession', {});
  await v.send('WebDriver:SetTimeouts', { script: 100000 });
  const run = (code) => v.chrome(`return (async () => { const wait = (ms) => new Promise((d) => setTimeout(d, ms)); for (let i = 0; i < 100 && !(velm.parts?.overlay?.ready && velm.parts.main.ready); i++) await wait(100);
    const { VelmUpdate: X } = ChromeUtils.importESModule(velm.BASE + 'VelmUpdate.sys.mjs'); for (let i = 0; i < 50 && !X.state; i++) await wait(100); ${code} })()`);
  pid = await run('return Services.appinfo.processID');
  return run;
}
const open = async () => { spawnSync(path.join(root, 'Velm.exe'), ['-marionette'], { env, stdio: 'ignore' }); return join(); };
let here = '';
const look = (run) => run(here + 'await X.look(true); return X.state');
const gone = async () => { for (let i = 0; i < 80; i++) { try { process.kill(pid, 0); } catch { return true; } await sleep(250); } return false; };
const swapped = async (n) => { for (let i = 0; i < 120; i++) { try { if (build() === n) return true; } catch { /* just now they change places */ } await sleep(250); } return false; };
setTimeout(() => { console.log('Слишком долго'); stop(2); }, 280000).unref();
// Only what runs from the folder of this check.
const mine = (then) => execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='velm.exe'" | Where-Object { $_.ExecutablePath -like '${root}*' } | ${then}`], { encoding: 'utf8' }).trim();
const shut = () => mine('ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }');
function stop(code) { shut(); process.exit(code); }
(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  if (!process.env.LIVE) here = `Services.prefs.getDefaultBranch('velm.update.').setStringPref('url', 'http://127.0.0.1:${server.address().port}/');`;
  spawnSync(setup, ['/S', '/N', '/D=' + root]);
  const first = build();
  ok('поставлена старая сборка', first < told.build, first + ' → ' + told.build);
  fs.mkdirSync(path.join(root, 'profile'), { recursive: true });
  fs.writeFileSync(path.join(root, 'profile', 'user.js'), Object.entries({ 'marionette.port': port, 'remote.prefs.recommended': false, 'velm.welcomed': true, 'velm.language': 'ru', 'browser.startup.page': 1, 'widget.windows.window_occlusion_tracking.enabled': false }).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join('\n'));
  let run = await open();
  const address = await run("const b = Services.prefs.getDefaultBranch('velm.update.'); Services.prefs.setStringPref('velm.update.url', 'http://127.0.0.1:1/'); const r = [b.getStringPref('url'), b.getStringPref('key').length]; Services.prefs.clearUserPref('velm.update.url'); return r");
  ok('адрес и ключ внутри, из профиля их не сменить', address[0].startsWith('https://github.com/') && address[1] === 44, address[0]);
  if (!process.env.LIVE) for (const [kind, name] of [['list', 'подделанный список не принят'], ['page', 'чужая страница вместо списка не принята'], ['file', 'подменённый файл не принят'], ['cut', 'обрыв связи: старая сборка цела']]) {
    bad = kind;
    const s = await look(run);
    ok(name, s.state === 'failed' && !inside('program-next') && build() === first, JSON.stringify(s));
  }
  bad = ''; files = sent = 0;
  const t = Date.now(), s = await look(run);
  ok('после сбоев скачалось', s.state === 'ready' && inside('program-next'), `${files} файлов, ${(sent / 1e6).toFixed(1)} МБ, ${Date.now() - t} мс`);
  await run("gBrowser.selectedTab = gBrowser.addTrustedTab('about:license'); await wait(1500)");
  run('velm.commands.renew()').catch(() => {});
  ok('по кнопке программа сменилась', await swapped(told.build) && await gone());
  // It opens itself again, without the remote control of the checks.
  let again = 0;
  for (let i = 0; i < 60 && again < 3; i++) { await sleep(500); again = Number(mine('Measure-Object | Select-Object -ExpandProperty Count')); }
  ok('и открылась снова сама', again >= 3, again + ' процессов');
  await sleep(6000);
  // Up to beta 14 a window of the command line stayed open. The script of the old build did it, so for such a build (OLD=1) this is only told.
  const left = execFileSync('powershell', ['-NoProfile', '-Command', `@(Get-CimInstance Win32_Process -Filter "Name='cmd.exe'" | Where-Object { $_.CommandLine -like '*${root}*' }).Count`], { encoding: 'utf8' }).trim();
  if (process.env.OLD) console.log('    окон командной строки: ' + left); else ok('окно командной строки не осталось', left === '0', left);
  shut(); // on a hidden desktop a window cannot be asked to close
  await sleep(1500);
  run = await open();
  const now = await run("await wait(1500); return { state: X.state, tabs: gBrowser.tabs.length, commands: Object.keys(velm.commands).length, shell: !!velm.parts.main.win.document.querySelector('.tab') }");
  ok('новая сборка работает', build() === told.build && now.state && now.state.state === '' && now.commands > 60, JSON.stringify(now));
  ok('той же сборки ещё раз не берёт', (await look(run)).state === 'latest');
  // Back to the old one: now without the button, only by closing.
  await run('Services.startup.quit(Ci.nsIAppStartup.eForceQuit)').catch(() => {});
  await gone();
  spawnSync(setup, ['/S', '/N', '/D=' + root]);
  run = await open();
  ok('старая снова здесь', build() === first);
  await look(run);
  run('Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit)').catch(() => {});
  ok('сменилась и просто при закрытии', await gone() && await swapped(told.build));
  await sleep(1500);
  run = await open();
  ok('и после этого работает', (await run('return !!X.state && velm.parts.main.ready')) === true);
  await run('Services.startup.quit(Ci.nsIAppStartup.eForceQuit)').catch(() => {});
  await gone();
  console.log(wrong.length ? 'Не прошло: ' + wrong.length : 'Готово');
  stop(wrong.length ? 1 : 0);
})().catch((e) => { console.log('ОШИБКА', e.message); stop(1); });
