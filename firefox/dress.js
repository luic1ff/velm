// Dresses the parts of the engine which live in their own files: the rare windows, the page of passwords, and all the pictures with the fox and other signs of Mozilla.
// Works on the sources (apply.js) and on a loose build: node dress.js <folder>. Running it twice changes nothing.
const fs = require('fs'), path = require('path');
const START = '/* Velm: from here */';

// Files are known by name: their folders differ between the sources and a build.
const SHEETS = /^(unknownContentType|pageInfo|organizer|handler|clientauthask|datetimeinputpickers|webRTC-indicator)\.css$/;
const LOGINS = `/* No pictures bigger than the words, and nothing about an account which Velm does not have. */
.illustration { height: 96px !important; margin-block: 24px 8px; }
section { max-width: 34em; line-height: 1.6; text-align: center; }
section > ul { display: none; }
`;

// The viewer of PDF files: the colours and the letters of Velm on its bar, its panels and its lists.
const PAPERS = `@font-face { font-family: "Velm Onest"; font-weight: 100 900; src: url(chrome://browser/content/velm/onest-cyrillic.woff2); unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116; }
@font-face { font-family: "Velm Onest"; font-weight: 100 900; src: url(chrome://browser/content/velm/onest-latin.woff2); unicode-range: U+0000-00FF, U+2000-206F, U+20AC, U+2122, U+2212; }
@media not (forced-colors: active) {
  :root {
    --velm-ink: light-dark(#0e1d25, #e8eff2); --velm-paper: light-dark(#e6eff2, #1a2428); --velm-sheet: light-dark(#f7fbfc, #243136); --velm-accent: light-dark(#2b5a66, #8cc3d2); --velm-press: light-dark(rgba(14,29,37,.09), rgba(255,255,255,.12)); --velm-rule: light-dark(rgba(14,29,37,.12), rgba(255,255,255,.12));
    --main-color: var(--velm-ink) !important; --text-color: var(--velm-ink) !important; --body-bg-color: light-dark(#d5e1e5, #121a1d) !important;
    --toolbar-bg-color: var(--velm-paper) !important; --sidebar-toolbar-bg-color: var(--velm-paper) !important; --sidebar-narrow-bg-color: var(--velm-paper) !important; --toolbar-background-color: var(--velm-paper) !important;
    --toolbar-border-color: var(--velm-rule) !important; --separator-color: var(--velm-rule) !important; --doorhanger-border-color: var(--velm-rule) !important; --doorhanger-separator-color: var(--velm-rule) !important; --border-color-deemphasized: var(--velm-rule) !important;
    --toolbar-icon-bg-color: var(--velm-ink) !important; --toolbar-icon-hover-bg-color: var(--velm-ink) !important; --toolbarbutton-icon-fill: var(--velm-ink) !important;
    --button-hover-color: var(--velm-press) !important; --button-hover-text-color: var(--velm-ink) !important; --toggled-btn-color: var(--velm-ink) !important; --toggled-btn-text-color: var(--velm-ink) !important; --toggled-btn-bg-color: color-mix(in srgb, var(--velm-accent) 22%, transparent) !important; --toggled-hover-active-btn-color: color-mix(in srgb, var(--velm-accent) 30%, transparent) !important;
    --dropdown-btn-bg-color: var(--velm-press) !important; --dropdown-btn-border: 1px solid transparent !important; --field-color: var(--velm-ink) !important; --field-bg-color: var(--velm-sheet) !important; --field-border-color: var(--velm-rule) !important;
    --doorhanger-bg-color: var(--velm-sheet) !important; --doorhanger-hover-color: var(--velm-ink) !important; --background-color-box: var(--velm-sheet) !important; --background-color-canvas: var(--velm-paper) !important;
    --color-accent-primary: var(--velm-accent) !important; --button-background-color-primary: var(--velm-accent) !important; --progressBar-color: var(--velm-accent) !important; --progressBar-bg-color: var(--velm-paper) !important; --progressBar-blend-color: color-mix(in srgb, var(--velm-accent) 45%, var(--velm-paper)) !important;
    --editor-toolbar-bg-color: var(--velm-sheet) !important; --editor-toolbar-fg-color: var(--velm-ink) !important;
  }
  body, button, input, select, label, .toolbarLabel { font-family: "Velm Onest", "Segoe UI", sans-serif !important; }
}
`;

// ---- pictures
const FOX = /(^|[-_])(fox|foxy|kit|firefox|mascot)([-_.\d]|$)/i;
const ALSO = {
  lock: /^(security-error|cpm-fox-illustration|fox-with-locked-box|lockwise)\.svg$/,
  link: /^(no-connection|error-malformed-url|synced-tabs-error)\.svg$/,
  shield: /^(breach-alert-shield-(check|cross|warning)|shield-(alert|check)|pic-shield|trustpanel-graphic-(enabled|disabled|warning)|etp-advanced-banner|ipprotection-unauthenticated|monitor)\.svg$/,
  leaf: /^(history-empty|synced-tabs-empty|callout-tab-pickup|extensions-panel-empty(-onboarding)?|tab-groups|sync-promo-(bookmarks|turnonsync)|splash-logo|focus-logo|(moz-)?vpn(-promo)?-logo|moz-vpn|vpn-settings-get-started|cfr-(mozilla-)?vpn.*|relay-promo|hero-relay-email-masks|private-promo-asset|person-typing|mr-rtamo-background-image|default-browser-notification-privacy-image|desktop-to-mobile.*|mobile-download-qr.*|hnt-center-animated-no-loop|windows-guidance-static|smart-window(-simplified|-promo-default)?|widget-privacy-.*|empty-chat|onboarding-link-preview-image-longpress)\.svg$/,
};
const LEAF = '<path d="M2 3c5 1 7 6 8 14C5 15 2 10 2 3Z"/><path d="M18 3c-1 6-3 10-6.5 13C11.5 10 13 5 18 3Z" opacity=".5"/>';
const LINE = 'fill="none" stroke="C" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
const DRAW = {
  leaf: LEAF,
  lock: `<rect x="3.5" y="8.5" width="13" height="9" rx="2.8" opacity=".28"/><rect x="3.5" y="8.5" width="13" height="9" rx="2.8" ${LINE}/><path d="M6.5 8.5V6a3.500 3.500 0 0 1 7 0v2.500M10 12v2" ${LINE}/>`,
  shield: `<path d="M10 2.200 16.500 4.500v5c0 4-2.600 6.900-6.500 8.300-3.900-1.400-6.500-4.300-6.500-8.300v-5Z" opacity=".28"/><path d="M10 2.200 16.500 4.500v5c0 4-2.600 6.900-6.500 8.300-3.900-1.400-6.500-4.300-6.500-8.300v-5Z" ${LINE}/>`,
  link: `<circle cx="10" cy="10" r="7.500" opacity=".2"/><path d="M4 8.200a9 9 0 0 1 12 0M6.500 11a5.300 5.300 0 0 1 7 0M10 14.200h.01M4.500 16 15.500 4" ${LINE}/>`,
};
const EMPTY = { '.png': 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', '.gif': 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' };
// The branding of Velm, the marks of other browsers in the import, tests and languages stay as they are.
const KEEP = /[\\/](branding|brands|tests?|locales?|langpacks?|devtools|node_modules|velm|docs|storybook)([\\/]|$)/i;

function kind(name) {
  for (const [sign, names] of Object.entries(ALSO)) if (names.test(name)) return sign;
  return FOX.test(name.replace(/\.\w+$/, '')) ? 'leaf' : null;
}
function picture(file, name) {
  const sign = kind(name), type = path.extname(name).toLowerCase();
  if (!sign) return false;
  if (EMPTY[type]) { const next = Buffer.from(EMPTY[type], 'base64'); if (fs.readFileSync(file).equals(next)) return false; fs.writeFileSync(file, next); return true; }
  if (type != '.svg') return false;
  const old = fs.readFileSync(file, 'utf8');
  if (old.includes('<!-- Velm -->')) return false;
  const head = /<svg[^>]*>/.exec(old)?.[0];
  if (!head) return false;
  const colour = /context-fill/.test(old) ? 'context-fill' : '#3f8494'; // small signs take the colour of their place
  const close = head.replace(/\/>$/, '>');
  fs.writeFileSync(file, `<!-- Velm -->\n${close}<svg width="100%" height="100%" viewBox="0 0 20 20" fill="${colour}">${DRAW[sign].replaceAll('"C"', `"${colour}"`)}</svg></svg>\n`);
  return true;
}

// Some pages forbid everything they do not name. The letters of Velm come from the program itself, so they may be allowed.
function letters(file) {
  const old = fs.readFileSync(file, 'utf8');
  if (!old.includes('Content-Security-Policy') || !/in-content\/common/.test(old) || /font-src/.test(old)) return;
  const next = old.replace(/default-src 'none';/, "default-src 'none'; font-src chrome:;");
  if (next !== old) fs.writeFileSync(file, next);
}

// The reading view: a sheet in the colours of Velm. The other schemes of its own card (sepia, contrast, the person's colours) stay as they are.
const READING = `@font-face { font-family: "Velm Onest"; font-weight: 100 900; src: url(chrome://browser/content/velm/onest-latin-ext.woff2); unicode-range: U+0100-02FF, U+1E00-1EFF, U+20A0-20CF; }
@font-face { font-family: "Velm Onest"; font-weight: 100 900; src: url(chrome://browser/content/velm/onest-cyrillic.woff2); unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116; }
@font-face { font-family: "Velm Onest"; font-weight: 100 900; src: url(chrome://browser/content/velm/onest-latin.woff2); unicode-range: U+0000-00FF, U+2000-206F, U+20AC, U+2122, U+2212; }
body.light { --main-background: #f4f9fa; --main-foreground: #0e1d25; --primary-color: #2b5a66; --icon-fill: #33505a; --popup-background: #f7fbfc; --toolbar-border: rgba(14, 29, 37, .12); --selected-background: rgba(43, 90, 102, .24); }
body.dark { --main-background: #1a2428; --main-foreground: #e8eff2; --primary-color: #8cc3d2; --icon-fill: #cfdde1; --popup-background: #243136; --popup-button-background: #1a2428; --toolbar-border: rgba(255, 255, 255, .14); --toolbar-button-background-hover: rgba(255, 255, 255, .12); --toolbar-button-background-active: rgba(255, 255, 255, .18); --selected-background: rgba(140, 195, 210, .3); --popup-button-selected-foreground: #e8eff2; }
:root[style*="--font-family: sans-serif"] body, .domain, .toolbar-container { font-family: "Velm Onest", "Segoe UI", sans-serif; }
.header > h1 { letter-spacing: -.015em; line-height: 1.2; text-wrap: balance; }
.header > .credits { font-style: normal; }
.toolbar { border-radius: 14px; }
.toolbar-button { border-radius: 10px; }
.moz-reader-content :is(img, video, figure) { border-radius: 12px; }
`;

module.exports = function dress(roots) {
  const css = fs.readFileSync(path.join(__dirname, 'windows.css'), 'utf8'), done = { sheets: [], pictures: [] };
  const add = (file, text) => { const old = fs.readFileSync(file, 'utf8'), next = old.split(START)[0].trimEnd() + '\n\n' + START + '\n' + text; if (next !== old) fs.writeFileSync(file, next); done.sheets.push(file); };
  const walk = (folder) => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name);
      if (KEEP.test(file.slice(root.length))) continue;
      if (entry.isDirectory()) walk(file);
      else if (SHEETS.test(entry.name)) add(file, css);
      else if (entry.name == 'login-intro.css') add(file, LOGINS);
      else if (entry.name == 'aboutReader.css') add(file, READING);
      else if (entry.name == 'viewer.css' && /pdfjs/.test(file)) add(file, PAPERS);
      else if (/\.x?html$/.test(entry.name)) letters(file);
      else if (/\.(svg|png|gif)$/i.test(entry.name) && picture(file, entry.name)) done.pictures.push(file);
    }
  };
  let root;
  for (root of roots) walk(root);
  const names = new Set(done.sheets.map((file) => path.basename(file)));
  if (names.size < 10) throw new Error('windows of the engine have moved, found only: ' + [...names].join(', '));
  return done;
};
if (require.main === module) { const done = module.exports([path.resolve(process.argv[2])]); console.log(done.sheets.length, 'sheets,', done.pictures.length, 'pictures'); if (process.env.LIST) console.log(done.pictures.map((f) => path.basename(f)).join(' ')); }
