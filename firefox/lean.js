// What Firefox starts by itself and Velm does not have. apply.js takes it out of the sources, so it is not switched off but never begun.
// Everything for safety (lists, certificates, permissions), sessions, downloads and extensions stays.
const NOT_STARTED = ['Normandy', 'AboutHomeStartupCache', 'AccountsGlue', 'LinkPreview', 'ReportBrokenSite', 'SharePageAction', 'TaskbarTabsPageAction', 'TaskbarTabsChrome', 'ReducedProtectionNotification',
  'gDataNotificationInfoBar', 'PanicButtonNotifier', 'ResetPBMPanel', 'gBrowserThumbnails', 'gProfiles', 'NewTabPagePreloading', 'PageThumbs', 'ProfilesDatastoreService', 'SelectableProfileService',
  'CaptchaDetectionPingUtils', 'IPProtectionActivator', 'SearchWidgetTracker', 'WidgetManager', 'TabGroupsToolbarButton', 'GenAI', 'QuickSuggest', 'QuickActionsLoaderMessaging', 'UrlbarSearchTermsPersistence',
  'SERPCategorization', 'ContentRelevancyManager', 'WebPushTargeting', 'DefaultAgentScheduler', 'DefaultLaunchOnLogin', 'StartupTelemetry', 'ASRouterNewTabHook', 'Interactions', 'PageDataService',
  'UrlbarProviderSearchTips', 'ActionsProviderContextualSearch'];

// browser/components/BrowserComponents.manifest: lines "category <when> <file> <Name.method>".
exports.manifest = (text) => {
  const seen = new Set();
  const next = text.split('\n').filter((line) => {
    const name = /^category\s+browser-\S+\s+\S+\s+(\w+)\.\w+/.exec(line)?.[1];
    if (!NOT_STARTED.includes(name)) return true;
    seen.add(name);
    return false;
  }).join('\n');
  return { text: next, gone: [...seen] };
};

// Extensions built into Firefox which only work for Mozilla: its paid VPN and the count of where people search. Each keeps a page open in the background.
const NOT_BUILT_IN = ['ipp-activator@mozilla.com', 'addons-search-detection@mozilla.com'];
exports.builtIn = (text) => { const all = JSON.parse(text); all.builtins = all.builtins.filter((b) => !NOT_BUILT_IN.includes(b.addon_id)); return JSON.stringify(all); };

// CustomElementsListener.sys.mjs: every inner page gets all the parts of which the windows of Firefox are made. The pages of Velm have none of them.
const URLS = 'doc.URL != "about:blank"';
exports.listener = (text) => {
  if (text.includes('content/velm/')) return text;
  if (!text.includes(URLS)) throw new Error('CustomElementsListener.sys.mjs has changed');
  return text.replace(URLS, URLS + ' &&\n        !doc.URL.startsWith("chrome://browser/content/velm/")');
};
