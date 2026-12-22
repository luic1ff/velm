// node scripts/notices.js: gathers the licences of everything shipped with Velm. Run it after changing dependencies.
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), modules = path.join(root, 'node_modules');
const skip = new Set(['electron']); // added below; its own dependencies only install it
const seen = new Map();

function visit(name) {
  if (seen.has(name) || skip.has(name)) return;
  const dir = path.join(modules, name), info = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const file = fs.readdirSync(dir).find((f) => /^(licen[cs]e|copying)/i.test(f));
  const source = (typeof info.repository === 'string' ? info.repository : info.repository?.url || '').replace(/^git\+|\.git$/g, '');
  seen.set(name, { name, version: info.version, license: info.license, source, text: file ? fs.readFileSync(path.join(dir, file), 'utf8').trim() : '' });
  Object.keys(info.dependencies || {}).forEach(visit);
}
Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).dependencies).forEach(visit);

const MIT = (who) => `MIT License

Copyright (c) ${who}

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
const parts = [
  { name: 'electron', license: 'MIT', source: 'https://github.com/electron/electron', text: fs.readFileSync(path.join(modules, 'electron/LICENSE'), 'utf8').trim() },
  ...seen.values(),
  { name: 'lobehub/lobe-icons (marks of AI services)', license: 'MIT', source: 'https://github.com/lobehub/lobe-icons', text: MIT('LobeHub') },
  { name: 'gilbarbara/logos and simple-icons (marks of services)', license: 'CC0-1.0', source: 'https://github.com/gilbarbara/logos, https://github.com/simple-icons/simple-icons', text: 'The drawings are in the public domain. The trademarks remain with their owners.' },
  { name: 'Ad filter lists (EasyList, EasyPrivacy, uBlock Origin and others)', license: 'GPL-3.0 / CC BY-SA 3.0', source: 'https://easylist.to, https://github.com/uBlockOrigin/uAssets', text: 'Not included in Velm: the program downloads them on the user\'s computer from https://github.com/ghostery/adblocker.' }
];
const texts = new Map(); // the same licence text is printed once
const body = parts.map((p) => {
  const twin = p.text && texts.get(p.text);
  if (p.text && !twin) texts.set(p.text, p.name);
  return `${'='.repeat(78)}\n${p.name}${p.version ? ' ' + p.version : ''}\nLicence: ${p.license}\nSource: ${p.source}\n${'='.repeat(78)}\n\n${twin ? 'The same text as for ' + twin + '.' : p.text || 'Licence text: https://spdx.org/licenses/' + p.license + '.html'}\n`;
}).join('\n');
fs.writeFileSync(path.join(root, 'src/licenses.txt'), 'Third-party components of Velm\n\nThe source code of components under MPL-2.0 is available, unmodified, at the addresses below.\nChromium has its own file, LICENSES.chromium.html, next to the program.\n\n' + body);
console.log(parts.map((p) => `${p.name}: ${p.license}${p.text ? '' : ' (no text!)'}`).join('\n'));
