// Prepares an update: one folder of files, and puts it into the release "updates" on GitHub, where Velm looks once a day.
//   node firefox/release.js new-key C:\safe\velm-key.pem              once: makes the author's key; the line it prints goes to prefs.js
//   node firefox/release.js C:\...\program C:\...\site C:\safe\velm-key.pem
//   node firefox/release.js upload C:\...\site        everybody with Velm gets it within a day: only after all the checks
// The key signs every update. Whoever has it can give the users any program, and without it no update is possible: keep it outside the project, with a copy.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), crypto = require('node:crypto');
const [program, site, keyFile] = process.argv.slice(2);
const open = (key) => crypto.createPublicKey(key).export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64');

if (program === 'new-key') {
  if (!site || fs.existsSync(site)) throw new Error(site ? 'Already there: ' + site : 'Where to?');
  const { privateKey } = crypto.generateKeyPairSync('ed25519');
  fs.writeFileSync(site, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  console.log("'velm.update.key': '" + open(privateKey) + "'");
} else if (program === 'upload') {
  const REPO = 'luic1ff/velm', TAG = 'updates', gh = (...a) => execFileSync('gh', [...a, '--repo', REPO], { encoding: 'utf8', maxBuffer: 1e8 });
  const names = (text) => JSON.parse(text.slice(text.indexOf('\n') + 1)).files.map((f) => f.sha256 + '.gz'), list = path.join(site, 'velm.list'), needed = new Set(names(fs.readFileSync(list, 'utf8')));
  try { gh('release', 'view', TAG); } catch { gh('release', 'create', TAG, '--prerelease', '--title', 'Обновления Velm', '--notes', 'Отсюда Velm сам берёт свои обновления. Скачивать эти файлы не нужно: установщик лежит в выпусках с номером версии.\n\nVelm takes its own updates from here. Nothing to download by hand: the installer is in the releases with a version.'); }
  const there = JSON.parse(gh('release', 'view', TAG, '--json', 'assets')).assets.filter((a) => a.state !== 'starter').map((a) => a.name);
  let before = []; // somebody may be in the middle of the last update: its files stay until the next one
  if (there.includes('velm.list')) before = names(gh('release', 'download', TAG, '--pattern', 'velm.list', '--output', '-'));
  const fresh = [...needed].filter((n) => !there.includes(n));
  for (const n of fresh) gh('release', 'upload', TAG, path.join(site, n), '--clobber');
  gh('release', 'upload', TAG, list, '--clobber'); // the last: from now on it is seen
  for (const n of there) if (n.endsWith('.gz') && !needed.has(n) && !before.includes(n)) gh('release', 'delete-asset', TAG, n, '--yes');
  console.log('uploaded', fresh.length, 'files of', needed.size);
} else {
  if (!keyFile) throw new Error('node firefox/release.js <program> <site> <key>');
  const key = crypto.createPrivateKey(fs.readFileSync(keyFile)), about = JSON.parse(fs.readFileSync(path.join(program, 'velm.json'), 'utf8')), files = [];
  fs.mkdirSync(site, { recursive: true });
  const walk = (dir) => {
    for (const name of fs.readdirSync(path.join(program, dir)).sort()) {
      const inner = dir ? dir + '/' + name : name, full = path.join(program, inner);
      if (fs.statSync(full).isDirectory()) { walk(inner); continue; }
      const data = fs.readFileSync(full), sha256 = crypto.createHash('sha256').update(data).digest('hex'), to = path.join(site, sha256 + '.gz');
      if (!fs.existsSync(to)) fs.writeFileSync(to, zlib.gzipSync(data, { level: 9 }));
      files.push({ path: inner, size: data.length, sha256 });
    }
  };
  walk('');
  const list = Buffer.from(JSON.stringify({ ...about, files }));
  fs.writeFileSync(path.join(site, 'velm.list'), Buffer.concat([Buffer.from(crypto.sign(null, list, key).toString('base64') + '\n'), list]));
  console.log('Velm', about.version, 'build', about.build + ':', files.length, 'files; public key', open(key));
}
