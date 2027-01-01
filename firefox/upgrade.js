// The way of a person: an old version is used, the new one is installed over it. To be run before every release, with the installer of the last one.
//   node firefox/upgrade.js <old VelmSetup.exe> [<one more>] <new VelmSetup.exe>
//   DIRECT=1: after the installation the engine is opened past Velm.exe, as from a button which somebody fixed on the taskbar himself.
// The old one is opened twice on purpose: only then does the engine have its remembered copy.
const { execFileSync, spawn, spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const { Remote, sleep } = require('./remote.js');
const [before, ...later] = process.argv.slice(2), root = fs.mkdtempSync(path.join(require('os').tmpdir(), 'velm upgrade ')), shots = path.join(__dirname, 'shots'), wrong = [], looks = [], port = 3700 + Math.floor(Math.random() * 900);
process.on('exit', (code) => { if (code || wrong.length) return console.log('осталась папка', root); try { fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }); } catch { console.log('осталась папка', root); } }); // The folder is large (up to 800 MB): kept only when something went wrong
const install = (setup, ...more) => spawnSync(path.resolve(setup), ['/S', '/N', ...more, '/D=' + root]).status;
const env = { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' };
async function use(label, shot, whole, { leave, back, run } = {}) {
  // The first builds have the name of Firefox.
  const direct = (exe) => fs.existsSync(path.join(root, 'program', exe));
  if (whole && process.env.DIRECT) spawn(path.join(root, 'program', direct('velm.exe') ? 'velm.exe' : 'firefox.exe'), ['-profile', path.join(root, 'profile'), '-marionette'], { env, stdio: 'ignore', detached: true }).unref();
  else spawnSync(path.join(root, 'Velm.exe'), ['-marionette'], { env, stdio: 'ignore' });
  const v = await Remote.open(port); await v.send('WebDriver:NewSession', { capabilities: { alwaysMatch: {} } }); await sleep(5000);
  try {
    const pid = await v.chrome('return Services.appinfo.processID');
    const seen = await v.chrome(`return (async () => {
      const q = (s) => velm.parts?.main?.win?.document?.querySelectorAll(s).length ?? -1;
      return { started: !!window.velm?.started, commands: Object.keys(window.velm?.commands || {}).length, tabs: q('.tabs-side .tab'), reload: q('#reload'), quick: q('.quick-side .ic'),
        errors: [...new Set(Services.console.getMessageArray().filter((m) => /content\\/velm|velm[:.-]/.test(m instanceof Ci.nsIScriptError ? m.sourceName + m.errorMessage : m.message || '')).map((m) => (m.errorMessage || m.message).slice(0, 160) + ' ' + (m.sourceName || '').split('/').pop() + ':' + (m.lineNumber || '')))].slice(0, 6) };
    })()`);
    // What belongs to the person: written by the old one, looked for by every next one.
    const mine = await v.chrome(`return (async () => {
      const { PlacesUtils } = ChromeUtils.importESModule('resource://gre/modules/PlacesUtils.sys.mjs'), url = 'https://example.com/mine';
      if (${label == 'old, first'}) {
        await PlacesUtils.bookmarks.insert({ parentGuid: PlacesUtils.bookmarks.unfiledGuid, url, title: 'mine' });
        const login = Cc['@mozilla.org/login-manager/loginInfo;1'].createInstance(Ci.nsILoginInfo); login.init('https://example.com', 'https://example.com', null, 'me', 'test', '', ''); await Services.logins.addLoginAsync(login);
        Services.prefs.setBoolPref('velm.hints', false);
        // What an old build could have left: settings nobody chooses in Velm, and a remembered interface.
        Services.prefs.setBoolPref('browser.newtab.preload', true); Services.prefs.setStringPref('velm.feedback.url', 'https://old.example/'); Services.prefs.setBoolPref('sidebar.verticalTabs', true);
      }
      return [!!await PlacesUtils.bookmarks.fetch({ url }), (await Services.logins.getAllLogins()).length, Services.prefs.getBoolPref('velm.hints')].join(); })()`);
    if (label != 'NEW, clean profile' && mine != 'true,1,false') wrong.push(label + ': lost ' + mine);
    console.log(label, JSON.stringify(seen), 'mine', mine);
    if (whole) {
      const old = await v.chrome("return ['browser.newtab.preload', 'velm.feedback.url', 'sidebar.verticalTabs'].filter((n) => Services.prefs.prefHasUserValue(n)).join()");
      if (old) wrong.push(label + ': settings of the old one: ' + old);
      if (back) { const names = await v.chrome("return [...Services.wm.getEnumerator('navigator:browser')].flatMap((w) => w.gBrowser.tabs.map((t) => t.label)).filter((n) => /^kept/.test(n)).sort().join()"); console.log(label, 'tabs back:', names); if (names !== 'kept1,kept2,kept3') wrong.push(label + ': tabs ' + names); }
    }
    if (whole) looks.push([label, JSON.stringify({ ...seen, tabs: seen.tabs > 0 })]);
    if (run) { const r = await v.chrome(run); console.log(label, r); return r; }
    if (leave) {
      await v.chrome("return (async () => { const page = (n) => 'data:text/html,<title>kept' + n + '</title>' + n; gBrowser.addTrustedTab(page(1)); const w = OpenBrowserWindow(); await new Promise((d) => setTimeout(d, 5000)); w.gBrowser.addTrustedTab(page(2)); w.gBrowser.addTrustedTab(page(3)); await new Promise((d) => setTimeout(d, 3000)); })()");
      return;
    }
    if (whole && (!seen.started || !(seen.tabs > 0) || seen.errors.length)) wrong.push(label);
    if (shot) execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'shoot.ps1'), '-Id', pid, '-Out', path.join(shots, shot + '.png')]);
  } finally { if (!leave) { v.chrome('Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit)').catch(() => {}); await sleep(5000); } }
}
(async () => {
  const profile = () => { fs.mkdirSync(path.join(root, 'profile'), { recursive: true }); fs.writeFileSync(path.join(root, 'profile', 'user.js'), `user_pref("marionette.port", ${port}); user_pref("remote.prefs.recommended", false); user_pref("velm.welcomed", true); user_pref("velm.language", "ru");`); };
  console.log('old installed', install(before)); profile();
  await use('old, first'); await use('old, second');
  while (later.length > 1) { console.log('next installed over it', install(later.shift())); await use('next, first'); await use('next, second'); }
  // The new one comes while the old one is open, with two windows: it does not touch it unasked, and asked, it closes it with all tabs kept.
  await use('old, left open', null, false, { leave: true });
  const refused = install(later[0]); console.log('new one, the old is open', refused); if (refused !== 2) wrong.push('installed under an open Velm');
  fs.writeFileSync(path.join(root, 'velm-update.cmd'), 'old'); fs.mkdirSync(path.join(root, 'program-part'), { recursive: true });
  const status = install(later[0], '/C'); console.log('new installed over it', status); if (status !== 0) wrong.push('not installed: ' + status);
  if (['velm-update.cmd', 'program-part', 'program-old', 'program-next', 'program/firefox.exe'].some((n) => fs.existsSync(path.join(root, n)))) wrong.push('leftovers of the old one');
  fs.mkdirSync(shots, { recursive: true });
  await use('NEW, first', 'upgrade-1', true, { back: true }); await use('NEW, second', 'upgrade-2', true);
  const kept = () => "return [...Services.wm.getEnumerator('navigator:browser')].flatMap((w) => w.gBrowser.tabs.map((t) => t.label)).filter((n) => /^kept/.test(n)).length + ' of ' + gBrowser.tabs.length";
  await use('switch off', null, false, { run: "velm.commands.set({ key: 'keep', value: false }); return Services.prefs.getIntPref('browser.startup.page')" });
  const clean = await use('after switch off', null, false, { run: kept() });
  if (clean !== '0 of 1') wrong.push('switch off: ' + clean);
  await use('switch on', null, false, { run: "velm.commands.set({ key: 'keep', value: true }); gBrowser.addTrustedTab('data:text/html,<title>kept4</title>4'); return new Promise((d) => setTimeout(() => d(Services.prefs.getIntPref('browser.startup.page')), 3000))" });
  const again = await use('after switch on', null, false, { run: kept() });
  if (!/^1 of/.test(again)) wrong.push('switch on: ' + again);
  // What a person sees who never had an old one: it must be the same.
  fs.renameSync(path.join(root, 'profile'), path.join(root, 'profile used')); profile(); await use('NEW, clean profile', null, true);
  for (const [label, seen] of looks) if (seen !== looks.at(-1)[1] && !wrong.includes(label)) wrong.push(label);
  spawnSync(path.join(root, 'Uninstall.exe'), ['/S', '/N']);
  console.log(wrong.length ? 'Не прошло: ' + wrong.join(', ') : 'Готово');
  process.exit(wrong.length ? 1 : 0);
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });
