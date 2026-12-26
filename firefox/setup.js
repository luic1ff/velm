// Makes one file for people out of the packed program: the installer. The compiler for it is a part of Windows, nothing is downloaded.
// The version of Velm for people is in release.json: it is in the name of the file, in its properties and in the window of the installer.
//   node firefox/setup.js C:\somewhere\program C:\somewhere      (a folder: the name is made here)
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), zlib = require('node:zlib'), { execFileSync } = require('node:child_process');
const release = require('./release.json');
let [program, out] = process.argv.slice(2).map((p) => path.resolve(p));
if (out && !out.endsWith('.exe')) out = path.join(out, `VelmSetup-${release.name.replaceAll(' ', '-')}.exe`);
if (!out || !fs.existsSync(path.join(program, 'velm.json'))) throw new Error('node firefox/setup.js <folder made by pack.js> <VelmSetup.exe>');
const net = path.join(process.env.WINDIR, 'Microsoft.NET', 'Framework64', 'v4.0.30319'), here = path.join(__dirname, 'setup'), icon = path.join(__dirname, 'icons', 'velm.ico');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'velm-setup-'));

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

// ---- the opener, the remover, the installer
const version = JSON.parse(fs.readFileSync(path.join(program, 'velm.json'), 'utf8')), numbers = path.join(work, 'version.cs');
if (version.name !== release.name) throw new Error('The program was packed as ' + version.name + ', and release.json says ' + release.name);
const four = release.number;
fs.writeFileSync(numbers, `[assembly: System.Reflection.AssemblyVersion("${four}")]\n[assembly: System.Reflection.AssemblyFileVersion("${four}")]\n[assembly: System.Reflection.AssemblyInformationalVersion("${release.name}")]\n[assembly: System.Reflection.AssemblyDescription("Velm ${release.name}, ${version.build}, engine ${version.version}")]\n`);
// Without the manifest Windows would ask for administrator rights because of the name, and draw the window blurred.
const manifest = path.join(work, 'app.manifest');
fs.writeFileSync(manifest, `<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application><supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/></application></compatibility>
  <application xmlns="urn:schemas-microsoft-com:asm.v3"><windowsSettings><dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true</dpiAware></windowsSettings></application>
  <dependency><dependentAssembly><assemblyIdentity type="win32" name="Microsoft.Windows.Common-Controls" version="6.0.0.0" processorArchitecture="*" publicKeyToken="6595b64144ccf1df" language="*"/></dependentAssembly></dependency>
</assembly>
`);
function compile(source, result, ...more) {
  try {
    execFileSync(path.join(net, 'csc.exe'), ['/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/codepage:65001', '/win32icon:' + icon, '/win32manifest:' + manifest, '/out:' + result,
      '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll', '/r:System.IO.Compression.dll', ...more, path.join(here, source), path.join(here, 'Tidy.cs'), numbers], { cwd: net, encoding: 'utf8' });
  } catch (error) { throw new Error(source + ':\n' + error.stdout); }
}
const logo = '/resource:' + path.join(__dirname, 'icons', '256.png') + ',logo.png', velm = path.join(work, 'Velm.exe'), remover = path.join(work, 'Uninstall.exe');
compile('Velm.cs', velm);
compile('Setup.cs', remover, '/define:UNINSTALL', logo);
fs.mkdirSync(path.dirname(out), { recursive: true });
compile('Setup.cs', out, logo, '/resource:' + zip + ',program.zip', '/resource:' + velm + ',Velm.exe', '/resource:' + remover + ',Uninstall.exe');
// For a person whose Velm hangs: says where, and nothing about the person (setup/Doctor.cs). Not a part of the installer.
compile('Doctor.cs', path.join(path.dirname(out), 'Velm-diagnostics.exe'), '/r:System.Management.dll');
for (const f of [zip, numbers, manifest, velm, remover]) fs.unlinkSync(f);
fs.rmdirSync(work);
console.log(out, Math.round(fs.statSync(out).size / 2 ** 20) + ' MB,', files.length, 'files, Velm', version.version, version.build);
