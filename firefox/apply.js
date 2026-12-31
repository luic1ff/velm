// Turns a checkout of Firefox into Velm: name, icons, settings. Can be run again at any time.
//   node firefox/apply.js C:\mozilla-source\velm
const fs = require('node:fs');
const path = require('node:path');

const source = process.argv[2];
if (!source || !fs.existsSync(path.join(source, 'browser/branding/unofficial'))) throw new Error('Not a Firefox checkout: ' + source);
const from = path.join(source, 'browser/branding/unofficial'), to = path.join(source, 'browser/branding/velm');
const icons = path.join(__dirname, 'icons');
const LICENCE = 'This Source Code Form is subject to the terms of the Mozilla Public\nLicense, v. 2.0. If a copy of the MPL was not distributed with this\nfile, You can obtain one at http://mozilla.org/MPL/2.0/.';
const hash = LICENCE.split('\n').map((l) => '# ' + l).join('\n');
const put = (name, text) => fs.writeFileSync(path.join(to, name), text);

// ---- name and icons
fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });

put('configure.sh', `${hash}\n\nMOZ_APP_DISPLAYNAME=Velm\nMOZ_MACBUNDLE_ID=velm\n`);
put('locales/en-US/brand.ftl', `${hash}

-brand-shorter-name = Velm
-brand-short-name = Velm
-brand-shortcut-name = Velm
-brand-full-name = Velm
-brand-product-name = Velm
-vendor-short-name = Velm
trademarkInfo = { " " }
`);
put('locales/en-US/brand.properties', `${hash}\n\nbrandShorterName=Velm\nbrandShortName=Velm\nbrandFullName=Velm\n`);

for (const size of [16, 22, 24, 32, 48, 64, 128, 256]) fs.copyFileSync(path.join(icons, size + '.png'), path.join(to, `default${size}.png`));
for (const name of ['firefox.ico', 'firefox64.ico', 'newtab.ico', 'newwindow.ico', 'pbmode.ico', 'document.ico']) fs.copyFileSync(path.join(icons, 'velm.ico'), path.join(to, name));
for (const [name, size] of [['VisualElements_70.png', 70], ['VisualElements_150.png', 150], ['PrivateBrowsing_70.png', 70], ['PrivateBrowsing_150.png', 150],
  ['content/about-logo.png', 192], ['content/about-logo@2x.png', 384], ['content/about-logo-private.png', 192], ['content/about-logo-private@2x.png', 384]]) fs.copyFileSync(path.join(icons, size + '.png'), path.join(to, name));

const PETALS = '<path d="M2 3c5 1 7 6 8 14C5 15 2 10 2 3Z"/><path d="M18 3c-1 6-3 10-6.500 13C11.500 10 13 5 18 3Z" opacity=".5"/>';
const xml = `<!-- ${LICENCE} -->\n`;
put('content/about-logo.svg', `${xml}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="192" height="192" fill="#2b5a66">${PETALS}</svg>\n`);
const word = `${xml}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40" width="120" height="40" fill="context-fill"><text x="0" y="30" font-family="Segoe UI Variable Display, Segoe UI, sans-serif" font-size="34" font-weight="700" letter-spacing="-1.500">Velm</text></svg>\n`;
put('content/about-wordmark.svg', word);
put('content/firefox-wordmark.svg', word);

// ---- settings a fresh profile starts with
const { PREFS } = require('./prefs.js');
put('pref/firefox-branding.js', `/* ${LICENCE} */\n\n// Written by firefox/apply.js of Velm.\n` + Object.entries(PREFS).map(([name, value]) => `pref("${name}", ${JSON.stringify(value)});`).join('\n') + '\n');

// ---- the interface: our files beside those of Firefox, and three places which mention them
const base = path.join(source, 'browser/base'), ui = path.join(__dirname, 'ui');
fs.rmSync(path.join(base, 'content/velm'), { recursive: true, force: true });
fs.cpSync(ui, path.join(base, 'content/velm'), { recursive: true });
// Shared with the Electron Velm, and the font.
const src = path.join(__dirname, '../src'), font = path.join(__dirname, '../node_modules/@fontsource-variable/onest/files');
const shared = { 'lang.js': path.join(src, 'lang.js'), 'address.js': path.join(src, 'address.js'), 'licenses.txt': path.join(src, 'licenses.txt') };
for (const name of ['apps.js', 'sites.js', 'motion.js']) shared[name] = path.join(src, 'ui', name);
for (const part of ['latin', 'latin-ext', 'cyrillic']) shared[`onest-${part}.woff2`] = path.join(font, `onest-${part}-wght-normal.woff2`);
for (const [name, file] of Object.entries(shared)) fs.copyFileSync(file, path.join(base, 'content/velm', name));
const patch = (file, mark, find, add) => {
  const name = path.join(base, file), text = fs.readFileSync(name, 'utf8').split('\n').filter((line) => !line.includes(mark));
  const at = text.findLastIndex((line) => line.includes(find));
  if (at < 0) throw new Error(`${file} has changed: no "${find}"`);
  text.splice(at + 1, 0, ...add);
  const next = text.join('\n');
  if (next !== fs.readFileSync(name, 'utf8')) fs.writeFileSync(name, next);
};
patch('jar.mn', 'content/browser/velm/', 'content/browser/blanktab.html', fs.readdirSync(path.join(base, 'content/velm')).map((f) => `        content/browser/velm/${f} (content/velm/${f})`));
patch('content/browser.xhtml', 'content/velm/', '<script src="chrome://browser/content/browser-main.js">', ['  <link rel="stylesheet" href="chrome://browser/content/velm/velm.css" />', ...['lang', 'words', 'address', 'find', 'velm'].map((name) => `  <script src="chrome://browser/content/velm/${name}.js"></script>`)]);

// ---- the engine's own pages (errors, extensions, settings) in the colours of Velm
const look = path.join(source, 'toolkit/themes/shared/in-content/common-shared.css'), START = '/* Velm: from here */', was = fs.readFileSync(look, 'utf8');
const now = was.split(START)[0].trimEnd() + '\n\n' + START + '\n' + fs.readFileSync(path.join(__dirname, 'pages.css'), 'utf8');
if (now !== was) fs.writeFileSync(look, now);

// ---- only what Velm does not have itself stays in the engine's settings; its mascot and logos give way to the logo of Velm
const append = (name, css) => { const file = path.join(source, name), old = fs.readFileSync(file, 'utf8'), next = old.split(START)[0].trimEnd() + '\n\n' + START + '\n' + css; if (next !== old) fs.writeFileSync(file, next); };
append('browser/themes/shared/preferences/preferences.css', `:root { --background-color-canvas: light-dark(#e6eff2, #1a2428) !important; }
:is(#category-general, #category-sync, #category-home, #category-search, #category-appearance, #category-downloads, #category-languages, #category-ai-features, #category-experimental, #category-about-firefox, #category-more-from-mozilla, #helpButton,
  #category-tabs-browsing, #addonsButton, #searchInput, setting-group:is([groupid="securityPrivacyStatus"], [groupid="dataCollection"]),
  #setting-control-protectionsDashboardLink, #setting-control-relayIntegration, #setting-control-keyboardCustomkeysLink, #setting-control-addressBarNavigationLink) { display: none !important; }
`);
append('toolkit/components/prompts/content/commonDialog.css', fs.readFileSync(path.join(__dirname, 'dialog.css'), 'utf8'));
append('toolkit/mozapps/extensions/content/aboutaddons.css', `moz-page-nav-button:is(#category-theme, #preferencesButton, [data-l10n-id="sidebar-help-button-title"]) { display: none !important; }
`);
const SIGN = '<path d="M2 3c5 1 7 6 8 14C5 15 2 10 2 3Z"/><path d="M18 3c-1 6-3 10-6.5 13C11.5 10 13 5 18 3Z" opacity=".5"/>';
for (const name of ['toolkit/themes/shared/extensions/kit-addons', 'toolkit/themes/shared/extensions/kit-themes', ...['concerned', 'confetti', 'happy', 'holding-lock', 'in-circle', 'sympathetic'].map((n) => 'toolkit/themes/shared/illustrations/kit-' + n),
  'browser/themes/shared/icons/firefox-view', 'browser/themes/shared/icons/window-firefox', 'browser/themes/shared/preferences/fox-ai', 'browser/themes/shared/privatebrowsing/kit-pbw', 'browser/themes/shared/privatebrowsing/fox-tail',
  ...['firefox', 'foxy', 'kit-history-import', 'kit-page-history', 'kit-pinned-tabs-promo', 'kit-qr-tabs-devices-empty', 'kit-tabs-devices-error', 'kit-tabs-devices'].map((n) => 'browser/themes/shared/sidebar/' + n), ...['firefox', 'firefox-enterprise', 'share-firefox'].map((n) => 'browser/base/content/logos/' + n)]) {
  const file = path.join(source, name + '.svg');
  if (!fs.existsSync(file)) continue;
  const old = fs.readFileSync(file, 'utf8'), head = /<svg[^>]*>/.exec(old)[0];
  // Small signs take the colour of their place, pictures have the colour of Velm.
  const next = '<!-- Velm -->\n' + head + '<svg width="100%" height="100%" viewBox="0 0 20 20" fill="' + (/context-fill/.test(head) ? 'context-fill' : '#3f8494') + '">' + SIGN + '</svg></svg>\n';
  if (!old.startsWith('<!-- Velm -->')) fs.writeFileSync(file, next);
}

// ---- rare windows, the page of passwords, and no foxes in the pictures
require('./dress.js')(['browser', 'toolkit', 'security/manager'].map((name) => path.join(source, name)));

// ---- parts of Firefox which Velm does not have are not even started
const lean = require('./lean.js');
const remake = (name, change) => { const file = path.join(source, name), old = fs.readFileSync(file, 'utf8'), next = change(old); if (next !== old) fs.writeFileSync(file, next); };
lean.trim(['toolkit/modules', 'browser/components', 'browser/modules', 'toolkit/components/telemetry', 'toolkit/profile', 'toolkit/mozapps/extensions', 'toolkit/components/translations', 'services/settings'].map((name) => path.join(source, name)));
remake('toolkit/components/processsingleton/CustomElementsListener.sys.mjs', lean.listener);

// ---- a new profile starts without the bookmarks of Mozilla (the build wants at least one line for its preprocessor in this file)
const marks = ['browser/base/content/default-bookmarks.html', 'browser/components/places/content/default-bookmarks.html'].map((f) => path.join(source, f)).find((f) => fs.existsSync(f));
if (!marks) throw new Error('default-bookmarks.html has moved');
fs.writeFileSync(marks, '#define VELM\n<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<!DOCTYPE html>\n<html><head><meta charset="utf-8"><title></title></head><body><h1></h1><dl></dl></body></html>\n');

// ---- how to build
const config = `# The compiled engine is downloaded from Mozilla, only the interface is built here.
ac_add_options --enable-artifact-builds
# The build fetches its own tools (off by default for releases):
ac_add_options --enable-bootstrap
ac_add_options --with-branding=browser/branding/velm
ac_add_options --with-app-basename=Velm
ac_add_options --disable-crashreporter
ac_add_options --disable-updater
mk_add_options MOZ_OBJDIR=@TOPSRCDIR@/obj-velm
`, configFile = path.join(source, 'mozconfig');
// Touching it without a need makes the next build start almost from the beginning.
if (!fs.existsSync(configFile) || fs.readFileSync(configFile, 'utf8') !== config) fs.writeFileSync(configFile, config);
console.log('Velm applied to', source);
