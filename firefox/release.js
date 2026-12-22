// Prepares an update: a folder to be put on a web server as it is (any that gives out plain files over https).
//   node firefox/release.js new-key C:\safe\velm-key.pem              once: makes the author's key; the line it prints goes to apply.js ("velm.update.key")
//   node firefox/release.js C:\...\program C:\...\site C:\safe\velm-key.pem
// The key signs every update. Whoever has it can give the users any program, and without it no update is possible: keep it outside the project, with a copy.
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), crypto = require('node:crypto');
const [program, site, keyFile] = process.argv.slice(2);
const open = (key) => crypto.createPublicKey(key).export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64');

if (program === 'new-key') {
  if (!site || fs.existsSync(site)) throw new Error(site ? 'Already there: ' + site : 'Where to?');
  const { privateKey } = crypto.generateKeyPairSync('ed25519');
  fs.writeFileSync(site, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  console.log("'velm.update.key': '" + open(privateKey) + "'");
} else {
  if (!keyFile) throw new Error('node firefox/release.js <program> <site> <key>');
  const key = crypto.createPrivateKey(fs.readFileSync(keyFile)), about = JSON.parse(fs.readFileSync(path.join(program, 'velm.json'), 'utf8')), files = [];
  fs.mkdirSync(path.join(site, 'files'), { recursive: true });
  const walk = (dir) => {
    for (const name of fs.readdirSync(path.join(program, dir)).sort()) {
      const inner = dir ? dir + '/' + name : name, full = path.join(program, inner);
      if (fs.statSync(full).isDirectory()) { walk(inner); continue; }
      const data = fs.readFileSync(full), sha256 = crypto.createHash('sha256').update(data).digest('hex'), to = path.join(site, 'files', sha256 + '.gz');
      if (!fs.existsSync(to)) fs.writeFileSync(to, zlib.gzipSync(data, { level: 9 }));
      files.push({ path: inner, size: data.length, sha256 });
    }
  };
  walk('');
  const list = Buffer.from(JSON.stringify({ ...about, files }));
  fs.writeFileSync(path.join(site, 'velm.json'), list);
  fs.writeFileSync(path.join(site, 'velm.json.sig'), crypto.sign(null, list, key).toString('base64') + '\n');
  console.log('Velm', about.version, 'build', about.build + ':', files.length, 'files; public key', open(key));
}
