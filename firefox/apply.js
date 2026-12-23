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
const PREFS = {
  // No first-run pages, no nagging.
  'startup.homepage_override_url': '', 'startup.homepage_welcome_url': '', 'startup.homepage_welcome_url.additional': '',
  'browser.aboutwelcome.enabled': false, 'browser.shell.checkDefaultBrowser': false, 'browser.preonboarding.enabled': false, 'termsofuse.bypassNotification': true,
  // Velm collects nothing, and Mozilla gets nothing about its users either.
  'datareporting.policy.dataSubmissionEnabled': false, 'datareporting.healthreport.uploadEnabled': false, 'datareporting.usage.uploadEnabled': false,
  'toolkit.telemetry.unified': false, 'toolkit.telemetry.enabled': false, 'browser.newtabpage.activity-stream.telemetry': false, 'browser.newtabpage.activity-stream.feeds.telemetry': false,
  'app.shield.optoutstudies.enabled': false, 'app.normandy.enabled': false, 'browser.discovery.enabled': false,
  // A calm new tab without sponsors.
  'browser.newtabpage.activity-stream.showSponsored': false, 'browser.newtabpage.activity-stream.showSponsoredTopSites': false, 'browser.newtabpage.activity-stream.showSponsoredCheckboxes': false,
  'browser.newtabpage.activity-stream.feeds.section.topstories': false, 'browser.newtabpage.activity-stream.feeds.topsites': false, 'browser.newtabpage.activity-stream.showWeather': false,
  'browser.urlbar.suggest.quicksuggest.sponsored': false, 'browser.urlbar.suggest.quicksuggest.nonsponsored': false,
  'browser.newtabpage.activity-stream.asrouter.userprefs.cfr.addons': false, 'browser.newtabpage.activity-stream.asrouter.userprefs.cfr.features': false,
  // The tabs and panels are Velm's own (ui/velm.js); glass, sleeping tabs.
  'sidebar.revamp': false, 'sidebar.verticalTabs': false, 'browser.tabs.splitView.enabled': true, 'browser.tabs.closeWindowWithLastTab': false, 'browser.newtab.preload': false, 'browser.download.alwaysOpenPanel': false, 'browser.download.panel.shown': true, // otherwise the first download of a profile brings out the panel of Firefox
  'velm.quick': 'bookmarks,history,downloads,settings', 'velm.background': '',
  'browser.tabs.hoverPreview.enabled': false, 'browser.toolbars.bookmarks.visibility': 'never', 'privacy.trackingprotection.enabled': true,
  'velm.layout': 'side', 'velm.language': 'auto', 'velm.engine': 'google', 'velm.motion': true, 'velm.pass': true, 'velm.live': true, 'velm.google': true, 'velm.ai': true, 'velm.hints': true, 'velm.dark': false,
  // The page is translated by the engine, the card for it is Velm's own.
  'browser.translations.automaticallyPopup': false, 'velm.translate.always': '',
  'velm.favourites': 'account,search,maps,youtube,play,mail,meet,contacts,drive', 'widget.windows.mica': true, 'widget.windows.mica.toplevel-backdrop': 2,
  // Microsoft's library for the system window buttons. Velm draws its own, and with it every step of a moved window took 3 ms instead of 0.4: on a slower computer the window lagged behind the mouse.
  'widget.windows.windowsappsdk.enabled': false,
  'velm.accent.light': 'auto', 'velm.accent.dark': 'auto', 'browser.startup.page': 3, 'browser.startup.homepage': 'chrome://browser/content/velm/start.html', 'browser.tabs.unloadOnLowMemory': true,
  // Nothing of Firefox before the window of Velm: neither the drawn placeholder nor an empty window.
  'browser.startup.preXulSkeletonUI': false, 'browser.startup.blankWindow': false, 'widget.windows.mica.popups': 0,
  // A private window is a window of Velm: no program, shortcut and icon of its own.
  'browser.privateWindowSeparation.enabled': false,
  // Services of Mozilla that Velm does not have.
  'identity.fxaccounts.enabled': false, 'signon.firefoxRelay.feature': 'disabled', 'browser.ml.chat.enabled': false, 'browser.ml.chat.menu': false, 'browser.preferences.moreFromMozilla': false, 'browser.vpn_promo.enabled': false,
  'browser.promo.focus.enabled': false, 'extensions.getAddons.showPane': false, 'extensions.htmlaboutaddons.recommendations.enabled': false, 'intl.multilingual.liveReload': true, 'intl.locale.requested': '', 'pdfjs.featuresNotificationImpressionCount': 99, 'pdfjs.enableNewBadge': false, 'browser.netError.illustration.enabled': false,
  // Nothing of Mozilla works in the background without a need: experiments, messages, its new tab, copies of the profile, models, counting.
  // Lists for safety (certificates, dangerous extensions, trackers), site fixes and notifications of sites stay.
  'nimbus.rollouts.enabled': false, 'messaging-system.rsexperimentloader.enabled': false, 'browser.newtabpage.activity-stream.asrouter.providers.cfr': 'null',
  'browser.newtabpage.activity-stream.asrouter.providers.onboarding': 'null', 'browser.newtabpage.activity-stream.asrouter.providers.message-groups': 'null',
  'browser.newtabpage.activity-stream.asrouter.providers.messaging-experiments': 'null', 'browser.newtabpage.activity-stream.feeds.system.topstories': false,
  'browser.newtabpage.activity-stream.feeds.system.topsites': false, 'browser.newtabpage.activity-stream.discoverystream.enabled': false, 'browser.startup.homepage.abouthome_cache.enabled': false,
  'browser.pagethumbnails.capturing_disabled': true, 'browser.backup.enabled': false, 'browser.backup.archive.enabled': false, 'browser.backup.restore.enabled': false, 'browser.profiles.enabled': false,
  'browser.taskbarTabs.enabled': false, 'browser.ml.enable': false, 'browser.ml.linkPreview.enabled': false, 'browser.tabs.groups.smart.enabled': false, 'browser.smartwindow.agent.enabled': false,
  'extensions.formautofill.useml': false, 'browser.places.interactions.enabled': false, 'browser.search.serpEventTelemetryCategorization.enabled': false, 'browser.region.update.enabled': false,
  'browser.urlbar.quicksuggest.online.enabled': false, 'extensions.systemAddon.update.enabled': false, 'extensions.getAddons.cache.enabled': false, 'signon.management.page.breach-alerts.enabled': false,
  'toolkit.telemetry.archive.enabled': false, 'toolkit.telemetry.bhrPing.enabled': false, 'toolkit.telemetry.firstShutdownPing.enabled': false, 'toolkit.telemetry.newProfilePing.enabled': false,
  'toolkit.telemetry.shutdownPingSender.enabled': false,
  // One spare process is ready for the next site instead of three: 20 MB each.
  'dom.ipc.processPrelaunch.fission.number': 1,
  // Updates of Velm itself (release.js): the address of the folder, ending with /, and the author's public key. While they are empty, Velm does not look for updates.
  'velm.update.url': '', 'velm.update.key': '', 'velm.update.auto': true,
  // Where the form "Leave feedback" goes: the address of a Google form (…/formResponse) and its fields for the kind, the text, the contact and the version. While it is empty, Velm shows no form.
  'velm.feedback.url': 'https://docs.google.com/forms/d/e/1FAIpQLSe6Y1cQmcYi5Mx5jYoDNoJDHwibyVCig4lWH-Ln_FMDlPAQPQ/formResponse',
  'velm.feedback.fields': 'entry.1073762271,entry.1141735032,entry.123886746,entry.1798716058',
  // Velm must not update itself into Firefox.
  'app.update.auto': false, 'app.update.interval': 86400, 'app.update.promptWaitTime': 86400, 'app.update.badgeWaitTime': 0, 'app.update.checkInstallTime': false, 'app.update.checkInstallTime.days': 9999,
  'app.update.url.manual': '', 'app.update.url.details': '', 'devtools.selfxss.count': 5,
  // The developer tools: taller, and the ones used every day come first.
  'devtools.toolbox.footer.height': 360, 'devtools.toolbox.tabsOrder': 'inspector,webconsole,jsdebugger,netmonitor,storage,styleeditor,performance,memory,accessibility,application,dom'
};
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
patch('content/browser.xhtml', 'content/velm/', '<script src="chrome://browser/content/browser-main.js">', ['  <link rel="stylesheet" href="chrome://browser/content/velm/velm.css" />', ...['lang', 'words', 'address', 'velm'].map((name) => `  <script src="chrome://browser/content/velm/${name}.js"></script>`)]);

// ---- the engine's own pages (errors, extensions, settings) in the colours of Velm
const look = path.join(source, 'toolkit/themes/shared/in-content/common-shared.css'), START = '/* Velm: from here */', was = fs.readFileSync(look, 'utf8');
const now = was.split(START)[0].trimEnd() + `

${START}
@media not (forced-colors) {
  :root {
    --background-color-canvas: light-dark(#e6eff2, #1a2428);
    --background-color-box: light-dark(#f7fbfc, #243136);
    --text-color: light-dark(#0e1d25, #e8eff2);
    --border-color: light-dark(rgba(14, 29, 37, .14), rgba(255, 255, 255, .14));
    --color-accent-primary: light-dark(#2b5a66, #8cc3d2);
    --color-accent-primary-hover: light-dark(#234b55, #a3d0dc);
    --color-accent-primary-active: light-dark(#1b3b43, #b9dce5);
    --border-radius-small: 11px;
    --border-radius-medium: 14px;
    --button-border-radius: 12px;
  }
}
`;
if (now !== was) fs.writeFileSync(look, now);

// ---- only what Velm does not have itself stays in the engine's settings; its mascot and logos give way to the logo of Velm
const append = (name, css) => { const file = path.join(source, name), old = fs.readFileSync(file, 'utf8'), next = old.split(START)[0].trimEnd() + '\n\n' + START + '\n' + css; if (next !== old) fs.writeFileSync(file, next); };
append('browser/themes/shared/preferences/preferences.css', `:root { --background-color-canvas: light-dark(#e6eff2, #1a2428) !important; }
:is(#category-general, #category-sync, #category-home, #category-search, #category-appearance, #category-downloads, #category-languages, #category-ai-features, #category-experimental, #category-about-firefox, #category-more-from-mozilla, #helpButton,
  #category-tabs-browsing, #addonsButton, #searchInput, setting-group:is([groupid="securityPrivacyStatus"], [groupid="dataCollection"]),
  #setting-control-protectionsDashboardLink, #setting-control-relayIntegration, #setting-control-keyboardCustomkeysLink, #setting-control-addressBarNavigationLink) { display: none !important; }
`);
append('toolkit/content/commonDialog.css', fs.readFileSync(path.join(__dirname, 'dialog.css'), 'utf8'));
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

// ---- parts of Firefox which Velm does not have are not even started
const lean = require('./lean.js');
const remake = (name, change) => { const file = path.join(source, name), old = fs.readFileSync(file, 'utf8'), next = change(old); if (next !== old) fs.writeFileSync(file, next); };
remake('browser/components/BrowserComponents.manifest', (text) => lean.manifest(text).text);
remake('toolkit/components/processsingleton/CustomElementsListener.sys.mjs', lean.listener);

// ---- a new profile starts without the bookmarks of Mozilla
const marks = ['browser/base/content/default-bookmarks.html', 'browser/components/places/content/default-bookmarks.html'].map((f) => path.join(source, f)).find((f) => fs.existsSync(f));
if (!marks) throw new Error('default-bookmarks.html has moved');
fs.writeFileSync(marks, '<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<!DOCTYPE html>\n<html><head><meta charset="utf-8"><title></title></head><body><h1></h1><dl></dl></body></html>\n');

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
