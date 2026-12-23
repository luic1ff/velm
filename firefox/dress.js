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
      else if (/\.x?html$/.test(entry.name)) letters(file);
      else if (/\.(svg|png|gif)$/i.test(entry.name) && picture(file, entry.name)) done.pictures.push(file);
    }
  };
  let root;
  for (root of roots) walk(root);
  const names = new Set(done.sheets.map((file) => path.basename(file)));
  if (names.size < 8) throw new Error('windows of the engine have moved, found only: ' + [...names].join(', '));
  return done;
};
if (require.main === module) { const done = module.exports([path.resolve(process.argv[2])]); console.log(done.sheets.length, 'sheets,', done.pictures.length, 'pictures'); if (process.env.LIST) console.log(done.pictures.map((f) => path.basename(f)).join(' ')); }
