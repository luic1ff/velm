// What Firefox starts by itself and Velm does not have. apply.js takes it out of the sources, so it is not switched off but never begun.
// Everything for safety (lists, certificates, permissions), sessions, downloads and extensions stays.
const NOT_STARTED = ['Normandy', 'AboutHomeStartupCache', 'AccountsGlue', 'LinkPreview', 'ReportBrokenSite', 'SharePageAction', 'TaskbarTabsPageAction', 'TaskbarTabsChrome', 'ReducedProtectionNotification',
  'gDataNotificationInfoBar', 'PanicButtonNotifier', 'ResetPBMPanel', 'gBrowserThumbnails', 'gProfiles', 'NewTabPagePreloading', 'PageThumbs', 'ProfilesDatastoreService', 'SelectableProfileService',
  'CaptchaDetectionPingUtils', 'IPProtectionActivator', 'SearchWidgetTracker', 'WidgetManager', 'TabGroupsToolbarButton', 'GenAI', 'QuickSuggest', 'QuickActionsLoaderMessaging', 'UrlbarSearchTermsPersistence',
  'SERPCategorization', 'ContentRelevancyManager', 'WebPushTargeting', 'DefaultAgentScheduler', 'DefaultLaunchOnLogin', 'StartupTelemetry', 'ASRouterNewTabHook', 'Interactions', 'PageDataService',
  'UrlbarProviderSearchTips', 'ActionsProviderContextualSearch',
  'AboutNewTab', 'AboutNewTabResourceMapping', 'AIWindow', 'MonitorAgent', 'FxaSignedInWatcher', 'TabNotesController', 'ProfileMetrics', 'SearchSERPTelemetry'];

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
exports.builtIn = (text) => { const all = JSON.parse(text); all.builtins = all.builtins.filter((b) => !NOT_BUILT_IN.includes(b.addon_id)); return JSON.stringify(all); };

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
  if (end < 0) throw new Error('has changed: ' + why);
  return text.slice(0, at) + '// Velm: ' + why + text.slice(end + to.length);
};
const FILES = {
  // The messages and advice of Mozilla: loads forty modules to find that every source of them is switched off.
  // And the list of other programs' libraries inside the browser, which was made for the same reports.
  'BrowserGlue.sys.mjs': (text) => cut(cut(text, '{\n        name: "ASRouterNewTabHook.createInstance",', '\n      },', 'no messages from Mozilla'),
    '{\n        name: "unblock-untrusted-modules-thread",', '\n      },', 'no list of libraries for reports'),
  // Studied the computer at every start for crash reports, which Velm neither has nor sends.
  'TelemetryStartup.sys.mjs': (text) => cut(text, 'if (aTopic == "profile-after-change") {\n    annotateEnvironment();', '.then(() => annotateEnvironment());\n  }', 'nothing is gathered about the computer'),
  // Before it knows what to open, the engine begins a process for the pages of Firefox. The first page of Velm is its own and needs none; a site gets its process anyway.
  'Tabbrowser.sys.mjs': (text) => cut(text, 'remoteType = lazy.E10SUtils.PRIVILEGED', 'ABOUT_REMOTE_TYPE;', 'the first tab begins without a process\n        remoteType = lazy.E10SUtils.NOT_REMOTE;'),
  'aiwindow.manifest': (text) => exports.manifest(text).text,
  'tabnotes.manifest': (text) => exports.manifest(text).text,
  'ProfileComponents.manifest': (text) => exports.manifest(text).text,
  'BrowserComponents.manifest': (text) => exports.manifest(text).text,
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
