// Makes one file for people out of the packed program: the installer. The compiler for it is a part of Windows, nothing is downloaded.
// The version of Velm for people is in release.json: it is in the name of the file, in its properties and in the window of the installer.
//   node firefox/setup.js C:\somewhere\program C:\somewhere      (a folder: the name is made here)
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const release = require('./release.json'), { compiler, logo } = require('./setup/compile.js');
let [program, out] = process.argv.slice(2).map((p) => path.resolve(p));
if (out && !out.endsWith('.exe')) out = path.join(out, `VelmSetup-${release.name.replaceAll(' ', '-')}.exe`);
if (!out || !fs.existsSync(path.join(program, 'velm.json'))) throw new Error('node firefox/setup.js <folder made by pack.js> <VelmSetup.exe>');
const version = JSON.parse(fs.readFileSync(path.join(program, 'velm.json'), 'utf8'));
if (version.name !== release.name) throw new Error('The program was packed as ' + version.name + ', and release.json says ' + release.name);
const { work, compile, done } = compiler(version, release);

// ---- the program in one archive, as ZipArchive of Windows reads it
const links = fs.readdirSync(program, { recursive: true, withFileTypes: true }).filter((f) => f.isSymbolicLink()).map((f) => f.name);
if (links.length) throw new Error('Links instead of files, they would be lost: ' + links.join(', '));
const files = fs.readdirSync(program, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(program, path.join(f.parentPath, f.name)).replaceAll('\\', '/')).sort();
const zip = path.join(work, 'program.zip'), to = fs.openSync(zip, 'w'), index = [];
let at = 0;
const put = (...parts) => { for (const p of parts) { fs.writeSync(to, p); at += p.length; } };
for (const name of files) {
  const data = fs.readFileSync(path.join(program, name)), body = zlib.deflateRawSync(data, { level: 9 }), title = Buffer.from(name), head = Buffer.alloc(26);
  head.writeUInt16LE(20, 0); head.writeUInt16LE(0x800, 2); head.writeUInt16LE(8, 4); head.writeUInt16LE(0x5a21, 8);
  head.writeUInt32LE(zlib.crc32(data), 10); head.writeUInt32LE(body.length, 14); head.writeUInt32LE(data.length, 18); head.writeUInt16LE(title.length, 22);
  const entry = Buffer.alloc(14); entry.writeUInt32LE(at, 10);
  index.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), head, entry, title);
  put(Buffer.from([0x50, 0x4b, 3, 4]), head, title, body);
}
const list = Buffer.concat(index), end = Buffer.alloc(22), start = at;
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(list.length, 12); end.writeUInt32LE(start, 16);
put(list, end);
fs.closeSync(to);

// ---- the installer. The opener and the remover are in the program already (pack.js): updates bring them too.
const velm = path.join(program, 'setup', 'Velm.exe'), remover = path.join(program, 'setup', 'Uninstall.exe');
fs.mkdirSync(path.dirname(out), { recursive: true });
compile('Setup.cs', out, logo, '/resource:' + zip + ',program.zip', '/resource:' + velm + ',Velm.exe', '/resource:' + remover + ',Uninstall.exe');
// For a person whose Velm hangs: says where, and nothing about the person (setup/Doctor.cs). Not a part of the installer.
compile('Doctor.cs', path.join(path.dirname(out), 'Velm-diagnostics.exe'), '/r:System.Management.dll');
done();
fs.unlinkSync(zip);
fs.rmdirSync(work);
console.log(out, Math.round(fs.statSync(out).size / 2 ** 20) + ' MB,', files.length, 'files, Velm', version.version, version.build);
