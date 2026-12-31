// What Firefox starts by itself and Velm does not have. apply.js takes it out of the sources, so it is not switched off but never begun.
// Everything for safety (lists, certificates, permissions), sessions, downloads and extensions stays.
const NOT_STARTED = ['Normandy', 'AboutHomeStartupCache', 'AccountsGlue', 'LinkPreview', 'ReportBrokenSite', 'SharePageAction', 'TaskbarTabsPageAction', 'TaskbarTabsChrome', 'ReducedProtectionNotification',
  'gDataNotificationInfoBar', 'PanicButtonNotifier', 'ResetPBMPanel', 'gBrowserThumbnails', 'gProfiles', 'NewTabPagePreloading', 'PageThumbs', 'ProfilesDatastoreService', 'SelectableProfileService',
  'CaptchaDetectionPingUtils', 'IPProtectionActivator', 'SearchWidgetTracker', 'WidgetManager', 'TabGroupsToolbarButton', 'GenAI', 'QuickSuggest', 'QuickActionsLoaderMessaging', 'UrlbarSearchTermsPersistence',
  'SERPCategorization', 'ContentRelevancyManager', 'WebPushTargeting', 'DefaultAgentScheduler', 'DefaultLaunchOnLogin', 'StartupTelemetry', 'ASRouterNewTabHook', 'Interactions', 'PageDataService',
  'UrlbarProviderSearchTips', 'ActionsProviderContextualSearch',
  'AboutNewTab', 'AboutNewTabResourceMapping', 'AIWindow', 'MonitorAgent', 'FxaSignedInWatcher', 'TabNotesController', 'ProfileMetrics', 'SearchSERPTelemetry', 'NewTabUtils',
  // The colour of the buttons on the bars of Firefox, which are hidden; and its list for the taskbar, gathered from the history every few minutes: Windows does not show it for Velm.
  'ToolbarIconColor', 'WinTaskbarJumpList'];

// *.manifest: lines "category <when> <file> <Name.method>".
exports.manifest = (text) => {
  const seen = new Set();
  const next = text.split('\n').filter((line) => {
    const name = /^category\s+(?:browser|first)-\S+\s+\S+\s+(\w+)\.\w+/.exec(line)?.[1];
    if (!NOT_STARTED.includes(name)) return true;
    seen.add(name);
    return false;
  }).join('\n');
  return { text: next, gone: [...seen] };
};

// Extensions built into Firefox which only work for Mozilla: its paid VPN and the count of where people search; and its new tab page, instead of which Velm has its own. Each keeps a page open in the background.
const NOT_BUILT_IN = ['ipp-activator@mozilla.com', 'addons-search-detection@mozilla.com', 'newtab@mozilla.org'];
// The engine checks a field only with the dictionary of the language of the page: on an English site every Russian word would be wrong. These names never match a language,
// so it takes the list in "spellchecker.dictionary" (speak() in velm.js): all of them at once.
exports.builtIn = (text) => { const all = JSON.parse(text); all.builtins = all.builtins.filter((b) => !NOT_BUILT_IN.includes(b.addon_id)); all.dictionaries = { 'x-velm-en': 'dictionaries/en-US.dic', 'x-velm-ru': 'dictionaries/ru.dic', 'x-velm-uk': 'dictionaries/uk.dic' }; return JSON.stringify(all); };

// CustomElementsListener.sys.mjs: every inner page gets all the parts of which the windows of Firefox are made. The pages of Velm have none of them.
const URLS = 'doc.URL != "about:blank"';
exports.listener = (text) => {
  if (text.includes('content/velm/')) return text;
  if (!text.includes(URLS)) throw new Error('CustomElementsListener.sys.mjs has changed');
  return text.replace(URLS, URLS + ' &&\n        !doc.URL.startsWith("chrome://browser/content/velm/")');
};

// What is begun by the code itself, not by the lists above.
const cut = (text, from, to, why) => {
  if (text.includes('// Velm: ' + why)) return text;
  const at = text.indexOf(from), end = at < 0 ? -1 : text.indexOf(to, at);
  if (at < 0 || end < 0) throw new Error('has changed: ' + why);
  return text.slice(0, at) + '// Velm: ' + why + text.slice(end + to.length);
};
// Lists of Mozilla for what Velm does not have: experiments (a megabyte), instructions of the AI assistant (two), the new tab page, counting of searches, advice, leaks (switched off). The lists for safety and for sites stay, all of them.
exports.LISTS = ['nimbus-desktop-experiments', 'nimbus-secure-experiments', 'normandy-recipes-capabilities', 'ai-window-prompts', 'newtab-section-layouts', 'newtab-sections-ordering', 'newtab-wallpapers-v2', 'top-sites',
  'search-telemetry-v2', 'search-categorization', 'urlbar-persisted-search-terms', 'cfr', 'message-groups', 'whats-new-panel', 'ms-language-packs', 'fxmonitor-breaches'];
const FILES = {
  // A profile of an earlier Velm still has these lists, and the engine renews what it has.
  'remote-settings.sys.mjs': (text) => {
    const line = '  async function _client(bucketName, collectionName) {\n';
    if (text.includes('// Velm: not asked for')) return text;
    if (text.split(line).length !== 2) throw new Error('has changed: remote-settings.sys.mjs');
    return text.replace(line, line + '    // Velm: not asked for\n    if (' + JSON.stringify(exports.LISTS) + '.includes(collectionName)) return null;\n');
  },
  // The lists come once a day, in the first minute after the start, and keep the processor and the disk busy for seconds. Now this waits until nobody touches the computer, three minutes at most.
  // Closed before that: the engine asks again at the next start, not in a day.
  'RemoteSettingsComponents.sys.mjs': (text) => {
    if (text.includes('// Velm: in a quiet moment')) return text;
    const from = '  notify() {\n    lazy.RemoteSettings.pollChanges({ trigger: "timer" }).catch(e =>\n      console.error(e)\n    );\n  },';
    if (!text.includes(from)) throw new Error('has changed: RemoteSettingsComponents.sys.mjs');
    return text.replace(from, `  // Velm: in a quiet moment
  async notify() {
    const idle = Cc["@mozilla.org/widget/useridleservice;1"].getService(Ci.nsIUserIdleService), { setTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
    let closed = false;
    const again = () => { closed = true; Services.prefs.clearUserPref("app.update.lastUpdateTime.services-settings-poll-changes"); };
    Services.obs.addObserver(again, "quit-application-granted");
    for (let i = 0; i < 36 && !closed; i++) {
      let quiet = 0;
      try { quiet = idle.idleTime; } catch { /* no such service here */ }
      if (i > 1 && quiet > 20000) break;
      await new Promise(done => setTimeout(done, 5000));
    }
    Services.obs.removeObserver(again, "quit-application-granted");
    if (!closed) lazy.RemoteSettings.pollChanges({ trigger: "timer" }).catch(e => console.error(e));
  },`);
  },
  // The messages and advice of Mozilla: loads forty modules to find that every source of them is switched off.
  // And the list of other programs' libraries inside the browser, which was made for the same reports.
  // Its offer to become the default browser and the button of its greeting bring the same messages in again, with the experiments of Mozilla.
  'BrowserGlue.sys.mjs': (text) => [['ASRouterNewTabHook.createInstance', 'no messages from Mozilla'], ['unblock-untrusted-modules-thread', 'no list of libraries for reports'],
    ['BrowserGlue._maybeShowDefaultBrowserPrompt', 'no offer to become the default browser'], ['AWToolbarButton.SetupButton', 'no button of the greeting of Firefox'], ['_addBreachAlertsPrefObserver', 'no alerts about leaks, they are switched off'],
    ['BrowserGlue._monitorScreenshotsPref', 'the picture of a page is its own']]
    .reduce((all, [name, why]) => cut(all, '{\n        name: "' + name + '",', '\n      },', why), cut(cut(text, 'lazy.SearchSERPTelemetry.', 'init();', 'nobody counts searches'), 'lazy.Interactions.init();', 'lazy.PageDataService.init();', 'nobody studies how pages are read')),
  'PageActions.sys.mjs': (text) => cut(text, 'lazy.setTimeout(async () => {\n      await lazy.ASRouter.waitForInitialized;', 'sendTriggerMessage(trigger);\n    }, 500);', 'no advice about the buttons of the address bar'),
  // The profiles of Firefox bring its whole backup service with them, to copy a profile. Velm has neither.
  'SelectableProfile.sys.mjs': (text) => {
    const line = 'import { BackupService } from "moz-src:///browser/components/backup/BackupService.sys.mjs";\n';
    if (text.includes('// Velm: backups only when asked for')) return text;
    if (!text.includes(line) || !text.includes('new BackupService()')) throw new Error('has changed: SelectableProfile.sys.mjs');
    return text.replace(line, '// Velm: backups only when asked for\n').replace('new BackupService()', '(new (ChromeUtils.importESModule("moz-src:///browser/components/backup/BackupService.sys.mjs").BackupService)())');
  },
  // Studied the computer at every start for crash reports, which Velm neither has nor sends.
  'TelemetryStartup.sys.mjs': (text) => cut(text, 'if (aTopic == "profile-after-change") {\n    annotateEnvironment();', '.then(() => annotateEnvironment());\n  }', 'nothing is gathered about the computer'),
  // Before it knows what to open, the engine begins a process for the pages of Firefox. The first page of Velm is its own and needs none; a site gets its process anyway.
  'Tabbrowser.sys.mjs': (text) => cut(text, 'remoteType = lazy.E10SUtils.PRIVILEGED', 'ABOUT_REMOTE_TYPE;', 'the first tab begins without a process\n        remoteType = lazy.E10SUtils.NOT_REMOTE;'),
  // The address bar of Firefox is hidden and never asked, yet it began with its twenty-five helpers. Two are left, others in the engine look for them by name.
  'UrlbarProvidersManager.sys.mjs': (text) => {
    if (text.includes('// Velm: only what is asked for')) return text;
    const from = 'info =>\n      info.supportedSAPs.includes(sapName)\n';
    if (text.split(from).length !== 2) throw new Error('has changed: UrlbarProvidersManager.sys.mjs');
    return text.replace(from, 'info => // Velm: only what is asked for\n      ["UrlbarProviderHeuristicFallback", "UrlbarProviderGlobalActions", "UrlbarProviderSearchSuggestions"].includes(info.name) &&\n      info.supportedSAPs.includes(sapName)\n');
  },
  // Which language a page is in: its helper stayed for ever with seventeen megabytes. Now it leaves after a minute without work; it needs a moment to come back, in its own thread.
  'LanguageDetector.sys.mjs': (text) => {
    if (text.includes('// Velm: leaves when idle')) return text;
    const from = ['  LARGE_STRING = 1.5 * 1024 * 1024;\n', '  IDLE_TIMEOUT = 10_000;\n'];
    if (from.some((line) => text.split(line).length !== 2)) throw new Error('has changed: LanguageDetector.sys.mjs');
    return text.replace(from[0], '  LARGE_STRING = 0; // Velm: leaves when idle\n').replace(from[1], '  IDLE_TIMEOUT = 60_000;\n');
  },
  // The names of the dictionaries of Velm (builtIn), as people should see them.
  'InlineSpellChecker.sys.mjs': (text) => {
    const from = 'getLocaleDisplayNames(undefined, list)', to = 'getLocaleDisplayNames(undefined, list.map(name => name.replace("x-velm-", "")))';
    if (text.includes(to)) return text;
    if (text.split(from).length !== 2) throw new Error('has changed: InlineSpellChecker.sys.mjs');
    return text.replace(from, to);
  },
  // The list of downloaded AI models among the extensions: Velm has none, and it brought half of the AI code with it.
  'extensions.manifest': (text) => text.split('\n').filter((line) => !line.includes('ModelHubProvider')).join('\n'),
  'aiwindow.manifest': (text) => exports.manifest(text).text,
  'tabnotes.manifest': (text) => exports.manifest(text).text,
  'ProfileComponents.manifest': (text) => exports.manifest(text).text,
  'BrowserComponents.manifest': (text) => exports.manifest(text).text,
};
// A page that has crashed spoke with the voice of Firefox and promised a report which nobody sends. pack.js gives it the words of Velm.
const { words } = require('../src/lang.js'), COLUMNS = ['ru', 'uk', 'en-US', 'de', 'es-ES', 'fr', 'pl', 'ro'];
exports.crashed = (name, text) => {
  const column = COLUMNS.indexOf(/(?:^|\/)localization\/([^/]+)\/browser\/aboutTabCrashed\.ftl$/.exec(name)?.[1]);
  if (column < 0) return text;
  const say = (key) => words.get(key)[column] || key;
  const own = { 'crashed-title': say('Страница перестала работать'), 'crashed-header': say('Страница перестала работать'), 'crashed-offer-help': '{ "" }', 'crashed-single-offer-help-message': say('Обычно помогает открыть её заново.') };
  for (const [id, value] of Object.entries(own)) { const line = new RegExp('^' + id + ' = .*$', 'm'); if (!line.test(text)) throw new Error('has changed: ' + name); text = text.replace(line, () => id + ' = ' + value); }
  return text;
};
// Works on the sources (apply.js) and on a loose build: node lean.js <folder>. Running it twice changes nothing.
exports.trim = (roots) => {
  const { readdirSync, readFileSync, writeFileSync } = require('node:fs'), { join } = require('node:path'), seen = new Set();
  const walk = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const file = join(folder, entry.name);
      if (entry.isDirectory()) { if (!/^(tests?|node_modules|devtools|locales?)$/.test(entry.name)) walk(file); continue; }
      if (!Object.hasOwn(FILES, entry.name)) continue;
      const old = readFileSync(file, 'utf8').replaceAll('\r\n', '\n'), next = FILES[entry.name](old);
      if (next !== old) writeFileSync(file, next);
      seen.add(entry.name);
    }
  };
  roots.forEach(walk);
  const lost = Object.keys(FILES).filter((name) => !seen.has(name));
  if (lost.length) throw new Error('parts of the engine have moved: ' + lost.join(', '));
};
if (require.main === module) exports.trim([process.argv[2]]);
