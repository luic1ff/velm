// Opens the packed program from cold in every language and watches its memory: node firefox/tongues.js <folder with velm.exe> [languages]
// In betas up to 18 Ukrainian took all the memory of the computer right after the start, and only in the packed program: a check that changes the language later does not see it.
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, execFileSync } = require('node:child_process');
const [dir, only] = process.argv.slice(2), { words } = require('../src/lang.js'), LIMIT = 1100, SECONDS = 9;
if (!dir || !words) throw new Error('node firefox/tongues.js <folder with velm.exe>');
const list = only ? only.split(',') : ['ru', 'uk', 'en', 'de', 'es', 'fr', 'pl', 'ro'], sleep = (ms) => new Promise((done) => setTimeout(done, ms));
// The program starts itself once more, so its processes are found by the folder of this check, which nobody else has.
const ask = (profile, then) => execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='velm.exe'" | Where-Object { $_.CommandLine -like '*${profile}*' } | ${then}`], { encoding: 'utf8' }).trim();
(async () => {
  let wrong = 0;
  for (const language of list) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'velm-tongue-'));
    fs.writeFileSync(path.join(profile, 'user.js'), Object.entries({ 'velm.welcomed': true, 'velm.update.auto': false, 'velm.language': language }).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join('\n'));
    spawn(path.join(path.resolve(dir), 'velm.exe'), ['-no-remote', '-profile', profile], { stdio: 'ignore' });
    let most = 0;
    try {
      for (const end = Date.now() + SECONDS * 1000; Date.now() < end && most < LIMIT; await sleep(300)) most = Math.max(most, Math.round(Number(ask(path.basename(profile), 'Measure-Object PrivatePageCount -Maximum | Select-Object -ExpandProperty Maximum') || 0) / 1048576));
    } finally { ask(path.basename(profile), 'ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }'); }
    const good = most > 100 && most < LIMIT;
    console.log(good ? 'ok ' : 'НЕТ', language, most, 'МБ'); wrong += !good;
    await sleep(500); try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system still holds a file */ }
  }
  console.log(wrong ? 'Не прошло: ' + wrong : 'Готово'); process.exit(wrong ? 1 : 0);
})();
