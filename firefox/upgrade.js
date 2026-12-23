// The way of a person: an old version is used, the new one is installed over it. To be run before every release, with the installer of the last one.
//   node firefox/upgrade.js <old VelmSetup.exe> [<one more>] <new VelmSetup.exe>
//   DIRECT=1: after the installation the engine is opened past Velm.exe, as from a button which somebody fixed on the taskbar himself.
// The old one is opened twice on purpose: only then does the engine have its remembered copy.
const { execFileSync, spawn, spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const { Remote, sleep } = require('./remote.js');
const [before, ...later] = process.argv.slice(2), root = fs.mkdtempSync(path.join(require('os').tmpdir(), 'velm upgrade ')), shots = path.join(__dirname, 'shots'), wrong = [], looks = [], port = 3700 + Math.floor(Math.random() * 900);
const install = (setup) => spawnSync(path.resolve(setup), ['/S', '/N', '/D=' + root]).status;
const env = { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' };
async function use(label, shot, whole) {
  if (whole && process.env.DIRECT) spawn(path.join(root, 'program', 'velm.exe'), ['-profile', path.join(root, 'profile'), '-marionette'], { env, stdio: 'ignore', detached: true }).unref();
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
      }
      return [!!await PlacesUtils.bookmarks.fetch({ url }), (await Services.logins.getAllLogins()).length, Services.prefs.getBoolPref('velm.hints')].join(); })()`);
    if (label != 'NEW, clean profile' && mine != 'true,1,false') wrong.push(label + ': lost ' + mine);
    console.log(label, JSON.stringify(seen), 'mine', mine);
    if (whole) looks.push([label, JSON.stringify(seen)]);
    if (whole && (!seen.started || !(seen.tabs > 0) || seen.errors.length)) wrong.push(label);
    if (shot) execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'shoot.ps1'), '-Id', pid, '-Out', path.join(shots, shot + '.png')]);
  } finally { v.chrome('Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit)').catch(() => {}); await sleep(5000); }
}
(async () => {
  const profile = () => { fs.mkdirSync(path.join(root, 'profile'), { recursive: true }); fs.writeFileSync(path.join(root, 'profile', 'user.js'), `user_pref("marionette.port", ${port}); user_pref("remote.prefs.recommended", false); user_pref("velm.welcomed", true); user_pref("velm.language", "ru");`); };
  console.log('old installed', install(before)); profile();
  await use('old, first'); await use('old, second');
  while (later.length > 1) { console.log('next installed over it', install(later.shift())); await use('next, first'); await use('next, second'); }
  console.log('new installed over it', install(later[0]));
  fs.mkdirSync(shots, { recursive: true });
  await use('NEW, first', 'upgrade-1', true); await use('NEW, second', 'upgrade-2', true);
  // What a person sees who never had an old one: it must be the same.
  fs.renameSync(path.join(root, 'profile'), path.join(root, 'profile used')); profile(); await use('NEW, clean profile', null, true);
  for (const [label, seen] of looks) if (seen !== looks.at(-1)[1] && !wrong.includes(label)) wrong.push(label);
  spawnSync(path.join(root, 'Uninstall.exe'), ['/S', '/N']);
  console.log(wrong.length ? 'Не прошло: ' + wrong.join(', ') : 'Готово');
  process.exit(wrong.length ? 1 : 0);
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });
