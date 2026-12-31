// The settings a fresh profile starts with. apply.js puts them into the engine; pack.js tells the installer which of them nobody chooses in Velm (FIXED):
// those are taken out of a profile when a new build meets it, so that an old Velm cannot hold the new one back.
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
  // All the matches of the search on a page are marked, also at the scrollbar. Whether a video goes along when its tab is left, by site.
  'findbar.highlightAll': true, 'ui.textHighlightBackground': '#ffe08a', 'ui.textHighlightForeground': '#1d1d1d', 'ui.textSelectAttentionBackground': '#2f7f92', 'ui.textSelectAttentionForeground': '#ffffff', 'velm.floats': '{}',
  // The same site under another name: every login of Velm is a container of the engine. When old tabs were last spoken of.
  'privacy.userContext.enabled': true, 'velm.logins': '', 'velm.tidy.at': 0,
  'velm.saver': true, 'velm.pins': '',
  'velm.quick': 'bookmarks,history,downloads,settings,equal', 'velm.background': '',
  // A site without https is asked about first (VelmWaitChild); links lose the marks by which people are followed, while the shield is on (VelmAds).
  'dom.security.https_only_mode': true, 'dom.security.https_only_mode_ever_enabled': true, 'privacy.query_stripping.strip_list': 'utm_source utm_medium utm_campaign utm_term utm_content utm_id fbclid gclid gbraid wbraid dclid yclid ysclid _openstat msclkid igshid mc_eid twclid ttclid vero_id oly_enc_id oly_anon_id _hsenc _hsmi mkt_tok',
  'browser.tabs.hoverPreview.enabled': false, 'browser.toolbars.bookmarks.visibility': 'never', 'privacy.trackingprotection.enabled': true,
  'velm.layout': 'side', 'velm.side.width': 216, 'velm.side.narrow': false, 'velm.tabs.mark': 'icons', 'velm.language': 'auto', 'velm.engine': 'google', 'velm.motion': true, 'velm.pass': true, 'velm.pet': true, 'velm.pet.wear': 'season', 'velm.pet.place': -1, 'velm.shelf': true, 'velm.live': true, 'velm.google': true, 'velm.ai': true, 'velm.hints': true, 'velm.dark': false,
  // The page is translated by the engine, the card for it is Velm's own.
  'browser.translations.automaticallyPopup': false, 'velm.translate.always': '',
  'velm.favourites': 'mail,drive,maps,youtube,photos,calendar,docs', 'velm.apps': '[]', 'widget.windows.mica': true, 'widget.windows.mica.toplevel-backdrop': 2,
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
  'velm.update.url': 'https://github.com/luic1ff/velm/releases/download/updates/', 'velm.update.key': 'NLkLkQWiVrc/hITwjeidgnzvqY69SJrde3GgJfj6Lts=', 'velm.update.auto': true,
  // Where the form "Leave feedback" goes: the address of a Google form (…/formResponse) and its fields for the kind, the text, the contact and the version. While it is empty, Velm shows no form.
  'velm.feedback.url': 'https://docs.google.com/forms/d/e/1FAIpQLSe6Y1cQmcYi5Mx5jYoDNoJDHwibyVCig4lWH-Ln_FMDlPAQPQ/formResponse',
  'velm.feedback.fields': 'entry.1073762271,entry.1141735032,entry.123886746,entry.1798716058',
  // Velm must not update itself into Firefox.
  'app.update.auto': false, 'app.update.interval': 86400, 'app.update.promptWaitTime': 86400, 'app.update.badgeWaitTime': 0, 'app.update.checkInstallTime': false, 'app.update.checkInstallTime.days': 9999,
  'app.update.url.manual': '', 'app.update.url.details': '', 'devtools.selfxss.count': 5,
  // The developer tools: taller, and the ones used every day come first.
  'devtools.toolbox.footer.height': 360, 'devtools.toolbox.tabsOrder': 'inspector,webconsole,jsdebugger,netmonitor,storage,styleeditor,performance,memory,accessibility,application,dom'
};
// Chosen by a person or kept by the engine for them. Of the names with "velm." only the addresses are not.
const CHOSEN = ['ui.textScaleFactor', 'privacy.trackingprotection.enabled', 'browser.startup.page', 'intl.locale.requested', 'devtools.toolbox.footer.height', 'devtools.toolbox.tabsOrder', 'devtools.selfxss.count'];
const FIXED = Object.keys(PREFS).filter((name) => (name.startsWith('velm.') ? /^velm\.(update\.(url|key)|feedback\.)/.test(name) : !CHOSEN.includes(name)));
module.exports = { PREFS, FIXED };
