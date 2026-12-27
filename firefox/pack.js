// Makes the program for people out of a build: thousands of loose files go into two archives, as in a released browser, and what is only for tests stays behind.
//   node firefox/pack.js C:\mozilla-source\velm\obj-velm\dist\bin C:\somewhere\program
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), lean = require('./lean.js'), { compiler, logo } = require('./setup/compile.js');
const [from, to] = process.argv.slice(2).map((p) => path.resolve(p));
if (!to || !fs.existsSync(path.join(from, 'firefox.exe'))) throw new Error('node firefox/pack.js <folder with firefox.exe> <new folder>');
if (fs.existsSync(to) && fs.readdirSync(to).length) throw new Error('Not empty: ' + to);

// Parts of the engine which live in the archives.
const INSIDE = {
  '': ['actors', 'chrome', 'chrome.manifest', 'components', 'contentaccessible', 'dictionaries', 'greprefs.js', 'hyphenation', 'localization', 'modules', 'moz-src', 'default.locale', 'res'],
  browser: ['actors', 'blank.pdf', 'chrome', 'chrome.manifest', 'components', 'confused_fox.pdf', 'defaults', 'localization', 'modules', 'moz-src'],
};
// Servers and tools of Mozilla's tests, the reports, the updater service and the agent, which Velm does not have.
const LEFT = /^(.*Server(?=\.exe)|GenerateOCSPResponse|certutil|pk12util|content_analysis_sdk_agent|crashreporter|crashhelper|minidumpwriter|pingsender|default-browser-agent|maintenanceservice.*|http3server|xpcshell|ssltunnel|screentopng|screenshot|.*-test|test_.*|Test.*)\.(exe|ini|com|dll)$|^(gmp-fake.*|fix_stacks\.py|jogfile\.json|.*ArtifactDefinitions\.json|installation_dir_layout|desktop-launcher|.*\.pdb|\.purgecaches|_tests)$/i;

// Windows App SDK: only for the title bar of Firefox, switched off here (widget.windows.windowsappsdk.enabled), never loaded.
// uninstall: Velm has its own. msixcomserver: only for the Microsoft Store. mozwer: hands crashes to the reporter, which is not here.
// onnxruntime, mozinference: models of the AI features, which are switched off (the translator does not need them). updater: Velm has its own. nmhproxy: opens Firefox from an extension of Chrome.
const UNUSED = /^((Microsoft\..*|CoreMessagingXP|marshal|onnxruntime|mozinference)\.dll|(updater|nmhproxy)\.exe|updater\.ini|uninstall|msixcomserver\.dll|mozwer\.dll)$/i;

// Ours, beside those of the engine; the list of them is lean.builtIn. The engine looks for them only in the archive: beside it, every word is wrong.
const WORDS = fs.readdirSync(path.join(__dirname, 'dictionaries')).filter((name) => /\.(aff|dic)$/.test(name)).sort();

const { LISTS } = lean; // these lists are not asked for either

const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = zlib.crc32 || ((data) => { let c = ~0; for (const b of data) c = table[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; });
function archive(root, names, file) {
  const parts = [], index = []; let at = 0, count = 0;
  const add = (name) => {
    if (name.endsWith('/builtin-addons/newtab')) return; // the new tab page of Firefox, see lean.js
    if (LISTS.some((list) => name.endsWith('/settings/main/' + list + '.json') || name.endsWith('/settings/main/' + list))) return;
    if (name.endsWith('/activity-stream/data')) return; // its pictures
    const own = name.startsWith('dictionaries/') && WORDS.includes(name.slice(13)), full = own ? path.join(__dirname, name) : path.join(root, name);
    if (fs.statSync(full).isDirectory()) { for (const n of [...new Set([...fs.readdirSync(full), ...(name === 'dictionaries' ? WORDS : [])])].sort()) add(name + '/' + n); return; }
    let data = fs.readFileSync(full);
    if (name.endsWith('/built_in_addons.json')) data = Buffer.from(lean.builtIn(data.toString())); // the build makes this list by itself, so it is made shorter here
    if (name.endsWith('/aboutTabCrashed.ftl')) data = Buffer.from(lean.crashed(name, data.toString()));
    if (name.endsWith('/settings/last_modified.json')) data = Buffer.from(JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(data)).filter(([list]) => !LISTS.includes(list.replace('main/', ''))))));
    const small = zlib.deflateRawSync(data, { level: 9 }), packed = small.length < data.length * 0.9, body = packed ? small : data, title = Buffer.from(name);
    const head = Buffer.alloc(26);
    head.writeUInt16LE(20, 0); head.writeUInt16LE(0, 2); head.writeUInt16LE(packed ? 8 : 0, 4); head.writeUInt16LE(0, 6); head.writeUInt16LE(0x5a21, 8); // one date for all: the same files give the same archive
    head.writeUInt32LE(crc(data), 10); head.writeUInt32LE(body.length, 14); head.writeUInt32LE(data.length, 18); head.writeUInt16LE(title.length, 22);
    const entry = Buffer.alloc(14); entry.writeUInt32LE(at, 10);
    index.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), head, entry, title);
    parts.push(Buffer.from([0x50, 0x4b, 3, 4]), head, title, body);
    at += 30 + title.length + body.length; count++;
  };
  for (const name of names) if (fs.existsSync(path.join(root, name))) add(name);
  const list = Buffer.concat(index), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10); end.writeUInt32LE(list.length, 12); end.writeUInt32LE(at, 16);
  fs.writeFileSync(file, Buffer.concat([...parts, list, end]));
  return count;
}

// Where the build may make links, a part of its files are links into the sources, and fs.cpSync leaves those inside folders as they are. Here everything becomes a real file.
const copy = (a, b) => { if (!fs.statSync(a).isDirectory()) return fs.copyFileSync(a, b); fs.mkdirSync(b, { recursive: true }); for (const name of fs.readdirSync(a)) copy(path.join(a, name), path.join(b, name)); };
fs.mkdirSync(path.join(to, 'browser'), { recursive: true });
const gone = [];
for (const dir of ['', 'browser']) {
  for (const name of fs.readdirSync(path.join(from, dir))) {
    if (INSIDE[dir].includes(name) || (!dir && name === 'browser')) continue;
    if (LEFT.test(name) || UNUSED.test(name) || name.startsWith("private_browsing.")) { // that one looks for firefox.exe
      gone.push(name); continue; }
    // The program is called Velm in the folder and in the task manager too. The engine starts its other processes by the name it was started with.
    copy(path.join(from, dir, name), path.join(to, dir, dir ? name : name.replace(/^firefox(?=\.(exe|VisualElementsManifest\.xml)$)/, 'velm')));
  }
  console.log(path.join(dir, 'omni.ja') + ':', archive(path.join(from, dir), INSIDE[dir], path.join(to, dir, 'omni.ja')), 'files');
}
console.log('left behind:', gone.join(', '));

// What VelmUpdate compares: a later package is a newer one, even with the same engine.
const version = /^Version=(.+)$/m.exec(fs.readFileSync(path.join(to, 'application.ini'), 'utf8'))[1].trim();
fs.writeFileSync(path.join(to, 'velm.json'), JSON.stringify({ version, name: require('./release.json').name, build: Number(new Date().toISOString().replace(/\D/g, '').slice(0, 14)) }));
// The opener and the remover lie beside the program. They are here too, so that an update can bring new ones (VelmHome).
const { work, compile, done } = compiler(JSON.parse(fs.readFileSync(path.join(to, 'velm.json'), 'utf8')), require('./release.json'));
fs.mkdirSync(path.join(to, 'setup'));
compile('Velm.cs', path.join(to, 'setup', 'Velm.exe'));
compile('Setup.cs', path.join(to, 'setup', 'Uninstall.exe'), '/define:UNINSTALL', logo);
done();
fs.rmdirSync(work);
fs.writeFileSync(path.join(to, 'velm-fixed.txt'), require('./prefs.js').FIXED.join('\n') + '\n'); // for setup/Tidy.cs
const opener = path.join(to, '..', 'Velm.cmd');
if (path.basename(to) === 'program' && !fs.existsSync(opener)) fs.writeFileSync(opener, '@echo off\r\nif not exist "%~dp0profile" mkdir "%~dp0profile"\r\nstart "" "%~dp0program\\velm.exe" -profile "%~dp0profile"\r\n');
