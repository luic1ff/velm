/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The shell of Velm. The panels of Firefox are out of sight; the whole interface is four pages of our own (index.html):
   the window itself under the site, the popups, the island and the window buttons above it.
   This file tells them what goes on in the engine (push) and does what they ask (commands). */
/* global L10nRegistry, L10nFileSource, Services, ChromeUtils, gBrowser, gInitialPages, delayedStartupPromise, Cc, Ci, VelmLang, VelmAddress */
"use strict";

var velm = {
  BASE: "chrome://browser/content/velm/",
  START: "chrome://browser/content/velm/start.html",
  parts: {},
  // A resting window has a resting clock: it shows the time of the last frame, perhaps minutes ago. A movement which starts
  // by such a clock may be over before its first frame, so it waits for the next one.
  steady(win, movement) {
    if (win.performance.now() - win.document.timeline.currentTime < 34) return movement;
    movement.pause();
    win.requestAnimationFrame(() => { if (movement.playState == "paused") movement.play(); });
    return movement;
  },
  connect(win) {
    const { steady } = this, { animate } = win.Element.prototype;
    win.Element.prototype.animate = function (...how) { return steady(win, animate.apply(this, how)); };
    const part = win.location.hash.slice(1);
    const it = (this.parts[part] = { ...this.parts[part], win, on: {}, ready: false, sent: "" });
    win.docShell.windowDraggingAllowed = true; // only top windows may have places to drag them by; ours is drawn inside
    win.addEventListener("load", () => { it.ready = true; this.arrived(part); }, { once: true });
    this.listen(win, part);
    return {
      send: (name, value) => {
        try { this.commands[name]?.(value); } catch (e) { console.error("velm: " + name, e); }
      },
      on: (name, run) => { it.on[name] = run; },
      drag: (event, id) => this.dragFile(event, id),
    };
  },
  emit(part, name, value) {
    const it = this.parts[part];
    if (!it?.ready || !it.on[name]) return;
    try { it.on[name](value); } catch (e) { console.error(`velm: ${part}.${name}`, e); }
  },
};

if (document.documentElement.getAttribute("windowtype") == "navigator:browser") {
  gInitialPages.push(velm.START);
  if (Services.appinfo.OS == "WINNT") {
    // The installed Velm keeps its profile beside the program (setup/Velm.cs). Opened past Velm.exe, the engine would settle in the folder of Firefox: then the right one is opened instead.
    const root = Services.dirsvc.get("GreD", Ci.nsIFile).parent, opener = root.clone(), here = Services.dirsvc.get("ProfD", Ci.nsIFile);
    opener.append("Velm.exe");
    if (opener.exists() && Services.dirsvc.get("UAppData", Ci.nsIFile).contains(here)) {
      const run = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
      run.init(opener);
      run.runw(false, [], 0);
      Services.startup.quit(Ci.nsIAppStartup.eForceQuit);
    }
    // The name the shortcut has too: Windows keeps the windows with it, apart from those of Firefox, and pins the shortcut, not the bare program.
    window.addEventListener("load", () => {
      try { Cc["@mozilla.org/windows-taskbar;1"].getService(Ci.nsIWinTaskbar).setGroupIdForWindow(window, "Velm.Browser"); } catch (e) { console.error("velm: taskbar", e); }
    }, { once: true });
  }
  // The engine makes its list of languages before it can see the translations put beside it (languages.ps1), so they are added here, once.
  {
    const known = L10nRegistry.getInstance(), own = ["ru", "uk", "de", "es-ES", "fr", "pl", "ro"];
    // Only what the engine does not see itself: the packed program knows them already, and with two sources for one language a missing string makes the engine try every mixture of their files,
    // 2 to the power of their number. In Ukrainian that took all the memory of the computer right after the start (01.01.2027).
    const languages = own.filter((l) => !known.getAvailableLocales().includes(l));
    if (languages.length && !known.hasSource("velm-toolkit")) {
      known.registerSources([
        new L10nFileSource("velm-toolkit", "app", languages, "resource://gre/localization/{locale}/"),
        new L10nFileSource("velm-browser", "app", languages, "resource://app/localization/{locale}/"),
      ]);
      Services.locale.availableLocales = [...new Set([...Services.locale.availableLocales, ...languages])];
    }
  }
  const { AboutNewTab } = ChromeUtils.importESModule("resource:///modules/AboutNewTab.sys.mjs");
  if (AboutNewTab.newTabURL != velm.START) AboutNewTab.newTabURL = velm.START;
  try {
    ChromeUtils.registerWindowActor("Velm", {
      parent: { esModuleURI: velm.BASE + "VelmParent.sys.mjs" },
      child: { esModuleURI: velm.BASE + "VelmChild.sys.mjs", events: { play: { capture: true }, DOMContentLoaded: {}, DOMWindowCreated: {}, DOMDocElementInserted: {} } },
      matches: ["http://*/*", "https://*/*", "file:///*"], allFrames: true, messageManagerGroups: ["browsers"],
      safeForUntrustedWebProcess: true, // it can only say "there is a video" and the like
    });
    ChromeUtils.registerWindowActor("VelmWait", {
      parent: { esModuleURI: velm.BASE + "VelmWaitParent.sys.mjs" },
      child: { esModuleURI: velm.BASE + "VelmWaitChild.sys.mjs", events: { DOMContentLoaded: {} } },
      matches: ["about:neterror?*", "about:httpsonlyerror?*"], messageManagerGroups: ["browsers"],
      safeForUntrustedWebProcess: true, // the page stands in the process of the site; the parent believes only what it sees itself
    });
  } catch (e) { /* another window has done it */ }
  ChromeUtils.importESModule(velm.BASE + "VelmAds.sys.mjs").VelmAds.start();
  ChromeUtils.importESModule(velm.BASE + "VelmRest.sys.mjs").VelmRest.start();
  ChromeUtils.importESModule(velm.BASE + "VelmUpdate.sys.mjs").VelmUpdate.start().catch(console.error);
  ChromeUtils.importESModule(velm.BASE + "VelmHome.sys.mjs").VelmHome.start().catch(console.error);
  setTimeout(() => ChromeUtils.importESModule(velm.BASE + "VelmCopy.sys.mjs").VelmCopy.start(), 60000);
  // Before the window is shown: the first thing seen is Velm. (The window waits for the pages put into it.)
  window.addEventListener("DOMContentLoaded", () => velm.start(), { once: true });
}

Object.assign(velm, (() => {
  const GAP = 8, STRIP = 12, HTML = "http://www.w3.org/1999/xhtml";
  const lazy = {};
  ChromeUtils.defineESModuleGetters(lazy, {
    ContextualIdentityService: "moz-src:///toolkit/components/contextualidentity/ContextualIdentityService.sys.mjs",
    ContentBlockingAllowList: "moz-src:///toolkit/components/antitracking/ContentBlockingAllowList.sys.mjs",
    PageThumbs: "resource://gre/modules/PageThumbs.sys.mjs",
    DownloadHistory: "resource://gre/modules/DownloadHistory.sys.mjs",
    Downloads: "resource://gre/modules/Downloads.sys.mjs",
    BrowserUtils: "resource://gre/modules/BrowserUtils.sys.mjs",
    DownloadsCommon: "moz-src:///browser/components/downloads/DownloadsCommon.sys.mjs",
    PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
    PrivateBrowsingUtils: "resource://gre/modules/PrivateBrowsingUtils.sys.mjs",
    LanguageDetector: "moz-src:///toolkit/components/translations/LanguageDetector.sys.mjs",
    Translator: "chrome://global/content/translations/Translator.mjs",
    VelmImport: velm.BASE + "VelmImport.sys.mjs",
    VelmPasswords: velm.BASE + "VelmPasswords.sys.mjs",
    VelmCopy: velm.BASE + "VelmCopy.sys.mjs",
    VelmHide: velm.BASE + "VelmHide.sys.mjs",
    attachSwipe: velm.BASE + "VelmSwipe.sys.mjs",
    AboutReaderParent: "resource:///actors/AboutReaderParent.sys.mjs",
    VelmForms: velm.BASE + "VelmForms.sys.mjs",
    VelmLater: velm.BASE + "VelmLater.sys.mjs",
    SessionStore: "moz-src:///browser/components/sessionstore/SessionStore.sys.mjs",
    SearchService: "moz-src:///toolkit/components/search/SearchService.sys.mjs",
    SiteDataManager: "resource:///modules/SiteDataManager.sys.mjs",
    SitePermissions: "resource:///modules/SitePermissions.sys.mjs",
    TranslationsParent: "resource://gre/actors/TranslationsParent.sys.mjs",
    webrtcUI: "resource:///modules/webrtcUI.sys.mjs",
  });
  const say = (...a) => VelmLang.say(...a);
  const { VelmVoice } = ChromeUtils.importESModule(velm.BASE + "VelmVoice.sys.mjs");
  const { VelmUpdate } = ChromeUtils.importESModule(velm.BASE + "VelmUpdate.sys.mjs");
  const { VelmRest } = ChromeUtils.importESModule(velm.BASE + "VelmRest.sys.mjs");
  const { VelmHome } = ChromeUtils.importESModule(velm.BASE + "VelmHome.sys.mjs");

  // ---- settings
  const ACCENTS = ["auto", "mint", "sea", "sky", "lavender", "rose", "peach", "sand", "graphite"], YES = [true, false];
  ACCENTS.includes = (value) => ACCENTS.indexOf(value) >= 0 || /^h(\d{1,2}|[12]\d\d|3[0-5]\d)$/.test(value); // a ready one, or any hue from the strip
  const SETTINGS = {
    layout: ["velm.layout", ["side", "top", "none"]], language: ["velm.language", ["auto", "ru", "uk", "en", "de", "es", "fr", "pl", "ro"]], engine: ["velm.engine", [...VelmAddress.ORDER, "own"]],
    accentLight: ["velm.accent.light", ACCENTS], accentDark: ["velm.accent.dark", ACCENTS], size: ["velm.size", ["usual", "large", "huge"]],
    mark: ["velm.tabs.mark", ["icons", "dots"]], narrow: ["velm.side.narrow", YES],
    motion: ["velm.motion", YES], pass: ["velm.pass", YES], pet: ["velm.pet", YES], petWear: ["velm.pet.wear", ["season", "none", "glasses", "bow", "cap", "scarf"]], shelfOn: ["velm.shelf", YES], saver: ["velm.saver", YES], live: ["velm.live", YES], google: ["velm.google", YES], ai: ["velm.ai", YES], hints: ["velm.hints", YES],
    shield: ["privacy.trackingprotection.enabled", YES], dark: ["velm.dark", YES], renew: ["velm.update.auto", YES],
  };
  const THEME = "ui.systemUsesDarkTheme", PLACE = "browser.download.useDownloadDir", KEEP = "browser.startup.page"; // 3: the tabs of the last time, 1: a new tab
  const get = (key) => {
    const [name, values] = SETTINGS[key];
    const value = values == YES ? Services.prefs.getBoolPref(name, !["dark", "narrow"].includes(key)) : Services.prefs.getStringPref(name, values[0]);
    return values.includes(value) ? value : values[0];
  };
  // Dark in the evening: the hours are one's own. One timer waits for the next change; the computer may sleep through it, so waking up counts too.
  const HOURS = { themeFrom: ["velm.theme.from", 21], themeTo: ["velm.theme.to", 7] }, BY_TIME = "velm.theme.time", hourOf = (key) => { const h = Services.prefs.getIntPref(...HOURS[key]); return h >= 0 && h < 24 ? h : HOURS[key][1]; };
  let themeClock = 0;
  function themeByTime() {
    clearTimeout(themeClock);
    if (!Services.prefs.getBoolPref(BY_TIME, false)) return;
    const now = new Date(), from = hourOf("themeFrom"), to = hourOf("themeTo"), h = now.getHours(), dark = from == to ? false : from < to ? h >= from && h < to : h >= from || h < to;
    if (Services.prefs.getIntPref(THEME, -1) != Number(dark)) Services.prefs.setIntPref(THEME, Number(dark));
    const next = Math.min(...[from, to].map((hour) => { const t = new Date(now); t.setHours(hour, 0, 0, 0); if (t <= now) t.setDate(t.getDate() + 1); return t; }));
    themeClock = setTimeout(themeByTime, Math.min(next - now + 500, 36e5));
  }
  const theme = () => Services.prefs.getBoolPref(BY_TIME, false) ? "time" : (Services.prefs.prefHasUserValue(THEME) ? (Services.prefs.getIntPref(THEME) ? "dark" : "light") : "system");
  const QUICK = ["bookmarks", "history", "downloads", "settings", "equal", "private", "extensions", "reopen", "dark"];
  const quick = () => { const on = Services.prefs.getStringPref("velm.quick", "bookmarks,history,downloads,settings,equal").split(","); return QUICK.filter((name) => on.includes(name)); };
  const favourites = () => Services.prefs.getStringPref("velm.favourites", "mail,drive,maps,youtube,photos,calendar,docs").split(",").filter(Boolean);
  // Sites a person has put beside the services of Google: only addresses of the web, whatever stands in the profile.
  const OWN = "velm.apps", webOnly = (url) => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u.href : ""; } catch { return ""; } };
  const ownApps = () => { try { const list = JSON.parse(Services.prefs.getStringPref(OWN, "[]")); return Array.isArray(list) ? list.filter((a) => webOnly(a?.url)).map((a) => ({ url: webOnly(a.url), title: String(a.title || "").slice(0, 80) })).slice(0, 24) : []; } catch { return []; } };
  async function sendApps() {
    const items = ownApps().map((a) => colored({ ...a, host: showHost(a.url) }));
    await faces(items);
    velm.emit("overlay", "apps", items);
  }

  // ---- a search engine of one's own
  const OWN_ENGINE = "velm.engine.own";
  function readOwn() { let it = null; try { it = JSON.parse(Services.prefs.getStringPref(OWN_ENGINE, "null")); } catch { /* spoiled: none */ } VelmAddress.own = VelmAddress.ownFrom(it); }
  readOwn();

  // ---- tabs closed lately, the last one first
  function closedTabs() {
    try {
      return lazy.SessionStore.getClosedTabDataForWindow(window).map(({ closedId, closedAt, title, state }) => { const url = state?.entries?.[Math.max(0, (state.index || state.entries.length) - 1)]?.url || ""; return { id: closedId, at: closedAt, title: title || showHost(url), url }; })
        .filter((t) => /^https?:/.test(t.url)).slice(0, 12).map(colored);
    } catch (e) { console.error("velm: closed tabs", e); return []; }
  }

  // ---- the equalizer: five numbers from -12 to 12. The pages read them from the shared data, those with sound are told at once (VelmChild).
  const EQUAL = "velm.equal";
  const equal = () => { const v = Services.prefs.getStringPref(EQUAL, "").split(",").map(Number); return v.length == 5 && v.every((n) => Math.abs(n) <= 12) ? v : [0, 0, 0, 0, 0]; };
  function shareEqual() {
    const v = equal(), now = Services.ppmm.sharedData.get(EQUAL);
    if (now ? now.join() == v.join() : !v.some(Boolean)) return;
    Services.ppmm.sharedData.set(EQUAL, v);
    Services.ppmm.sharedData.flush();
  }
  function tellEqual() {
    shareEqual();
    for (const w of Services.wm.getEnumerator("navigator:browser")) for (const tab of w.gBrowser?.tabs ?? []) {
      if (!tab.soundPlaying && more(tab).equal === undefined) continue;
      for (const context of tab.linkedBrowser.browsingContext?.getAllBrowsingContextsInSubtree() ?? []) try { context.currentWindowGlobal.getActor("Velm").sendAsyncMessage("equal", equal()); } catch { /* not a web page */ }
    }
  }

  function set({ key, value }) {
    if (key == "theme") {
      Services.prefs.setBoolPref(BY_TIME, value == "time");
      if (value == "time") themeByTime();
      else if (value == "system") Services.prefs.clearUserPref(THEME);
      else Services.prefs.setIntPref(THEME, value == "dark" ? 1 : 0);
    } else if (HOURS[key]) { if (Number.isInteger(value) && value >= 0 && value < 24) Services.prefs.setIntPref(HOURS[key][0], value); themeByTime(); }
    else if (key == "ask") Services.prefs.setBoolPref(PLACE, !value);
    else if (key == "petAt") { if (Number.isInteger(value) && value >= 0 && value <= 100) Services.prefs.setIntPref("velm.pet.place", value); }
    else if (key == "keep") Services.prefs.setIntPref(KEEP, value ? 3 : 1);
    else if (SETTINGS[key]?.[1].includes(value)) {
      const [name, values] = SETTINGS[key];
      if (values == YES) Services.prefs.setBoolPref(name, value);
      else Services.prefs.setStringPref(name, value);
      if (key == "shield") gBrowser.selectedBrowser.reload();
      if (key == "dark") for (const w of Services.wm.getEnumerator("navigator:browser")) for (const b of w.gBrowser?.browsers ?? []) try { b.browsingContext?.currentWindowGlobal?.getActor("Velm").sendAsyncMessage("dark"); } catch { /* not a web page */ }
    }
    push();
  }

  // The size of Velm itself: the engine makes the whole window larger, and the pages are made smaller by as much, so they stay as they were.
  const SCALE = "ui.textScaleFactor", SIZES = { usual: 1, large: 1.15, huge: 1.3 };
  // Pixels are whole parts of the engine's own unit (1/60 of an inch part), so the share is counted from what really came out.
  const share = () => { const s = SIZES[get("size")], unit = Math.round(60 / window.devicePixelRatio); return s == 1 ? 1 : Math.round(unit * s) / unit; };
  function resize() {
    const s = SIZES[get("size")];
    if (s == 1) return Services.prefs.clearUserPref(SCALE);
    let own = 100; // what is chosen in Windows itself
    try {
      const reg = Cc["@mozilla.org/windows-registry-key;1"].createInstance(Ci.nsIWindowsRegKey);
      reg.open(Ci.nsIWindowsRegKey.ROOT_KEY_CURRENT_USER, "Software\\Microsoft\\Accessibility", Ci.nsIWindowsRegKey.ACCESS_READ);
      own = reg.readIntValue("TextScaleFactor") || 100;
      reg.close();
    } catch { /* never changed */ }
    Services.prefs.setIntPref(SCALE, Math.round(own * s));
  }

  // Ready sets: several settings with one press. The theme, the colours and what goes to the search engine by letters are never switched on by them.
  const SETS = {
    calm: { live: false, google: false, ai: false, hints: false, motion: true, pass: true, pet: true, shield: true },
    least: { layout: "none", live: false, google: false, ai: false, hints: false, pet: false, shelfOn: false, motion: true, pass: true, shield: true, quick: "" },
    weak: { motion: false, pass: false, pet: false, live: false, shield: true },
    full: { live: true, google: true, ai: true, motion: true, pass: true, pet: true, shelfOn: true, shield: true, quick: QUICK.join(",") },
  }, BEFORE = "velm.set.before";
  const valueOf = (key) => (key == "quick" ? quick().join(",") : get(key));
  const setNow = () => Object.keys(SETS).find((name) => Object.entries(SETS[name]).every(([key, value]) => valueOf(key) === value)) || "";
  const before = () => { try { return JSON.parse(Services.prefs.getStringPref(BEFORE, "")); } catch { return null; } };
  const putAll = (values) => { for (const [key, value] of Object.entries(values)) if (valueOf(key) !== value) { if (key == "quick") Services.prefs.setStringPref("velm.quick", value); else set({ key, value }); } push(); };
  function preset(name) {
    const was = before();
    if (name == "back") { Services.prefs.clearUserPref(BEFORE); if (was) putAll(was.values); return push(); }
    if (!Object.hasOwn(SETS, name) || setNow() == name) return;
    // From one set to another "as it was" still means before the first of them. After changes by hand it means those.
    if (!was || was.name != setNow()) keepBefore(name); else keepBefore(name, was.values);
    putAll(SETS[name]);
  }
  const keepBefore = (name, values = Object.fromEntries([...new Set(Object.values(SETS).flatMap(Object.keys))].map((key) => [key, valueOf(key)]))) => Services.prefs.setStringPref(BEFORE, JSON.stringify({ name, values }));

  // Velm speaks the chosen language and asks sites for it.
  function speak() {
    const os = Cc["@mozilla.org/intl/ospreferences;1"].getService(Ci.mozIOSPreferences).systemLocales, own = get("language");
    VelmLang.use(own == "auto" ? VelmLang.best(os) : own);
    const list = [...new Set([...(own == "auto" ? [] : [own]), ...os, ...os.map((l) => l.split("-")[0]), "en-US", "en"])].join(", ");
    // The engine's own menus, questions and pages speak it too.
    const engine = { en: "en-US", es: "es-ES" }[VelmLang.current] || VelmLang.current;
    if (Services.locale.requestedLocales[0] != engine) {
      Services.locale.requestedLocales = [engine];
      for (const el of document.querySelectorAll("stringbundle")) el.src = el.src; // these remember the old words
    }
    if (Services.prefs.getStringPref("intl.accept_languages", "") != list) Services.prefs.setStringPref("intl.accept_languages", list);
    // Spelling of all the languages people here write in at once. What was chosen in the menu of a field stays.
    const near = [VelmLang.current, ...os.map((l) => l.split("-")[0])];
    const words = near.includes("ru") || near.includes("uk") ? "x-velm-ru,x-velm-uk,x-velm-en" : "x-velm-en", { prefs } = Services;
    if (["", "en-US", prefs.getStringPref("velm.spelling", "")].includes(prefs.getStringPref("spellchecker.dictionary", "")) && prefs.getStringPref("velm.spelling", "") != words) {
      prefs.setStringPref("spellchecker.dictionary", words); // a default would not do: the engine reads it as an address of a file
      prefs.setStringPref("velm.spelling", words);
    }
  }

  // "Search for ..." in the menu of a page uses the same search engine.
  async function sameEngine() {
    const { SearchService: S } = lazy;
    await S.init();
    const mine = VelmAddress.ENGINES[get("engine")], url = VelmAddress.searchUrl(get("engine"), "{searchTerms}").replaceAll("%7BsearchTerms%7D", "{searchTerms}"), OWN_ONE = "velm.engine.added";
    // Not every one comes with the engine; one's own may have changed since.
    let wanted = S.getEngineByName(mine.name);
    const added = Services.prefs.getStringPref(OWN_ONE, "");
    if (wanted && added.startsWith(mine.name + "\n") && added != mine.name + "\n" + url) { await S.removeEngine(wanted, S.CHANGE_REASON.USER); wanted = null; }
    if (!wanted) { wanted = await S.addUserEngine({ name: mine.name, url }); Services.prefs.setStringPref(OWN_ONE, mine.name + "\n" + url); }
    if (wanted && S.defaultEngine != wanted) await S.setDefault(wanted, S.CHANGE_REASON.USER);
  }

  // ---- tabs
  const ids = new WeakMap(), extra = new WeakMap(), bunch = new Set(); // tabs chosen together, see chooseTab
  let pickedFrom = null;
  let nextId = 1;
  function idOf(tab) {
    if (!ids.has(tab)) ids.set(tab, nextId++);
    return ids.get(tab);
  }
  // What Velm itself knows about a tab.
  function more(tab) {
    if (!extra.has(tab)) extra.set(tab, {});
    return extra.get(tab);
  }
  const tabOf = (id) => { const tab = gBrowser.tabs.find((t) => ids.get(t) === Number(id)); return tab?.isConnected && !tab.closing ? tab : null; };
  const all = () => gBrowser.tabContainer.nonHiddenTabs; // also those in a folded group
  const EMPTY = /^(about:(blank|newtab|home|privatebrowsing)|chrome:\/\/browser\/content\/(velm\/start|blanktab)\.html)$/;
  // The reading view has an address of its own; for everything in Velm the page stays the page it was made from.
  const READER = "about:reader?url=", rawOf = (tab) => tab.linkedBrowser?.currentURI?.spec ?? "", isReading = (tab) => rawOf(tab).startsWith(READER);
  const urlOf = (tab) => { const url = rawOf(tab); if (!url.startsWith(READER)) return url; try { return new URLSearchParams(url.slice(url.indexOf("?"))).get("url") || url; } catch { return url; } };
  // "fresh": opened as the start page, which the engine is still loading. Without it the empty page covers the window for a moment.
  const isStart = (tab) => EMPTY.test(urlOf(tab)) && (!(tab.hasAttribute("busy") && urlOf(tab) == "about:blank") || !!more(tab).fresh);
  const colors = new Map(); // host → colour of its icon

  // Icons of sites. They are long strings, so the interface gets each of them once and then knows it by its number.
  const icons = new Map(), iconAt = new Map(); // icon → number, host → number
  let nextIcon = 1;
  function iconOf(tab, url) {
    const data = gBrowser.getIcon(tab) || tab.getAttribute("image") || "", host = hostOf(url);
    if (!/^(data:image|https?:|moz-remote-image:|page-icon:)/.test(data)) return (/^https?:/.test(url) && iconAt.get(host)) || 0; // a site seen before keeps its icon while the page is on its way
    let n = icons.get(data);
    if (!n) {
      // Of the sites that are long gone. Some sites draw a new icon many times a minute: the interface has to forget the old ones too, or the memory grows without end.
      if (icons.size > 100 + gBrowser.tabs.length) {
        const used = new Set(gBrowser.tabs.map((t) => icons.get(gBrowser.getIcon(t) || t.getAttribute("image")))), gone = [];
        for (const [text, k] of icons) if (!used.has(k)) { icons.delete(text); gone.push(k); }
        for (const [h, k] of iconAt) if (!used.has(k)) iconAt.delete(h);
        for (const part of WITH_TABS) velm.emit(part, "icon", { gone });
      }
      icons.set(data, (n = nextIcon++));
      for (const part of WITH_TABS) velm.emit(part, "icon", { n, data });
    }
    iconAt.set(host, n);
    return n;
  }
  const WITH_TABS = ["main", "overlay"];

  function hostOf(url) {
    try { const u = new URL(url); return u.host.replace(/^www\./, "") || url; } catch { return url; }
  }
  function showHost(url) {
    if (!url) return "";
    if (!/^https?:/.test(url)) return url.split(/[?#]/)[0];
    const host = hostOf(url);
    let name = host;
    // Cyrillic .рф names are readable; other international names stay encoded, since they can imitate known sites.
    try { const readable = Services.io.newURI(url).displayHost.replace(/^www\./, ""); if (/^[а-яё0-9.-]+\.рф$/i.test(readable)) name = readable; } catch {}
    return name; // whether the connection is safe is said by the lock, see trust
  }
  function describe(tab) {
    const start = isStart(tab), url = start ? null : urlOf(tab);
    return {
      id: idOf(tab), url, host: url == "about:blank" && tab.hasAttribute("busy") ? showHost(more(tab).going || "") : url ? showHost(url) : "", title: start ? "" : tab.label, color: url ? colors.get(hostOf(url)) || null : null, theme: url && more(tab).theme?.host == hostOf(url) ? more(tab).theme.color : null,
      icon: url ? iconOf(tab, url) : 0, sound: !!tab.soundPlaying && !tab.muted, muted: !!tab.muted || undefined, pinned: tab.pinned || undefined, group: tab.group?.id, picked: (bunch.size > 1 && bunch.has(tab)) || undefined, login: loginOf(tab) || undefined,
      choosing: isChoosing(tab) || undefined, asleep: !tab.linkedPanel || tab.hasAttribute("pending"), loading: tab.hasAttribute("busy") && !start, error: null, blocked: 0,
    };
  }
  const panesOf = (tab) => (tab.splitview ? tab.splitview.tabs : [tab]);

  function openTab(url = velm.START, { background = false, schemeless = false } = {}) {
    const tab = gBrowser.addTrustedTab(schemeless ? url.replace(/^https:/, "http:") : url, { relatedToCurrent: false, ...(schemeless && { schemelessInput: Ci.nsILoadInfo.SchemelessInputTypeSchemeless }) }); // see load()
    more(tab).fresh = url == velm.START;
    more(tab).going = url; // shown until the first answer of the site
    if (!background) gBrowser.selectedTab = tab;
    if (more(tab).fresh) {
      markStart(); // before the next frame
      // The interface itself is told a step later: movements begun in the same step as the tab are not shown by the engine.
      clearTimeout(pushing);
      pushing = setTimeout(pushNow);
    }
    return tab;
  }
  function load(browser, url, schemeless = false) {
    if (/^about:(newtab|home)$/i.test(url)) url = velm.START; // the page of Firefox is not in the program
    const options = { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() }, tab = gBrowser.getTabForBrowser(browser);
    if (tab) { more(tab).fresh = false; more(tab).going = url; }
    // The engine tries https first and comes back to http by itself only if it knows that nobody typed "https".
    if (schemeless) { url = url.replace(/^https:/, "http:"); options.schemelessInput = Ci.nsILoadInfo.SchemelessInputTypeSchemeless; }
    browser.loadURI(Services.io.newURI(url), options);
  }
  function go(text, tab = gBrowser.selectedTab) {
    text = String(text).trim().slice(0, 4000);
    if (/^(about|view-source|moz-extension|file):\S+$/i.test(text)) return load(tab.linkedBrowser, text);
    const target = VelmAddress.parseAddress(text, get("engine"));
    if (target) load(tab.linkedBrowser, target.url, target.upgraded);
  }
  const focusPage = () => gBrowser.selectedBrowser.focus();

  // ---- two screens. The new one grows like a bubble and pushes the page aside: ui.js moves the edge and says in every frame ("seam") what is seen of each page.
  // While it moves, the page keeps its old layout and is only cut; it is laid out anew once, at the end.
  const seams = new WeakMap(); // pair → the share of the left screen
  const panelOf = (tab) => (tab?.linkedPanel ? document.getElementById(tab.linkedPanel) : null);
  const seamNow = () => seams.get(gBrowser.selectedTab.splitview) ?? 0.5;
  const putSeam = () => document.documentElement.style.setProperty("--velm-seam", seamNow());
  // The empty screen on which a tab for the pair is being chosen. It is not in the list of tabs until something opens on it.
  const isChoosing = (tab) => !!more(tab).choosing && !!tab.splitview && isStart(tab);
  const choosing = () => panesOf(gBrowser.selectedTab).find(isChoosing);
  const canJoin = (tab) => !!tab && !tab.splitview && !tab.pinned && !tab.closing && !isLeaving(tab);
  // A tab on its way into a window of its own. The new window takes it only when it is drawn itself, on a slow computer seconds later. Until then nothing else
  // may be done with the tab: asked twice, the engine makes two windows, and the second one stays empty.
  const isLeaving = (tab) => Date.now() - (more(tab).leaves || 0) < 15000;
  function pullOut(tab, x, y) {
    flush();
    const { splitview } = tab, stays = splitview?.tabs.find((t) => t != tab);
    if (stays && isChoosing(stays)) { if (all().length > 2) gBrowser.removeTab(stays, { animate: false }); else return; } // it is alone here: there is nothing to pull it out of
    else if (stays) {
      // Of a pair the engine would take both. Only the one in the hand goes, the other gets the whole page.
      const seen = splitview.hasActiveTab;
      calm();
      if (seen) gBrowser.selectedTab = stays;
      splitview.unsplitTabs();
      if (seen) showLaid(stays);
    }
    if (all().filter((t) => !isLeaving(t)).length < 2) return; // the last one stays, also when the others are still on their way
    more(tab).leaves = Date.now();
    pushNow();
    // A step later: the engine puts the pair away only after this one.
    setTimeout(() => { if (tab.isConnected && !tab.closing && !tab.splitview && all().length > 1) gBrowser.replaceTabWithWindow(tab, { screenX: Math.round(x - 120), screenY: Math.round(y - 24) }); else more(tab).leaves = 0; });
  }
  let seaming = 0, seamRun = 0, parting = null;
  const SEAMS = ["velm-seam", "velm-wide", "velm-soft", "velm-wait", "velm-quick"];
  // Until a page is drawn with its new width it stays under the blur (velm-soft) or is not shown yet (velm-wait): nobody sees its lines jump.
  function laid(tab) {
    const browser = tab.linkedBrowser, late = new Promise((done) => setTimeout(done, 600));
    if (isStart(tab)) return Promise.resolve();
    try { return Promise.race([late, browser.browsingContext.currentWindowGlobal.getActor("Velm").sendQuery("laid", browser.clientWidth / (browser.fullZoom || 1)).catch(() => {})]); } catch { return new Promise((done) => setTimeout(done, 120)); } // not a web page
  }
  const showLaid = (tab) => { const run = seamRun; laid(tab).then(() => { if (run == seamRun) for (const name of ["velm-wait", "velm-soft", "velm-quick"]) panelOf(tab)?.removeAttribute(name); }); };
  const flush = () => { const it = parting; if (it) { parting = null; clearTimeout(it.timer); it.run(); } };
  function calm() {
    clearTimeout(seaming);
    seamRun++;
    for (const panel of gBrowser.tabpanels.children) if (panel.hasAttribute("velm-seam")) { for (const name of SEAMS) panel.removeAttribute(name); panel.style.clipPath = panel.style.transform = ""; }
  }
  function begin(how) {
    calm();
    velm.emit("main", "pairing", how);
    seaming = setTimeout(calm, 2500); // whatever happens, no page stays cut
  }
  const cut = (tab, clip) => { const panel = panelOf(tab); if (panel) { panel.setAttribute("velm-seam", ""); panel.style.clipPath = clip; } return panel; };
  function pair(tab, other, first) {
    flush();
    if (tab == other || tab.splitview || tab.pinned || !canJoin(other)) return;
    begin({ open: idOf(other) });
    cut(tab, "inset(0 round 14px)")?.setAttribute("velm-wide", "");
    gBrowser.addTabSplitView(first ? [other, tab] : [tab, other], { insertBefore: tab });
    gBrowser.selectedTab = other;
    if (!isStart(other)) { cut(other, "inset(50%)")?.setAttribute("velm-wait", ""); showLaid(other); }
    putSeam();
    markStart();
    pushNow();
  }
  // One screen goes and the other takes its place. What goes stays an open tab, unless it is to be closed.
  function part(leaving, close = false) {
    flush();
    const { splitview } = leaving, stays = splitview?.tabs.find((t) => t != leaving);
    if (!stays) return;
    const share = seamNow(), left = splitview.tabs[0] == leaving;
    const run = () => {
      if (!leaving.isConnected || leaving.splitview != splitview) return calm();
      begin({ close: idOf(leaving) });
      const panel = cut(stays, `inset(0 ${(left ? share : 1 - share) * 100}% 0 0 round 14px)`);
      if (panel && left) panel.style.transform = `translateX(${share * 100}%)`;
      if (panel && !isStart(stays)) for (const name of ["velm-soft", "velm-quick"]) panel.setAttribute(name, "");
      gBrowser.selectedTab = stays;
      if (close) gBrowser.removeTab(leaving, { animate: false }); else splitview.unsplitTabs();
      showLaid(stays);
      setTimeout(() => { markStart(); pushNow(); });
    };
    if (!get("motion") || quiet.matches || !splitview.hasActiveTab) return run();
    // Both pages melt first, then the one that stays gets its new width.
    calm();
    for (const [tab, name] of [[stays, "velm-soft"], [leaving, "velm-wait"]]) for (const n of ["velm-seam", "velm-quick", name]) panelOf(tab)?.setAttribute(n, "");
    parting = { run, timer: setTimeout(flush, 90) };
  }
  function join(tab) {
    flush();
    const empty = choosing();
    if (!empty || !canJoin(tab)) return;
    more(empty).choosing = false;
    begin({ join: idOf(tab) });
    empty.splitview.replaceTab(empty, tab);
    if (!isStart(tab)) { cut(tab, "inset(50%)")?.setAttribute("velm-wait", ""); showLaid(tab); }
    putSeam();
    markStart();
    pushNow();
    focusPage();
  }
  function split() {
    flush();
    const tab = gBrowser.selectedTab, empty = choosing();
    if (empty) return part(empty, true);
    const mate = tab.splitview?.tabs.find((t) => t != tab);
    if (mate) return part(mate);
    tab.splitview?.unsplitTabs(); // its other half is gone already: a pair of one, from which nothing could be made
    const other = openTab(velm.START, { background: true });
    more(other).choosing = true;
    pair(tab, other);
  }

  function shut(tab) {
    if (tab.splitview?.hasActiveTab && !tab.splitview.tabs.some(isChoosing)) part(tab, true); else gBrowser.removeTab(tab, { animate: false });
  }

  // ---- groups of tabs. The engine has them and keeps them with the session, all that is seen of them is ours.
  const TONES = ["purple", "green", "orange", "pink", "blue", "red", "yellow", "cyan"];
  const groupOf = (id) => gBrowser.tabGroups.find((g) => g.id == id && g.tabs.length);
  const groupsNow = () => gBrowser.tabGroups.map((g) => ({ id: g.id, name: g.label || "", color: g.color, folded: !!g.collapsed, count: g.tabs.filter((t) => !t.closing && !isChoosing(t)).length })).filter((g) => g.count);
  const whole = (tab) => tab.splitview || tab; // a pair goes everywhere together
  const canGroup = (tab) => !!tab && !tab.pinned && !tab.closing && !isLeaving(tab) && !panesOf(tab).some(isChoosing);
  let naming = false, hintTurn = 0;
  // ---- how the page of a tab looks: a small picture, taken when it is asked for and kept for a while. Without a video card there is none.
  const canLook = (tab) => (velm.looks ?? !document.documentElement.hasAttribute("velm-weak")) && /* the checks are drawn without a video card and ask for pictures by hand */ !!tab.linkedPanel && !tab.hasAttribute("pending") && !isStart(tab) && !tab.hasAttribute("busy");
  async function lookOf(tab) {
    const kept = more(tab).look, url = urlOf(tab);
    if (kept && kept.url == url && Date.now() - kept.at < 15000) return kept.src;
    try {
      const canvas = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas"), dense = Math.min(2, window.devicePixelRatio);
      canvas.width = Math.round(264 * dense); canvas.height = Math.round(150 * dense);
      if (!(await lazy.PageThumbs.captureTabPreviewThumbnail(tab.linkedBrowser, canvas))) return "";
      const src = canvas.toDataURL("image/jpeg", 0.82);
      more(tab).look = { url, src, at: Date.now() };
      return src;
    } catch (e) { if (tab.isConnected && !tab.closing) console.warn("velm: picture of a tab", e?.message); return ""; }
  }

  // ---- Ctrl+Tab: the tabs in the order they were last seen. A short press goes back to the last one, a held Ctrl shows the cards.
  let flip = null;
  function flipBy(by) {
    if (!flip) {
      const front = gBrowser.selectedTab, list = all().filter((t) => !isChoosing(t) && !isLeaving(t) && !t.closing).sort((a, b) => (b == front) - (a == front) || b.lastAccessed - a.lastAccessed).slice(0, 10);
      if (list.length < 2) return;
      if (popup) closePopup();
      flip = { list, at: 0, clock: setTimeout(showFlip, 160) };
    }
    flip.at = (flip.at + by + flip.list.length) % flip.list.length;
    if (flip.shown) velm.emit("overlay", "flip", { at: flip.at });
  }
  async function showFlip() {
    const it = flip;
    if (!it) return;
    it.shown = true;
    velm.emit("overlay", "flip", { at: it.at, items: it.list.map((t) => ({ ...describe(t), pic: canLook(t), src: more(t).look?.src || "" })) });
    openPopup("flip");
    for (const tab of it.list) {
      if (flip != it) return;
      if (tab.isConnected && canLook(tab)) velm.emit("overlay", "look", { id: idOf(tab), src: await lookOf(tab) });
    }
  }
  function flipEnd(go) {
    const it = flip;
    if (!it) return;
    flip = null;
    clearTimeout(it.clock);
    if (popup?.kind == "flip") closePopup();
    const tab = it.list[it.at];
    if (go && tab?.isConnected && !tab.closing) { dropPicked(); gBrowser.selectedTab = tab; focusPage(); }
  }
  const onKeyUp = (event) => { if (flip && event.key == "Control") flipEnd(true); };
  // The name is written right on the group. Where there is no room for it, the list of tabs opens as a card.
  function askName(id) {
    if (!popup && (get("layout") == "none" || (get("layout") == "side" && get("narrow")))) openPopup("tabs");
    const name = popup?.kind == "tabs" ? "overlay" : "main";
    pushNow();
    setTimeout(() => { if (!groupOf(id)) return; naming = true; parts[name].el.focus(); velm.emit(name, "naming", id); }, name == "overlay" ? 260 : 30);
  }
  // ---- several tabs at once: chosen with Ctrl and Shift like files in a folder, then the menu or the mouse takes them together
  const pickedNow = () => all().filter((t) => bunch.has(t) && !t.closing && !isLeaving(t));
  const withPicked = (tab) => (bunch.size > 1 && bunch.has(tab) ? pickedNow() : [tab]);
  function dropPicked() { pickedFrom = null; if (bunch.size) { bunch.clear(); push(); } }
  function chooseTab({ id, range }) {
    const tab = tabOf(id), front = gBrowser.selectedTab;
    if (!tab || isChoosing(tab)) return;
    if (!bunch.size && !isChoosing(front)) bunch.add(front);
    if (range) {
      const list = all().filter((t) => !isChoosing(t)), a = list.indexOf(pickedFrom?.isConnected ? pickedFrom : front), b = list.indexOf(tab);
      bunch.clear();
      for (const t of list.slice(Math.max(0, Math.min(a, b)), Math.max(a, b) + 1)) bunch.add(t);
    } else { if (bunch.has(tab) && tab != front) bunch.delete(tab); else bunch.add(tab); pickedFrom = tab; }
    if (bunch.size < 2) bunch.clear();
    pushNow();
  }
  function closeMany(tabs) {
    if (all().every((t) => tabs.includes(t) || isChoosing(t))) openTab(); // the window stays
    gBrowser.removeTabs(tabs, { animate: false });
  }
  function groupMany(tabs, group = null) {
    const list = [...new Set(tabs.filter(canGroup).map(whole))];
    if (!list.length) return null;
    if (group) for (const it of list) { if (it.group != group) gBrowser.moveTabToExistingGroup(it.tabs?.[0] || it, group); }
    else group = gBrowser.addTabGroup(list, { color: freeTone(), label: "", insertBefore: list[0].group ? list[0].group.nextElementSibling : list[0] });
    pushNow();
    return group;
  }
  // The others go where the carried one was put, in the order they had.
  function gather(tab, tabs) {
    const list = [...new Set(tabs.filter((t) => t.pinned == tab.pinned).map(whole))], at = list.indexOf(whole(tab));
    for (let i = at - 1; i >= 0; i--) gBrowser.moveTabBefore(list[i], list[i + 1]);
    for (let i = at + 1; i < list.length; i++) gBrowser.moveTabAfter(list[i], list[i - 1]);
  }

  // Where the head of a group is seen, for the small card with its name and colour.
  function headAt(id) {
    const part = popup?.kind == "tabs" ? parts.overlay : parts.main, el = [...(part.win?.document.querySelectorAll(".group") || [])].find((e) => e.dataset.group == id && e.offsetWidth);
    if (!el) return null;
    const r = el.getBoundingClientRect(), a = part.el.getBoundingClientRect(), o = parts.overlay.el.getBoundingClientRect();
    return { x: a.x + r.x - o.x, y: a.y + r.bottom - o.y, up: a.y + r.y - o.y };
  }
  function openTint(id) {
    if (!groupOf(id)) return;
    const at = headAt(id);
    popup = null;
    openPopup("tint", id, "", at);
  }
  async function closeGroup(group) {
    const { id, tabs } = group, list = all(), front = gBrowser.selectedTab, prev = list[list.indexOf(tabs[0]) - 1], next = list[list.indexOf(tabs.at(-1)) + 1];
    const items = tabs.filter((t) => /^https?:/.test(urlOf(t))).map((t) => ({ url: urlOf(t), title: t.label })), { label: title, color: tone } = group;
    const spare = list.every((t) => tabs.includes(t) || isChoosing(t)) && openTab(); // the window stays
    await gBrowser.removeTabGroup(group, { animate: false });
    if (groupOf(id)) return; // a page asked not to be closed
    tellUndo("Группа закрыта", () => {
      let back = null;
      try { back = lazy.SessionStore.undoCloseTabGroup(window, id, window); } catch (e) { console.warn("velm: group", e.message); }
      back ||= items.length ? bringTabs(items, { tone, title })[0].group : null;
      if (!back) return;
      if (prev?.isConnected && !prev.closing) gBrowser.moveTabAfter(back, prev.group || whole(prev)); else if (next?.isConnected && !next.closing) gBrowser.moveTabBefore(back, next.group || whole(next));
      gBrowser.selectedTab = front.isConnected && !front.closing ? front : back.tabs[0];
      if (spare?.isConnected && isStart(spare)) gBrowser.removeTab(spare, { animate: false });
    });
  }

  // ---- the tabs of one site into one group, all sites at once. Pairs, pinned tabs and those already in a group stay where they are.
  const MANY = 5;
  function piles() {
    const sites = new Map();
    for (const t of all()) if (!t.group && !t.splitview && canGroup(t) && /^https?:/.test(urlOf(t))) { const host = showHost(urlOf(t)); if (sites.has(host)) sites.get(host).push(t); else sites.set(host, [t]); }
    const loose = [...sites.values()].reduce((n, l) => n + l.length, 0);
    return loose < MANY ? [] : [...sites].filter(([, l]) => l.length > 1);
  }
  // names: how the sites are called, the interface knows the well-known ones
  function sortTabs(names = {}) {
    const list = piles(), was = [...new Set(all().map(whole))], moved = new Set(list.flatMap(([, l]) => l));
    if (!list.length) return;
    dropPicked();
    for (const [host, tabs] of list) {
      const name = String(names[host] || host).slice(0, 60), same = gBrowser.tabGroups.find((g) => g.label == name);
      if (same) for (const t of tabs) gBrowser.moveTabToExistingGroup(t, same); else gBrowser.addTabGroup(tabs, { color: freeTone(), label: name, insertBefore: tabs[0] });
    }
    pushNow();
    tellUndo("Разложено по группам: {n}", () => {
      // From the left to the right: each one goes behind the one that was before it.
      was.forEach((it, i) => {
        if (!moved.has(it) || !it.isConnected || it.closing) return;
        const prev = was.slice(0, i).findLast((t) => t.isConnected && !t.closing), first = all().find((t) => t != it);
        if (prev) gBrowser.moveTabAfter(it, prev.group || prev); else if (first) gBrowser.moveTabBefore(it, first.group || whole(first));
      });
    }, { n: list.length });
  }

  // ---- the same site under another name. A login of Velm is a container of the engine; those of the engine itself are never shown.
  const LOGINS = "velm.logins";
  const loginIds = () => Services.prefs.getStringPref(LOGINS, "").split(",").map(Number).filter((n) => n > 0);
  function loginOf(tab) { const id = Number(tab.getAttribute("usercontextid")) || 0, at = id ? loginIds().indexOf(id) : -1; return at < 0 ? 0 : at + 2; }
  function openAs(tab, id) {
    const to = gBrowser.addTrustedTab(urlOf(tab), { userContextId: id, relatedToCurrent: false, tabIndex: tab.index + 1 });
    gBrowser.selectedTab = to;
  }
  function newLogin(tab) {
    const ids = loginIds(), it = lazy.ContextualIdentityService.create("Velm " + (ids.length + 2), "fingerprint", "blue");
    Services.prefs.setStringPref(LOGINS, [...ids, it.userContextId].join(","));
    openAs(tab, it.userContextId);
  }
  function forgetLogin(tab) {
    const id = Number(tab.getAttribute("usercontextid")), n = loginOf(tab), ids = loginIds();
    if (!n || !Services.prompt.confirm(window, "Velm", say("Забыть вход {n}? Его вкладки закроются, а сайты в нём забудут вас.", { n }))) return;
    for (const w of Services.wm.getEnumerator("navigator:browser")) {
      const own = [...(w.gBrowser?.tabs || [])].filter((t) => Number(t.getAttribute("usercontextid")) == id);
      if (!own.length) continue;
      if (own.length == w.gBrowser.tabs.length) w.gBrowser.addTrustedTab(velm.START);
      w.gBrowser.removeTabs(own, { animate: false });
    }
    Services.prefs.setStringPref(LOGINS, ids.filter((i) => i != id).join(","));
    lazy.ContextualIdentityService.remove(id);
  }
  function loginLines(tab) {
    const own = Number(tab.getAttribute("usercontextid")) || 0, ids = loginIds();
    return [
      ...(own ? [[say("Обычный вход"), () => openAs(tab, 0), true]] : []),
      ...ids.map((id, i) => [say("Вход {n}", { n: i + 2 }), () => openAs(tab, id), id != own]),
      [say("Новый вход"), () => newLogin(tab), ids.length < 8],
      ...(loginOf(tab) ? [null, [say("Забыть этот вход"), () => forgetLogin(tab), true]] : []),
    ];
  }

  // ---- tabs nobody has opened for two weeks: not more than once a week it is offered to put them on the shelf
  const OLD = 14 * 864e5, WEEK = 7 * 86400, TIDY = "velm.tidy.at", LEAST_OLD = 5;
  const oldTabs = () => all().filter((t) => canPut(t) && !t.selected && !t.group && !t.splitview && !t.soundPlaying && Date.now() - t.lastAccessed > OLD);
  let tidying = null, tidyClock = 0;
  function tidyOffer() {
    if (secret || velm.single || tidying || popup || document.hidden || Services.focus.activeWindow != window) return;
    const now = Math.round(Date.now() / 1000), at = Services.prefs.getIntPref(TIDY, 0);
    if (now - at < WEEK && at <= now) return;
    const list = oldTabs();
    if (list.length < LEAST_OLD || VelmLater.room < list.length) return;
    Services.prefs.setIntPref(TIDY, now);
    tidying = { id: Date.now(), list };
    const leave = () => { if (parts.island.win?.document.querySelector("[data-kind=tidy]:hover")) { tidyClock = setTimeout(leave, 1000); return; } tidying = null; push(); };
    tidyClock = setTimeout(leave, 20000);
    push();
  }
  function tidyAct(yes) {
    const it = tidying;
    clearTimeout(tidyClock);
    tidying = null;
    push();
    if (yes && it) putMany(it.list.filter((t) => t.isConnected && !t.closing && !t.selected && canPut(t))).catch(console.error); // some may have been opened meanwhile
  }
  // What went to the shelf is told by the drop, and it can be taken back from there.
  function tellPut(it) {
    putAway = it;
    clearTimeout(putClock);
    putClock = setTimeout(function gone() { if (parts.island.win.document.querySelector("[data-kind=later]:hover")) { putClock = setTimeout(gone, 1000); return; } putAway = null; push(); }, it.many || it.group ? 8000 : 5000);
    push();
  }
  // Something was done that can be taken back: what, and how.
  let undoing = null, undoClock = 0;
  function tellUndo(text, back, more = {}) {
    clearTimeout(undoClock);
    undoing = { id: Date.now(), text, back, more };
    undoClock = setTimeout(function gone() { if (parts.island.win.document.querySelector("[data-kind=undo]:hover")) { undoClock = setTimeout(gone, 1000); return; } undoing = null; push(); }, 8000);
    push();
  }
  // ---- when to remind
  const clockOf = (time, day) => new Date(time).toLocaleString(VelmLang.current, { hour: "numeric", minute: "2-digit", ...(day && { weekday: "short" }) });
  function whens() {
    const now = new Date(), at = (days, hour) => { const d = new Date(now); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d.getTime(); }, day = now.getDay();
    return [
      ...(now.getHours() < 18 ? [[say("Сегодня вечером"), at(0, 19), clockOf(at(0, 19))]] : []),
      [say("Завтра утром"), at(1, 9), clockOf(at(1, 9), true)],
      ...(day == 5 ? [] : [[say("В выходные"), at((6 - day) || 7, 10), clockOf(at((6 - day) || 7, 10), true)]]), // on Friday it is the same morning
    ];
  }
  const whenLines = (run) => whens().map(([text, time, more]) => [text, () => run(time), true, more]);
  // The time has come: one window says so, and waits while the person is somewhere else.
  let rung = null, rungClock = 0;
  const frontVelm = () => window.BrowserWindowTracker.orderedWindows.find((w) => w.velm && !w.velm.single && !w.PrivateBrowsingUtils.isWindowPrivate(w));
  function laterDue() {
    if (secret || velm.single || (frontVelm() || window) != window) return;
    const list = VelmLater.takeRipe();
    if (!list.length) return;
    clearTimeout(rungClock);
    rung = { id: Date.now(), items: [...(rung?.items || []), ...list] };
    rungClock = setTimeout(function gone() { if (Services.focus.activeWindow != window || parts.island.win?.document.querySelector("[data-kind=due]:hover")) { rungClock = setTimeout(gone, 5000); return; } rung = null; push(); }, 30000);
    push();
  }
  function unring(url) { if (!rung) return; rung.items = rung.items.filter((i) => i.url != url); if (!rung.items.length) { clearTimeout(rungClock); rung = null; } }
  async function putMany(tabs) {
    const items = tabs.filter(canPut).map((t) => ({ url: urlOf(t), title: t.label }));
    if (!items.length) return;
    await VelmLater.add(...items);
    closeMany(tabs.filter((t) => t.isConnected && !t.closing));
    tellPut({ id: Date.now(), many: items, title: String(items.length) });
  }
  async function putGroup(group) {
    if (secret || velm.single) return;
    const { tabs } = group, items = tabs.filter((t) => /^https?:/.test(urlOf(t)));
    if (!items.length) return;
    const it = { url: "group:" + Date.now().toString(36), title: group.label || "", tone: group.color, tabs: items.map((t) => ({ url: urlOf(t), title: t.label })) };
    await VelmLater.add(it);
    if (!group.isConnected) return;
    closeMany(tabs.filter((t) => t.isConnected && !t.closing && (items.includes(t) || isStart(t)))); // what cannot lie on the shelf, a file or a page of Velm, stays open
    tellPut({ id: Date.now(), url: it.url, group: true, title: it.title });
  }
  // Only the first page is loaded, the rest when they are opened.
  function bringTabs(items, { tone, title } = {}) {
    const tabs = items.map(({ url, title: name }) => gBrowser.addTrustedTab(url, { relatedToCurrent: false, inBackground: true, createLazyBrowser: true, lazyTabTitle: name || showHost(url) }));
    if (tone) gBrowser.addTabGroup(tabs, { color: TONES.includes(tone) ? tone : freeTone(), label: title || "", insertBefore: tabs[0] });
    return tabs;
  }

  const freeTone = () => { const used = new Set(gBrowser.tabGroups.map((g) => g.color)); return TONES.find((c) => !used.has(c)) || TONES[gBrowser.tabGroups.length % TONES.length]; };
  function groupTabs(tab, mate) {
    if (!canGroup(tab) || (mate && !canGroup(mate)) || (mate && whole(tab) == whole(mate))) return;
    if (mate?.group) { gBrowser.moveTabAfter(whole(tab), whole(mate)); return pushNow(); }
    const color = freeTone(), first = whole(mate || tab);
    const group = gBrowser.addTabGroup(mate ? [first, whole(tab)] : [first], { color, label: "", insertBefore: mate || !tab.group ? first : tab.group.nextElementSibling });
    if (group) askName(group.id);
  }
  const links = (group) => group.tabs.map(urlOf).filter((url) => /^https?:/.test(url));
  function openGroupMenu(group, x, y) {
    openMenu([
      [say("Имя и цвет"), () => openTint(group.id), true],
      [say(group.collapsed ? "Развернуть группу" : "Свернуть группу"), () => commands.foldGroup(group.id), true],
      [say("Усыпить группу"), () => sleepMany(group.tabs).catch(console.error), group.tabs.some((t) => t.linkedPanel && !busy(t))],
      [say("Скопировать ссылки группы"), () => { velm.copy(links(group).join("\n")); tellSaid("Ссылки скопированы", String(links(group).length)); }, !!links(group).length],
      null,
      [say("Разгруппировать"), () => { for (const it of new Set(group.tabs.map(whole)))  gBrowser.moveTabBefore(it, group); pushNow(); }, true],
      ...(secret || velm.single ? [] : [[say("Убрать группу на полку"), () => putGroup(group).catch(console.error), group.tabs.some((t) => /^https?:/.test(urlOf(t)))]]),
      [say("Закрыть группу"), () => commands.closeGroup(group.id), true],
    ], x, y, () => group.isConnected);
  }

  // ---- the shelf "Later"
  const { VelmLater } = lazy;
  const canPut = (tab) => !secret && !velm.single && !tab.pinned && !isLeaving(tab) && /^https?:/.test(urlOf(tab));
  let putAway = null, putClock = 0;
  // A bookmark was just made or taken away: a drop says so and offers to take it back.
  // A word in the island for a moment: that something was copied and the like.
  velm.copy = (text) => Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(text);
  let said = null, saidClock = 0;
  function tellSaid(text, more = "") { clearTimeout(saidClock); said = { id: Date.now(), text, more }; saidClock = setTimeout(() => { said = null; push(); }, 2600); push(); }
  let marked = null, markClock = 0;
  function tellMark(it) {
    clearTimeout(markClock);
    marked = it;
    if (it) markClock = setTimeout(function gone() { if (parts.island.win.document.querySelector("[data-kind=mark]:hover")) { markClock = setTimeout(gone, 1000); return; } marked = null; push(); }, 6000);
    push();
  }
  async function sendShelf() {
    const items = VelmLater.list.slice(0, 6).map(colored);
    await faces(items);
    velm.emit("main", "shelf", { items, total: VelmLater.list.length });
  }

  // The menu of a tab or of an extension, drawn by the engine like the menu of a page. Lines: [text, what to do, whether it can be done, a quiet word at the right], null is a rule.
  let ownMenu = null;
  // ---- a site as a window of its own: no tabs and no buttons, its own icon on the taskbar. The tab itself moves, so nothing on the page is lost.
  function openApart(tab) {
    if (isLeaving(tab) || tab.closing || tab.splitview) return;
    const host = hostOf(urlOf(tab)), face = gBrowser.getIcon(tab), wide = Math.min(1180, Math.round(window.outerWidth * .85)), high = Math.min(860, Math.round(window.outerHeight * .9));
    if (all().filter((t) => t != tab && !isLeaving(t)).length == 0) openTab();
    const win = window.openDialog(AppConstants.BROWSER_CHROME_URL, "_blank", "chrome,dialog=no,titlebar,close,toolbar=no,location=yes,personalbar=no,status,menubar=no,resizable,minimizable,scrollbars," + (secret ? "private" : "non-private") + `,width=${wide},height=${high}`, tab);
    win.addEventListener("load", () => ownFace(win, host, face).catch((e) => console.warn("velm: icon of a site window", e)), { once: true });
    return win;
  }
  async function ownFace(win, host, face) {
    Cc["@mozilla.org/windows-taskbar;1"].getService(Ci.nsIWinTaskbar).setGroupIdForWindow(win, "Velm.site." + host);
    if (!/^data:|^chrome:/.test(face || "")) return;
    const img = new Image(), canvas = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
    img.src = face;
    await img.decode();
    canvas.width = canvas.height = 64;
    canvas.getContext("2d").drawImage(img, 0, 0, 64, 64);
    const blob = await new Promise((done) => canvas.toBlob(done)), bytes = await blob.arrayBuffer();
    const icon = Cc["@mozilla.org/image/tools;1"].getService(Ci.imgITools).decodeImageFromArrayBuffer(bytes, "image/png");
    if (!win.closed) Cc["@mozilla.org/windows-ui-utils;1"].getService(Ci.nsIWindowsUIUtils).setWindowIcon(win, icon, icon);
  }

  // ---- the battery: below thirty per cent and not on the mains Velm asks for less.
  let battery = null, thrifty = false;
  function weighPower() {
    const it = velm.battery || battery, is = !!it && get("saver") && !it.charging && it.level <= .3; // velm.battery: for the checks
    VelmRest.low = is;
    if (is == thrifty) return;
    thrifty = is;
    if (is) VelmRest.sleep().catch(console.error);
    push();
  }
  velm.weighPower = weighPower;
  async function watchPower() {
    battery = await navigator.getBattery();
    for (const name of ["chargingchange", "levelchange"]) battery.addEventListener(name, weighPower);
    weighPower();
  }
  function openMenu(lines, x, y, valid = () => true, fill = null) {
    if (!ownMenu) {
      ownMenu = document.createXULElement("menupopup");
      ownMenu.id = "velm-tab-menu";
      document.getElementById("mainPopupSet").append(ownMenu);
    }
    const draw = (rows) => rows.map((line) => {
      if (!line) return document.createXULElement("menuseparator");
      const [text, run, able, more] = line, item = document.createXULElement(Array.isArray(run) ? "menu" : "menuitem");
      item.setAttribute("label", text);
      item.toggleAttribute("disabled", !able);
      if (more) item.setAttribute("acceltext", more);
      if (Array.isArray(run)) { const inside = document.createXULElement("menupopup"); inside.append(...draw(run)); item.append(inside); return item; }
      item.addEventListener("command", () => { if (valid()) run(); });
      return item;
    });
    ownMenu.replaceChildren(...draw(lines));
    fill?.(ownMenu);
    ownMenu.openPopupAtScreen(x, y, true);
  }
  function openPickedMenu(tabs, x, y) {
    const able = tabs.some(canGroup), first = tabs.find((t) => t.group)?.group, same = first && tabs.every((t) => t.group == first);
    openMenu([
      [say("Новая группа"), () => { const g = groupMany(pickedNow()); dropPicked(); if (g) askName(g.id); }, able],
      ...groupsNow().filter((g) => !same || g.id != first.id).slice(0, 6).map((g) => [say("В группу «{name}»", { name: g.name || say("Группа") }), () => { const to = groupOf(g.id); if (to) groupMany(pickedNow(), to); dropPicked(); }, able]),
      null,
      ...(secret || velm.single ? [] : [[say("Отложить на потом"), () => { const list = pickedNow().filter(canPut); dropPicked(); putMany(list).catch(console.error); }, tabs.some(canPut)]]),
      [say("Закрыть вкладки: {n}", { n: tabs.length }), () => { const list = pickedNow(); dropPicked(); closeMany(list); }, true],
      null,
      [say("Снять выбор"), dropPicked, true],
    ], x, y);
  }
  function openTabMenu(tab, x, y) {
    if (withPicked(tab).length > 1) return openPickedMenu(withPicked(tab), x, y);
    dropPicked();
    const start = isStart(tab), others = all().filter((t) => t != tab && !t.pinned && !panesOf(tab).includes(t) && !isLeaving(t));
    const lines = [
      [say(tab.pinned ? "Открепить" : "Закрепить"), () => (tab.pinned ? gBrowser.unpinTab(tab) : gBrowser.pinTab(tab)), !tab.splitview && (tab.pinned || !start)],
      ...(canPut(tab) ? [[say("Отложить на потом"), () => commands.later(idOf(tab)), true]] : []),
      [say("Дублировать"), () => { gBrowser.selectedTab = gBrowser.duplicateTab(tab, true, { tabIndex: tab.index + 1 }); }, !start],
      ...(!velm.single && /^https?:/.test(urlOf(tab)) ? [[say("Открыть отдельным окном"), () => openApart(tab), !tab.splitview && !isLeaving(tab)]] : []),
      ...(!secret && !velm.single && /^https?:/.test(urlOf(tab)) ? [[say("Открыть с другим входом"), loginLines(tab), true]] : []),
      [say(tab.muted ? "Включить звук" : "Выключить звук"), () => { tab.toggleMuteAudio(); push(); }, !start],
      null,
      [say("Новая группа"), () => groupTabs(tab), canGroup(tab)],
      ...groupsNow().filter((g) => g.id != tab.group?.id).slice(0, 6).map((g) => [say("В группу «{name}»", { name: g.name || say("Группа") }), () => commands.joinGroup({ id: idOf(tab), group: g.id }), canGroup(tab)]),
      ...(tab.group ? [[say("Убрать из группы"), () => { gBrowser.moveTabAfter(whole(tab), tab.group); pushNow(); }, true]] : []),
      null,
      [say("Закрыть вкладку"), () => shut(tab), true],
      [say("Закрыть остальные"), () => { if (!tab.selected) gBrowser.selectedTab = tab; gBrowser.removeTabs(others, { animate: false }); }, !!others.length],
      null,
      ...(piles().length ? [[say("Разложить по сайтам"), () => velm.emit("main", "sort"), true]] : []),
      [say("Вернуть закрытую вкладку"), () => commands.reopen(), true],
      [say("Настройки вкладок"), () => openPopup("library", "settings/tabs"), true],
    ];
    openMenu(lines, x, y, () => tab.isConnected && !tab.closing);
  }

  // ---- extensions: the list is a card of Velm, the window of an extension itself opens under the button, without the list of Firefox around it
  const { OriginControls } = ChromeUtils.importESModule("resource://gre/modules/ExtensionPermissions.sys.mjs"), { ExtensionParent } = ChromeUtils.importESModule("resource://gre/modules/ExtensionParent.sys.mjs");
  const addons = () => window.gUnifiedExtensions?.getActivePolicies?.() ?? [];
  const addonOf = (id) => addons().find((p) => p.id == id);
  // Up to three of them stand in the header, beside the button of the applications.
  const pinIds = () => Services.prefs.getStringPref("velm.pins", "").split(",").filter(Boolean);
  const pinsNow = () => { const ids = velm.single ? [] : pinIds(); return ids.length ? addonsNow(ids).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) : ids; };
  function pinAddon(id) {
    const ids = pinIds().filter((i) => i == id || addonOf(i)), had = ids.includes(id);
    if (!had && (ids.length > 2 || !addonOf(id))) return;
    Services.prefs.setStringPref("velm.pins", (had ? ids.filter((i) => i != id) : [...ids, id]).join(","));
    push();
  }
  function addonsNow(only = null) {
    const tab = gBrowser.selectedTab, pinned = pinIds();
    return addons().filter((p) => !only || only.includes(p.id)).map((policy) => {
      const { extension } = policy, button = window.gUnifiedExtensions.browserActionFor(policy)?.action?.getContextData(tab), it = { id: policy.id, name: extension.name, icon: "", state: "none", badge: "", tone: "", able: button ? !!button.enabled : true };
      try { it.icon = ExtensionParent.IconDetails.getPreferredIcon(button?.icon && Object.keys(button.icon).length ? button.icon : extension.manifest.icons || {}, extension, 64).icon; if (it.icon.startsWith("chrome:")) it.icon = ""; /* that of the engine, for those without one */ } catch { /* it has none */ }
      it.pinned = pinned.includes(it.id);
      const s = OriginControls.getState(policy, tab);
      it.state = s.quarantined ? "barred" : s.noAccess ? "none" : s.allDomains || (s.alwaysOn && s.hasAccess) ? "on" : s.temporaryAccess ? "once" : "click";
      it.asks = OriginControls.getAttentionState(policy, window).attention;
      if (button?.badgeText) { it.badge = String(button.badgeText).slice(0, 6); const [r, g, b] = button.badgeBackgroundColor || []; if (Number.isInteger(r + g + b)) it.tone = `rgb(${r},${g},${b})`; }
      return it;
    }).sort((a, b) => a.name.localeCompare(b.name, VelmLang.current));
  }
  // Its own window, if it has one, or what it does when pressed.
  function runAddon(id, right = 150) {
    const policy = addonOf(id), tab = gBrowser.selectedTab, it = policy && window.gUnifiedExtensions.browserActionFor(policy);
    if (!policy) return;
    closePopup();
    document.documentElement.style.setProperty("--velm-addon", right + "px");
    if (it?.widget) return void showAddon(it);
    if (!OriginControls.getState(policy, tab).whenClicked) return void window.BrowserAddonUI.manageAddon(id);
    policy.extension.tabManager.addActiveTabPermission(tab);
    policy.extension.tabManager.activateScripts(tab);
  }
  function showAddon(it, quiet = false) {
    const tab = gBrowser.selectedTab;
    if (!it.action.getPopupUrl(tab)) { if (!quiet) it.action.triggerClickOrPopup(tab, { button: 0, modifiers: [] }); return; }
    it.widget.forWindow(window).node; // made only when asked for, and its page with it
    it.lastClickInfo = { button: 0, modifiers: [] };
    it.openPopupWithoutUserInteraction = quiet;
    return window.PanelUI.showSubView(it.widget.viewId, document.getElementById("unified-extensions-button"));
  }
  velm.showAddon = showAddon;
  // Its keys and its own wish to open come this way in the engine, which would bring out the list of Firefox first.
  function ownWindows(it) {
    const kind = Object.getPrototypeOf(it), was = kind.openPopup;
    if (kind.velm) return;
    kind.velm = true;
    kind.openPopup = function (win, quiet = false) { return win.velm?.showAddon && Services.focus.activeWindow == win ? win.velm.showAddon(this, quiet) : was.call(this, win, quiet); };
  }
  function openAddonMenu({ id, x, y }) {
    const policy = addonOf(id), uri = gBrowser.currentURI, s = policy && OriginControls.getState(policy, gBrowser.selectedTab), ui = window.BrowserAddonUI, it = policy && window.gUnifiedExtensions.browserActionFor(policy);
    if (!policy) return;
    const then = (run) => () => { closePopup(); run(); }, { extension } = policy, page = extension.optionsPageProperties?.page;
    const held = pinIds().includes(id);
    openMenu([
      [say(held ? "Открепить" : "Закрепить"), () => pinAddon(id), held || pinsNow().length < 3],
      ...(s.alwaysOn && s.whenClicked ? [[say(s.hasAccess ? "На этом сайте только по нажатию" : "Всегда разрешать на этом сайте"), () => Promise.resolve(OriginControls[s.hasAccess ? "setWhenClicked" : "setAlwaysOn"](policy, uri)).then(() => push()), true], null] : []),
      ...(page ? [[say("Настройки расширения"), then(() => (extension.optionsPageProperties.open_in_tab ? commands.visit({ url: page, fresh: true }) : ui.openAddonsMgr("addons://detail/" + encodeURIComponent(id) + "/preferences"))), true]] : []),
      [say("Подробнее о расширении"), then(() => ui.manageAddon(id)), true],
      null,
      [say("Удалить расширение"), then(() => ui.removeAddon(id)), true],
    ], x, y, () => !!addonOf(id), (menu) => {
      // What the extension itself adds to the menu of its button. The engine puts it at the end.
      if (!it) return;
      const own = menu.childElementCount;
      try { it.updateContextMenu(menu); } catch (e) { console.error("velm: menu of an extension", e); }
      if (menu.childElementCount > own && menu.children[own].localName != "menuseparator") menu.children[own].before(document.createXULElement("menuseparator"));
    });
  }

  // Whom "put the others to sleep" leaves alone. By themselves tabs fall asleep in VelmRest.
  const busy = (tab) => tab.selected || tab.splitview?.hasActiveTab || tab.pinned || tab.soundPlaying || more(tab).sound || tab.hasAttribute("sharing") || tab.hasAttribute("busy") || isStart(tab);
  const sleepOthers = () => sleepMany(all());
  async function sleepMany(tabs) {
    await Promise.all(tabs.filter((tab) => tab.linkedPanel && !busy(tab)).map(async (tab) => {
      await gBrowser.prepareDiscardBrowser(tab); // what was typed there is written down first
      // Not by force: a page where something would be lost stays awake.
      if (tab.isConnected && !tab.closing && tab.linkedPanel && !busy(tab)) gBrowser.discardBrowser(tab, { renderDiscarded: true, skipOnClose: true });
    }));
    push();
  }

  // ---- what Velm remembers: the engine's own history and bookmarks
  const OLD_MARKS = /^https:\/\/(support\.mozilla\.org\/(products\/firefox|kb\/customize-firefox)|www\.mozilla\.org\/(contribute|about)\/$)/; // came with the engine
  let marks = [], shelves = [], starred = new Set(), past = [], pastAt = 0;
  const unfolded = new Set(); // folders of bookmarks opened in the list
  const texts = new WeakMap();
  const textOf = (item) => {
    if (!texts.has(item)) texts.set(item, `${item.title} ${VelmAddress.readableAddress(item.url)} ${item.folder || ""}`.toLowerCase());
    return texts.get(item);
  };
  async function rows(sql) {
    const db = await lazy.PlacesUtils.promiseDBConnection();
    return db.executeCached(sql);
  }
  // A page without a name of its own is called by its address: the site alone tells the same, shorter.
  const worded = (title, url) => { title = (title || "").trim(); return title && url.replace(/^https?:\/\/(www\.)?/, "").startsWith(title.replace(/^https?:\/\/(www\.)?/, "").replace(/…$/, "")) && /[./]/.test(title) ? "" : title; };
  async function readMarks() {
    const { PlacesUtils } = lazy, ROOTS = new Set([PlacesUtils.bookmarks.menuGuid, PlacesUtils.bookmarks.toolbarGuid, PlacesUtils.bookmarks.unfiledGuid, PlacesUtils.bookmarks.mobileGuid]);
    const found = await rows(`SELECT h.url, b.guid, b.position, b.title, p.title AS folder, p.guid AS parent, h.title AS page FROM moz_bookmarks b JOIN moz_places h ON h.id = b.fk JOIN moz_bookmarks p ON p.id = b.parent
      WHERE b.type = 1 AND p.parent <> (SELECT id FROM moz_bookmarks WHERE guid = 'tags________') ORDER BY b.dateAdded DESC, b.id DESC LIMIT 20000`);
    marks = found.map((r) => ({ url: r.getResultByName("url"), title: worded(r.getResultByName("title") || r.getResultByName("page"), r.getResultByName("url")), folder: ROOTS.has(r.getResultByName("parent")) ? "" : r.getResultByName("folder"), id: r.getResultByName("guid"), at: r.getResultByName("position"), parent: r.getResultByName("parent") }));
    const theirs = new Set(marks.filter((m) => OLD_MARKS.test(m.url)).map((m) => m.parent));
    marks = marks.filter((m) => /^(https?|file|about):/.test(m.url) && !OLD_MARKS.test(m.url));
    shelves = (await rows(`SELECT b.guid, b.title, b.position, p.guid AS parent FROM moz_bookmarks b JOIN moz_bookmarks p ON p.id = b.parent WHERE b.type = 2 AND p.guid NOT IN ('root________', 'tags________') ORDER BY b.position`))
      .map((r) => ({ id: r.getResultByName("guid"), title: r.getResultByName("title") || "", parent: r.getResultByName("parent") }))
      .filter((f) => !theirs.has(f.id) || marks.some((m) => m.parent == f.id)); // a folder with nothing but the links of the engine
    starred = new Set(marks.map((m) => m.url));
    push();
    velm.emit("overlay", "changed", "bookmarks");
  }
  // The folders first, each opens in its place; then the bookmarks without a folder, the newest above.
  function markTree() {
    const { bookmarks } = lazy.PlacesUtils, roots = [bookmarks.unfiledGuid, bookmarks.toolbarGuid, bookmarks.menuGuid, bookmarks.mobileGuid], out = [];
    const inside = Map.groupBy(marks, (m) => m.parent), below = Map.groupBy(shelves, (f) => f.parent);
    const count = (id) => (inside.get(id)?.length || 0) + (below.get(id) || []).reduce((sum, f) => sum + count(f.id), 0);
    const walk = (id, deep) => {
      for (const f of below.get(id) || []) {
        const open = unfolded.has(f.id);
        out.push({ shelf: true, id: f.id, title: f.title, count: count(f.id), open, deep });
        if (!open) continue;
        walk(f.id, deep + 1);
        out.push(...(inside.get(f.id) || []).sort((a, b) => a.at - b.at).slice(0, 300).map((m) => ({ ...colored(m), folder: "", deep: deep + 1 })));
      }
    };
    for (const id of roots) walk(id, 0);
    return [...out, ...roots.flatMap((id) => (inside.get(id) || []).sort((a, b) => b.at - a.at)).slice(0, 300).map((m) => ({ ...colored(m), deep: 0 }))];
  }
  let reading = null;
  function readPast() {
    if (!secret && Date.now() - pastAt > 300) { pastAt = Date.now(); reading = reallyReadPast().catch(console.error); }
    return reading || Promise.resolve();
  }
  function pastGone() { past = []; pastAt = 0; velm.emit("overlay", "changed", "history"); }
  async function reallyReadPast() {
    const found = await rows("SELECT url, title, last_visit_date AS time, visit_count AS count FROM moz_places WHERE hidden = 0 AND last_visit_date IS NOT NULL ORDER BY last_visit_date DESC LIMIT 5000");
    past = found.map((r) => ({ url: r.getResultByName("url"), title: worded(r.getResultByName("title"), r.getResultByName("url")), time: Math.round(r.getResultByName("time") / 1000), count: r.getResultByName("count") })).filter((i) => /^https?:/.test(i.url));
  }
  const search = (list, q, limit) => { const out = []; for (const i of list) { if (!q || textOf(i).includes(q)) out.push(i); if (out.length == limit) break; } return out; };
  const colored = ({ tabs, ...i }) => ({ ...i, ...(tabs && { group: true, count: tabs.length }), color: colors.get(hostOf(i.url)) || null, host: showHost(i.url) });

  // The site visited most whose name starts like this. Every letter asks for it, so the sites of a list are gathered once, when the list has come.
  const sitesOf = new WeakMap(); // list → host → { origin, count }
  function gathered(list) {
    let sites = sitesOf.get(list);
    if (!sites) {
      sitesOf.set(list, (sites = new Map()));
      for (const { url, count = 1 } of list) {
        const m = /^(https?:\/\/(?:www\.)?([^/?#@]+))(?:[/?#]|$)/.exec(url); // the engine keeps addresses in one form, there is no need to take each of them apart
        if (!m) continue;
        const known = sites.get(m[2]);
        if (known) known.count += count || 1; else sites.set(m[2], { url: m[1] + "/", count: count || 1 });
      }
    }
    return sites;
  }
  function siteFor(q) {
    let best = null;
    const lists = [gathered(marks), gathered(past)];
    for (const sites of lists) for (const [host, { url }] of sites) {
      if (!host.startsWith(q) || best?.host == host) continue;
      const count = lists.reduce((sum, s) => sum + (s.get(host)?.count || 0), 0);
      if (!best || count > best.count) best = { host, url: (lists[0].get(host)?.url || url), color: colors.get(host), count };
    }
    return best;
  }

  // ---- downloads
  const loads = { list: [], ids: new Map(), next: 1, fresh: false, last: null, loaded: false, done: 0 };
  function entry(d) {
    if (!loads.ids.has(d)) loads.ids.set(d, loads.next++);
    const partial = d.canceled && d.hasPartialData;
    const state = d.succeeded ? "done" : !d.stopped || partial ? "going" : d.canceled ? "cancelled" : "failed";
    return { id: loads.ids.get(d), name: d.target.path ? PathUtils.filename(d.target.path) : say("файл"), state, paused: partial, time: +(d.endTime || d.startTime || Date.now()), got: d.succeeded ? d.target.size || d.currentBytes : d.currentBytes, total: d.hasProgress || d.totalBytes ? d.totalBytes : 0, host: hostOf(d.source.url) };
  }
  const going = () => loads.list.filter((d) => !d.stopped);
  function progress() {
    const list = going().map(entry), total = list.reduce((sum, d) => sum + d.total, 0);
    return !list.length ? null : total ? Math.min(1, list.reduce((sum, d) => sum + d.got, 0) / total) : 0;
  }
  async function watchDownloads() {
    const list = await lazy.DownloadHistory.getList({ type: secret ? lazy.Downloads.ALL : lazy.Downloads.PUBLIC, maxHistoryResults: 100 });
    const was = new WeakMap();
    const changed = () => { push(); if (popup?.kind == "library" && section == "downloads") showSoon(); };
    const view = {
      onDownloadAdded: (d) => { loads.list.unshift(d); was.set(d, d.stopped); if (loads.loaded) { loads.fresh = true; changed(); } },
      onDownloadChanged: (d) => {
        if (d.stopped && was.get(d) === false && (d.succeeded || d.error) && !d.canceled) {
          if (d.succeeded) loads.done++;
          // It says what came, waits for a moment and goes; under the cursor it stays.
          const last = (loads.last = { d }), gone = () => { if (loads.last != last) return; if (parts.island.win?.document.querySelector("[data-kind=download]:hover")) return void setTimeout(gone, 1000); loads.last = null; changed(); };
          setTimeout(gone, d.succeeded ? 8000 : 20000);
        }
        was.set(d, d.stopped);
        changed();
      },
      onDownloadRemoved: (d) => { loads.list = loads.list.filter((x) => x != d); changed(); },
    };
    await list.addView(view);
    // The list comes oldest first or newest first: the newest is wanted on top.
    loads.list.sort((a, b) => (b.startTime || 0) - (a.startTime || 0));
    loads.loaded = true;
    window.addEventListener("unload", () => list.removeView(view), { once: true });
    loads.view = list;
  }
  const loadOf = (id) => loads.list.find((d) => loads.ids.get(d) == id);
  function actOnLoad(id, act) {
    const d = loadOf(id);
    if (!d) return;
    if (act == "pause") { if (d.stopped) d.start().catch(() => {}); else d.cancel(); }
    if (act == "cancel") d.cancel().then(() => d.removePartialData?.());
    if (act == "hide") loads.last = null;
    if (act == "remove") lazy.DownloadsCommon.deleteDownload(d).catch(console.error);
    if (act == "folder") lazy.DownloadsCommon.showDownloadedFile(new lazy.FileUtils.File(d.target.path));
    if (act == "open" && d.succeeded) lazy.DownloadsCommon.openDownload(d, { openWhere: "tab" }).catch(console.error);
    push();
  }
  ChromeUtils.defineESModuleGetters(lazy, { FileUtils: "resource://gre/modules/FileUtils.sys.mjs" });
  function dragFile(event, id) {
    const d = loadOf(id), file = d?.succeeded && new lazy.FileUtils.File(d.target.path);
    if (!file || !file.exists()) return event.preventDefault();
    event.dataTransfer.mozSetDataAt("application/x-moz-file", file, 0);
    event.dataTransfer.effectAllowed = "copyMove";
  }

  // ---- what the island tells about
  let live = [], liveUntil = 0, islandWas = false;
  const timer = {
    id: 0, on: false,
    start(seconds) {
      if (!(seconds >= 1 && seconds <= 86400)) return;
      Object.assign(this, { id: this.id + 1, on: true, ringing: false, paused: false, total: seconds * 1000 });
      this.run(this.total);
    },
    run(left) {
      clearTimeout(this.clock);
      this.left = left;
      this.ends = Date.now() + left;
      if (!this.paused) this.clock = setTimeout(() => {
        this.ringing = true;
        this.clock = setTimeout(() => this.stop(), 60000);
        if (!document.hasFocus()) window.getAttention();
        push();
      }, left);
      push();
    },
    toggle() {
      if (!this.on || this.ringing) return;
      const left = this.paused ? this.left : Math.max(0, this.ends - Date.now());
      this.paused = !this.paused;
      this.run(left);
    },
    stop() { clearTimeout(this.clock); this.on = false; push(); },
    get view() { return { id: this.id, total: this.total, left: this.left, ends: this.ends, paused: this.paused, ringing: this.ringing }; },
  };

  // Silence between songs is not the end of music.
  function listenTo(tab) {
    const it = more(tab);
    clearTimeout(it.hush);
    if (tab.soundPlaying) { if (it.sound != "playing") { it.sound = "playing"; it.soundAt = Date.now(); } }
    else if (it.sound == "playing" && !tab.muted) it.hush = setTimeout(() => { if (it.sound == "playing" && !tab.soundPlaying) { it.sound = null; push(); } }, 4000);
    push();
  }
  const mediaOf = (tab) => tab.linkedBrowser?.browsingContext?.mediaController;
  // Only a site which has told how to change a song gets the two buttons.
  function steps(tab) {
    try { const m = mediaOf(tab), keys = m?.isActive ? [...m.supportedKeys] : []; if (m && !more(tab).keysHeard) { more(tab).keysHeard = true; m.addEventListener("supportedkeyschange", () => push()); } return { next: keys.includes("nexttrack"), prev: keys.includes("previoustrack") }; } catch { return {}; }
  }
  function track(tab) {
    try { const m = mediaOf(tab); return m?.isActive ? m.getMetadata() : {}; } catch { return {}; } // throws while nothing plays
  }
  function mediaAct(tab, act) {
    const media = mediaOf(tab), it = more(tab);
    if (act == "pip") { floatForget(tab); return pip(tab); }
    if (act == "next" || act == "prev") { try { if (act == "next") media.nextTrack(); else media.prevTrack(); } catch (e) { console.error("velm: track", e?.message); } return; }
    if (it.sound == "playing") {
      it.sound = "paused";
      // Sound made without a player can only be muted.
      if (media?.isActive) media.pause("user"); else if (!tab.muted) tab.toggleMuteAudio();
    } else {
      it.sound = "playing";
      if (tab.muted) tab.toggleMuteAudio(); else media?.play();
      setTimeout(() => listenTo(tab), 1500); // did it really start?
    }
    push();
  }
  // The tab with a playing video is left: once for a site it is asked whether the video should go along, and the answer is kept.
  const FLOATS = "velm.floats", floated = new Map(); // of a private window only here
  let floating = null, floatClock = 0;
  const floatsOf = () => { try { return JSON.parse(Services.prefs.getStringPref(FLOATS, "{}")); } catch { return {}; } };
  function floatAnswer(host, yes) {
    if (secret) return void floated.set(host, yes);
    Services.prefs.setStringPref(FLOATS, JSON.stringify(Object.fromEntries([...Object.entries(floatsOf()).filter(([h]) => h != host), [host, yes]].slice(-200))));
  }
  // Pressed by hand after a "no": the next time it is asked again.
  function floatForget(tab) { const host = hostOf(urlOf(tab)), all = floatsOf(); if (floated.get(host) === false) floated.delete(host); if (all[host] === false) { delete all[host]; Services.prefs.setStringPref(FLOATS, JSON.stringify(all)); } }
  function floatEnd() { clearTimeout(floatClock); floating = null; push(); }
  function floatOffer(from, to) {
    if (floating) floatEnd();
    if (more(to).floats) { more(to).floats = false; if (to.hasAttribute("pictureinpicture")) pip(to); } // back to its tab
    if (!from?.isConnected || from.closing || !get("live") || !more(from).video || more(from).sound != "playing" || from.hasAttribute("pictureinpicture") || panesOf(to).includes(from)) return;
    const host = hostOf(urlOf(from)), known = floated.get(host) ?? floatsOf()[host];
    if (known === true) { more(from).floats = true; return pip(from); }
    if (known === false) return;
    floating = { id: idOf(from), tab: from, host };
    const leave = () => { if (parts.island.win?.document.querySelector("[data-kind=float]:hover")) { floatClock = setTimeout(leave, 1000); return; } if (floating) floatAnswer(floating.host, false); floatEnd(); };
    floatClock = setTimeout(leave, 9000);
    push();
  }
  function floatAct(yes) {
    if (!floating) return;
    const { tab, host } = floating;
    floatAnswer(host, yes);
    floatEnd();
    if (yes && tab.isConnected && !tab.closing) { more(tab).floats = true; pip(tab); }
  }
  function pip(tab = gBrowser.selectedTab) {
    tab.linkedBrowser?.browsingContext?.currentWindowGlobal?.getActor("PictureInPictureLauncher").sendAsyncMessage("PictureInPicture:KeyToggle");
  }

  function liveNow() {
    const list = [], tabs = all();
    const heard = tabs.filter((t) => { const s = t.linkedBrowser?._sharingState?.webRTC; return s?.camera || s?.microphone; });
    if (heard.length) {
      const tab = heard.find((t) => t.selected) || heard[0], s = tab.linkedBrowser._sharingState.webRTC;
      list.push({ kind: "capture", id: idOf(tab), title: showHost(urlOf(tab)), audio: !!s.microphone, video: !!s.camera, more: heard.length - 1 });
    }
    if (timer.on) list.push({ kind: "timer", ...timer.view });
    if (get("live")) {
      const seen = panesOf(gBrowser.selectedTab);
      const tab = tabs.filter((t) => more(t).sound && !seen.includes(t)).sort((a, b) => (more(a).sound == "paused") - (more(b).sound == "paused") || more(b).soundAt - more(a).soundAt)[0];
      if (tab) {
        const { title, artist } = track(tab);
        list.push({ kind: "media", id: idOf(tab), title: title || tab.label, more: artist || showHost(urlOf(tab)), color: colors.get(hostOf(urlOf(tab))) || null, paused: more(tab).sound != "playing", video: !!more(tab).video, ...steps(tab) });
      }
      const [active] = going(), last = loads.last?.d, d = active || last;
      if (d) { const e = entry(d); list.push({ kind: "download", id: e.id, title: e.name, state: e.state, paused: e.paused, progress: active ? progress() : 1, more: Math.max(0, going().length - 1) }); }
    }
    list.splice(3);
    if (said) list.push({ kind: "said", id: said.id, title: said.text, more: said.more });
    if (floating) list.push({ kind: "float", id: floating.id });
    if (marked) list.push({ kind: "mark", id: marked.id, title: marked.title, on: marked.on });
    if (undoing) list.push({ kind: "undo", id: undoing.id, title: undoing.text, more: undoing.more });
    if (rung) list.push({ kind: "due", id: rung.id, title: rung.items[0].title || (rung.items[0].tabs ? "" : showHost(rung.items[0].url)), count: rung.items.length });
    if (tidying) list.push({ kind: "tidy", id: tidying.id, title: String(tidying.list.length) });
    if (putAway) list.push({ kind: "later", id: putAway.id, title: putAway.title, many: !!putAway.many, group: !!putAway.group, when: putAway.due ? clockOf(putAway.due, putAway.due - Date.now() > 12 * 36e5) : "" });
    if (shot) list.push({ kind: "shot", id: shot.id, state: shot.state, pic: shot.pic });
    // How large the page is, for a moment after it was changed.
    if (zoomed && zoomed.tab == gBrowser.selectedTab) list.push({ kind: "zoom", id: 1, percent: zoomed.percent, least: zoomed.percent <= Math.round(ZoomManager.MIN * 100), most: zoomed.percent >= Math.round(ZoomManager.MAX * 100) });
    if (news) list.push({ kind: "update", id: 1, state: news.state, title: news.name, brief: window.innerWidth < (get("layout") == "none" ? 420 + quick().length * 36 : 40) + list.length * 250 + 500 });
    return list;
  }

  // A new version is ready, or has just been put in: said once, for a while. The menu keeps the button.
  let news = null, newsClock = 0, newsTold = "";
  function hideNews() { clearTimeout(newsClock); news = null; push(); }
  function tellNews() {
    const at = VelmUpdate.state, is = at?.state == "ready" ? { state: "ready", name: at.version } : at?.fresh ? { state: "fresh", name: at.fresh } : null, key = is && is.state + is.name;
    if (!is || key == newsTold) return;
    newsTold = key;
    news = is;
    const leave = () => { if (parts.island.win?.document.querySelector("[data-kind=update]:hover")) newsClock = setTimeout(leave, 1000); else hideNews(); };
    clearTimeout(newsClock);
    newsClock = setTimeout(leave, 15000);
  }

  // The engine also changes the size by itself, when a site with a remembered one is opened. Only what the person does is shown.
  let zoomed = null, zoomClock = 0;
  function showZoom(browser) {
    const tab = gBrowser.selectedTab;
    // Files of PDF and the reading view have a size of their own.
    if (browser != tab.linkedBrowser || isStart(tab) || FullZoom._isPDFViewer(browser) || isReading(tab)) return;
    zoomed = { tab, percent: Math.round(ZoomManager.getZoomForBrowser(browser) * 100) };
    clearTimeout(zoomClock);
    const leave = () => {
      if (parts.island.win.document.querySelector("[data-kind=zoom]:hover")) { zoomClock = setTimeout(leave, 600); return; }
      zoomed = null;
      push();
    };
    zoomClock = setTimeout(leave, 1800);
    push();
  }
  function watchZoom() {
    // To everybody the size of a page is what it looks like, without the share of Velm's own size.
    const { getZoomForBrowser, setZoomForBrowser } = ZoomManager;
    let now = share();
    ZoomManager.getZoomForBrowser = (browser) => (now == 1 ? getZoomForBrowser.call(ZoomManager, browser) : Number(((ZoomManager.useFullZoomForBrowser(browser) ? browser.fullZoom * now : browser.textZoom) || 1).toFixed(2)));
    ZoomManager.setZoomForBrowser = (browser, value) => {
      if (now == 1) return setZoomForBrowser.call(ZoomManager, browser, value);
      if (ZoomManager.useFullZoomForBrowser(browser)) { browser.textZoom = 1; browser.fullZoom = value / now; } else { browser.textZoom = value; browser.fullZoom = 1 / now; }
    };
    const again = () => { const was = now; now = share(); if (was != now) for (const b of gBrowser.browsers) if (b.browsingContext) b.fullZoom = (b.fullZoom || 1) * was / now; };
    const fresh = (tab) => { if (now != 1 && tab.linkedBrowser.browsingContext && tab.linkedBrowser.fullZoom == 1) tab.linkedBrowser.fullZoom = 1 / now; };
    if (now != 1) for (const tab of gBrowser.tabs) fresh(tab);
    gBrowser.tabContainer.addEventListener("TabOpen", (event) => fresh(event.target));
    window.addEventListener("resize", again); // there is no other word of the engine about its new size
    for (const name of ["enlarge", "reduce", "reset"]) {
      const own = FullZoom[name];
      FullZoom[name] = function (browser = gBrowser.selectedBrowser) {
        const done = own.call(this, browser);
        // The size is new at once, only the usual one is looked up first.
        if (name == "reset") done.then(() => showZoom(browser)); else showZoom(browser);
        return done;
      };
    }
  }

  // ---- a picture of the page: what is seen, a part of it or all of it. It is in the clipboard at once, a drop offers to save it.
  let shot = null, shots = 0, shotClock = 0;
  const pageBox = () => { const { x, y, width, height } = gBrowser.selectedBrowser.getBoundingClientRect(); return { x, y, width, height }; };
  async function drawPage(browser, kind, area) {
    const page = browser.browsingContext.currentWindowGlobal, box = browser.getBoundingClientRect();
    let sheet = await page.getActor("Velm").sendQuery("sheet").catch(() => null);
    // The engine's own pages have no Velm beside them: only what is seen.
    if (!sheet) { const zoom = browser.fullZoom || 1; sheet = { x: 0, y: 0, w: box.width / zoom, h: box.height / zoom, width: box.width / zoom, height: box.height / zoom, dpr: window.devicePixelRatio * zoom }; }
    let rect = kind == "whole" ? [0, 0, sheet.width, sheet.height] : [sheet.x, sheet.y, sheet.w, sheet.h];
    if (kind == "area") {
      const k = window.devicePixelRatio / sheet.dpr, left = Math.max(0, area.x - box.x) * k, top = Math.max(0, area.y - box.y) * k;
      rect = [sheet.x + left, sheet.y + top, Math.min(sheet.w, (area.x + area.width - box.x) * k) - left, Math.min(sheet.h, (area.y + area.height - box.y) * k) - top];
    }
    const [x, y, w, h] = rect.map(Math.round);
    if (w < 2 || h < 2) return null;
    // A very long page is drawn smaller: a picture has its limits, and so has the memory.
    const scale = sheet.dpr * Math.min(1, 32000 / (w * sheet.dpr), 32000 / (h * sheet.dpr), Math.sqrt(60e6 / (w * h * sheet.dpr ** 2)));
    const canvas = new OffscreenCanvas(Math.max(1, Math.floor(w * scale)), Math.max(1, Math.floor(h * scale))), c = canvas.getContext("2d"), PART = 1000;
    c.fillStyle = "#fff";
    c.fillRect(0, 0, canvas.width, canvas.height);
    for (let top = 0; top < h; top += PART) for (let left = 0; left < w; left += PART) {
      const part = await page.drawSnapshot(new DOMRect(x + left, y + top, Math.min(PART, w - left), Math.min(PART, h - top)), scale, "rgb(255,255,255)");
      c.drawImage(part, Math.floor(left * scale), Math.floor(top * scale));
      part.close();
    }
    return canvas;
  }
  async function snap({ kind, area }) {
    const { selectedTab: tab, selectedBrowser: browser } = gBrowser;
    if (isStart(tab) || shot?.state == "busy" || !["seen", "whole", "area"].includes(kind)) return;
    closePopup();
    clearTimeout(shotClock);
    const mine = (shot = { id: ++shots, state: "busy", pic: "" });
    push();
    try {
      const canvas = await drawPage(browser, kind, area);
      if (!canvas) { shot = null; return push(); }
      const small = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas"), side = Math.min(canvas.width, canvas.height);
      small.width = small.height = 56;
      small.getContext("2d").drawImage(canvas, (canvas.width - side) / 2, 0, side, side, 0, 0, 56, 56);
      mine.blob = await canvas.convertToBlob({ type: "image/png" });
      lazy.BrowserUtils.copyImageToClipboard(await mine.blob.arrayBuffer());
      Object.assign(mine, { state: "done", pic: small.toDataURL("image/jpeg", 0.8) });
    } catch (e) { console.error("velm: picture", String(e)); mine.state = "failed"; }
    leaveShot(8000);
    push();
  }
  function leaveShot(ms) {
    clearTimeout(shotClock);
    shotClock = setTimeout(() => {
      if (parts.island.win.document.querySelector("[data-kind=shot]:hover")) return leaveShot(1000);
      shot = null; // the picture itself goes from the memory too
      push();
    }, ms);
  }
  async function saveShot() {
    const mine = shot;
    if (mine?.state != "done" || mine.saving) return;
    mine.saving = true;
    const now = new Date(), two = (n) => String(n).padStart(2, "0");
    const name = `Velm ${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}.${two(now.getMinutes())}.${two(now.getSeconds())}.png`;
    try {
      let path = "";
      if (Services.prefs.getBoolPref(PLACE, true)) {
        await IOUtils.makeDirectory(folder, { ignoreExisting: true });
        path = await IOUtils.createUniqueFile(folder, name);
      } else {
        const picker = Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
        picker.init(window.browsingContext, say("Сохранить снимок"), Ci.nsIFilePicker.modeSave);
        picker.defaultString = name;
        picker.defaultExtension = "png";
        picker.appendFilter("PNG", "*.png");
        clearTimeout(shotClock); // it waits as long as the person looks for the folder
        path = await new Promise((done) => picker.open((result) => done(result == Ci.nsIFilePicker.returnCancel ? "" : picker.file.path)));
        if (!path) { mine.saving = false; return leaveShot(3000); }
      }
      await IOUtils.write(path, new Uint8Array(await mine.blob.arrayBuffer()));
      Object.assign(mine, { state: "saved", path, blob: null });
    } catch (e) { console.error("velm: picture", String(e)); mine.state = "failed"; }
    leaveShot(5000);
    push();
  }

  const liveActs = {
    mark: async ({ act }) => {
      const it = marked;
      tellMark(null);
      if (act == "open") openPopup("library", "bookmarks");
      if (act != "undo" || !it) return;
      if (it.on) await commands.unstar(it.url);
      else for (const { parentGuid, index, url, title } of it.was) await lazy.PlacesUtils.bookmarks.insert({ parentGuid, index, url, title });
    },
    later: ({ act }) => {
      const it = putAway;
      clearTimeout(putClock);
      putAway = null;
      if (act == "back" && it?.many) { VelmLater.remove(...it.many.map((i) => i.url)); bringTabs(it.many); pushNow(); }
      else if (act == "back" && it) commands.takeLater({ url: it.url, fresh: true }); else push();
      if (act == "open") openPopup("library", "later");
    },
    undo: ({ act }) => { const it = undoing; clearTimeout(undoClock); undoing = null; if (act == "back" && it) it.back(); pushNow(); },
    due: ({ act }) => {
      const it = rung;
      clearTimeout(rungClock);
      rung = null;
      if (act == "open" && it?.items.length == 1) commands.takeLater({ url: it.items[0].url, fresh: true }); else if (act == "open") openPopup("library", "later");
      push();
    },
    shot: ({ act }) => {
      if (act == "save") saveShot().catch(console.error);
      if (act == "folder" && shot?.path) new lazy.FileUtils.File(shot.path).reveal();
      if (act == "hide" && shot?.state != "busy") { clearTimeout(shotClock); shot = null; push(); }
    },
    update: ({ act }) => { if (act == "install") commands.renew(); if (act == "open") { hideNews(); openPopup("news"); } if (act == "hide") hideNews(); },
    zoom: ({ act }) => { if (["enlarge", "reduce", "reset"].includes(act)) FullZoom[act](); },
    capture: ({ id, act }) => {
      const tab = tabOf(id);
      if (act == "open") commands.pick(id);
      // Only a reload surely cuts the page off. The next time it has to ask again.
      if (act == "stop" && tab) { lazy.webrtcUI.clearPermissionsAndStopSharing(["camera", "microphone"], tab.linkedBrowser); tab.linkedBrowser.reload(); }
    },
    timer: ({ act }) => { if (act == "toggle") timer.toggle(); if (act == "stop") timer.stop(); },
    float: ({ act }) => floatAct(act == "yes"),
    tidy: ({ act }) => tidyAct(act == "yes"),
    media: ({ id, act }) => { if (act == "open") commands.pick(id); else if (tabOf(id)) mediaAct(tabOf(id), act); },
    download: ({ id, act }) => { if (act == "list") openPopup("library", "downloads"); else actOnLoad(id, act); },
  };

  // ---- find on the page: the island turns into the field
  let finding = null, finds = 0;
  const finder = {
    onFindResult: ({ searchString, result }) => {
      if (!finding || searchString != finding.text) return;
      if (result == Ci.nsITypeAheadFind.FIND_NOTFOUND) { finding.at = finding.total = 0; push(); drawMarks(); }
      // The number comes by itself: a second question here would stop the first one half way.
    },
    onMatchesCountResult: ({ total, current, searchString }) => {
      if (!finding || (searchString !== undefined && searchString != finding.text)) return;
      finding.total = Math.abs(total);
      finding.at = current;
      push();
      drawMarks();
    },
    onHighlightFinished() {}, onCurrentSelection() {},
  };
  // Ticks at the right edge of the page: where the words are. A little later than the number, when the page has marked them all.
  let marksBox = null, marksClock = 0;
  function drawMarks() {
    clearTimeout(marksClock);
    if (!finding?.total) { marksBox?.remove(); marksBox = null; return; }
    marksClock = setTimeout(async () => {
      const it = finding, text = it?.text, got = it && (await it.browser.browsingContext?.currentWindowGlobal?.getActor("Velm").sendQuery("marks").catch(() => null));
      if (finding != it || it?.text != text) return;
      marksBox?.remove();
      marksBox = null;
      if (!got?.at.length) return;
      marksBox = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
      marksBox.className = "velm-marks";
      for (const at of [...got.at.filter((a) => a != got.now), got.now]) { if (!(at >= 0 && at <= 1)) continue; const tick = document.createElementNS("http://www.w3.org/1999/xhtml", "i"); tick.style.top = at * 100 + "%"; tick.toggleAttribute("now", at == got.now); marksBox.append(tick); }
      it.browser.closest(".browserContainer").append(marksBox);
    }, 160);
  }
  function openFind() {
    const tab = gBrowser.selectedTab;
    if (isStart(tab)) return;
    closePopup();
    if (finding) { finding.n = ++finds; return push(); }
    finding = { tab, browser: tab.linkedBrowser, text: lastFound, at: 0, total: 0, n: ++finds };
    finding.browser.finder.addResultListener(finder);
    finding.browser.finder.caseSensitive = exact;
    placeIsland();
    parts.island.el.contentWindow.focus();
    push();
    if (lastFound) seek({ text: lastFound, anew: true });
  }
  let lastFound = "", exact = false;
  function closeFind(focus = true) {
    if (!finding) return;
    const { browser, text } = finding;
    finding = null;
    lastFound = text;
    drawMarks();
    try { browser.finder.removeResultListener(finder); browser.finder.highlight(false, text, false); browser.finder.removeSelection(true); } catch {}
    if (focus) focusPage();
    push();
  }
  function seek({ text, by = 1, anew = false }) {
    if (!finding) return;
    text = String(text).slice(0, 200);
    const first = anew || text != finding.text, { finder: f } = finding.browser;
    finding.text = text;
    if (!text) { f.removeSelection(); finding.at = finding.total = 0; drawMarks(); return push(); }
    if (first) f.fastFind(text, false, false);
    else f.findAgain(text, by == -1, false, false);
  }

  // Large and small letters are told apart until it is pressed again.
  function seekExact() {
    if (!finding) return;
    exact = !exact;
    finding.browser.finder.caseSensitive = exact;
    if (finding.text) seek({ text: finding.text, anew: true });
    push();
  }

  // ---- translation of pages. The engine does it on this computer; its own panel hangs on hidden buttons, so Velm has a card of its own.
  const ALWAYS = "velm.translate.always";
  const always = () => Services.prefs.getStringPref(ALWAYS, "").split(",").filter(Boolean);
  const sameLanguage = (a, b) => a.split("-")[0] == b.split("-")[0];
  function translatorOf(tab) {
    if (!/^(https?|file):/.test(urlOf(tab))) return null;
    try { const actor = tab.linkedBrowser.browsingContext.currentWindowGlobal.getExistingActor("Translations"); return actor?.languageState ? actor : null; } catch { return null; }
  }
  function translation(tab) {
    const now = translatorOf(tab)?.languageState;
    if (!now || tab.linkedBrowser.documentContentType == "application/pdf") return null;
    const { detectedLanguages: page, requestedLanguagePair: pair } = now, it = more(tab);
    const from = pair?.sourceLanguage || it.from || (page?.isDocLangTagSupported && page.docLangTag) || "", to = pair?.targetLanguage || it.to || VelmLang.current;
    return { from, to, foreign: !!from && !sameLanguage(from, VelmLang.current), state: now.error ? "failed" : !pair ? "" : now.isEngineReady || now.hasVisibleChange ? "done" : "busy", always: always().includes(from) };
  }
  function translate(tab) {
    const t = translation(tab);
    if (t?.from && !sameLanguage(t.from, t.to)) translatorOf(tab).translate({ sourceLanguage: t.from, targetLanguage: t.to }, false).catch(console.error);
  }
  // Languages the person wants translated always. What was chosen by hand for this page is left alone.
  function translateItself(tab) {
    const t = translation(tab), it = more(tab);
    if (!tab.selected || !t || t.state || !t.foreign || !t.always || it.byHand || it.itself) return;
    it.itself = true;
    translate(tab);
  }
  async function tellLanguages() {
    const { sourceLanguages, targetLanguages } = await lazy.TranslationsParent.getSupportedLanguages();
    const tags = (list) => [...new Set(list.map((l) => l.langTag))];
    velm.emit("overlay", "tongues", { from: tags(sourceLanguages), to: tags(targetLanguages) });
  }

  // Selected text gets the same card, beside the text. It stands in for the engine's own panel, which is never loaded.
  let phrase = null;
  const forPhrase = {
    async getLangPairPromise(text) {
      const { TranslationsParent: T } = lazy, pairs = await T.getNonPivotLanguagePairs(), { languages } = await lazy.LanguageDetector.detectLanguage(text);
      const from = languages.map((l) => T.findCompatibleSourceLangTagSync(l.languageCode, pairs)).find(Boolean) || translation(gBrowser.selectedTab)?.from, own = VelmLang.current;
      return { sourceLanguage: from || undefined, targetLanguage: from && sameLanguage(from, own) ? (own == "en" ? "es" : "en") : own };
    },
    async open(event, x, y, text, selected, pair) {
      const { sourceLanguage: from = "", targetLanguage: to } = await pair;
      const at = { x: x - window.mozInnerScreenX, y: y - window.mozInnerScreenY };
      if (popup) closePopup();
      phrase = { text, from, to, state: "", result: "" };
      openPopup("translate", "", "", at);
      translatePhrase();
    },
  };
  async function translatePhrase() {
    const it = phrase;
    if (!it?.from) return push();
    const { from, to } = it, now = () => phrase == it && it.from == from && it.to == to;
    if (sameLanguage(from, to)) { it.state = ""; return push(); }
    it.state = "busy";
    push();
    let translator = null;
    try {
      translator = await lazy.Translator.create({ languagePair: { sourceLanguage: from, targetLanguage: to }, requestTranslationsPort: (languages) => lazy.TranslationsParent.requestTranslationsPort(languages) });
      const result = await translator.translate(it.text);
      if (now()) Object.assign(it, { state: "done", result });
    } catch (e) { if (now()) it.state = "failed"; }
    translator?.destroy();
    push();
  }

  const BELL = ["PopupNotifications-updateNotShowing", "PopupNotifications-backgroundShow"];
  const bellNow = () => { const n = window.PopupNotifications?.getNotification("web-notifications", gBrowser.selectedBrowser); return n?.dismissed ? n : null; };
  // The engine's own windows in the clothes of Velm: the questions of sites, and a sheet for both themes of the developer tools.
  function dress() {
    // A site which wants to send notifications does not stand in the way: a small bell in the field of the address waits until it is pressed.
    const { PopupNotifications: asks } = window, show = asks.show;
    asks.show = function (browser, id, text, anchor, main, others, options) { return show.call(this, browser, id, text, anchor, main, others, id == "web-notifications" && get("layout") == "side" && !velm.single ? { ...options, dismissed: true, persistent: false } : options); }; // a persistent one would open by itself after a change of tabs
    const rung = () => push();
    for (const topic of BELL) Services.obs.addObserver(rung, topic);
    window.addEventListener("unload", () => { for (const topic of BELL) Services.obs.removeObserver(rung, topic); }, { once: true });
    // "Not now (T)": a letter that is not in the word is only noise on a button.
    document.getElementById("notification-popup").addEventListener("popupshowing", (event) => {
      if (event.target.id != "notification-popup") return;
      for (const card of event.target.querySelectorAll("popupnotification")) for (const kind of ["button", "secondarybutton"]) {
        const key = card.getAttribute(kind + "accesskey");
        const own = kind == "button" ? card.button : card.secondaryButton;
        if (key && !card.getAttribute(kind + "label")?.toLowerCase().includes(key.toLowerCase())) { card.removeAttribute(kind + "accesskey"); if (own) own.accessKey = ""; }
      }
    });
    // The tools are loaded only when somebody opens them: by F12, by "Inspect" or by a shortcut of theirs. The sheet must be there before the first panel.
    const startup = Cc["@mozilla.org/devtools/startup-clh;1"].getService(Ci.nsICommandLineHandler).wrappedJSObject;
    if (startup.velmDressed) return;
    startup.velmDressed = true;
    const load = startup.initDevTools, url = velm.BASE + "tools.css";
    startup.initDevTools = function (...how) {
      const require = load.apply(this, how);
      if (require) try {
        const { gDevTools } = require("devtools/client/framework/devtools");
        for (const id of ["light", "dark"]) { const list = gDevTools.getThemeDefinition(id).stylesheets; if (!list.includes(url)) list.push(url); }
      } catch (e) { console.error("velm: tools", e); }
      return require;
    };
  }

  // F12 opens and closes them; the search has them by name too.
  function tools() {
    closePopup();
    const require = Cc["@mozilla.org/devtools/startup-clh;1"].getService(Ci.nsICommandLineHandler).wrappedJSObject.initDevTools("CommandLine"); // this way it counts nothing
    require("devtools/client/framework/devtools-browser").gDevToolsBrowser.toggleToolboxCommand(gBrowser, ChromeUtils.now());
  }

  // ---- a background of one's own. The picture is copied into the profile in two sizes: as it is, and small and blurred for under the tabs.
  const WALL = "velm.background", wallFile = (soft) => PathUtils.join(PathUtils.profileDir, soft ? "velm-background-soft.jpg" : "velm-background.jpg");
  let wallSeen;
  async function showWall() {
    const look = secret ? "" : Services.prefs.getStringPref(WALL, "");
    if (!parts.main.ready || look === wallSeen) return;
    wallSeen = look;
    let wall = null;
    if (look) try { const [sharp, soft] = await Promise.all([IOUtils.read(wallFile(false)), IOUtils.read(wallFile(true))]); wall = { sharp, soft, dark: look.startsWith("dark") }; } catch (e) { console.error("velm: background", e); }
    if (wallSeen === look) velm.emit("main", "wall", wall);
  }
  async function takeWall(path) {
    const image = await createImageBitmap(new Blob([await IOUtils.read(path)]));
    const draw = (width, blur) => {
      const k = Math.min(1, width / Math.max(image.width, image.height)), w = Math.max(1, Math.round(image.width * k)), h = Math.max(1, Math.round(image.height * k)), c = new OffscreenCanvas(w, h), g = c.getContext("2d");
      g.fillStyle = "#dbe8ea";
      g.fillRect(0, 0, w, h);
      if (blur) g.filter = `blur(${blur}px)`;
      g.imageSmoothingQuality = "high";
      g.drawImage(image, -2 * blur, -2 * blur, w + 4 * blur, h + 4 * blur);
      return c;
    };
    const sharp = draw(2560, 0), soft = draw(360, 9), { width: w, height: h } = soft;
    image.close();
    // Light or dark in the middle, where the name of Velm stands: its colour depends on it.
    const x = Math.floor(w * 0.25), y = Math.floor(h * 0.25), { data } = soft.getContext("2d").getImageData(x, y, Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    let light = 0;
    for (let i = 0; i < data.length; i += 4) light += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    light /= data.length / 4;
    for (const [canvas, blurred, quality] of [[sharp, false, 0.92], [soft, true, 0.9]]) {
      const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/jpeg", quality })).arrayBuffer());
      await IOUtils.write(wallFile(blurred), bytes, { tmpPath: wallFile(blurred) + ".tmp" });
    }
    Services.prefs.setStringPref(WALL, (light < 0.58 ? "dark:" : "light:") + Date.now()); // every window hears it
  }
  function pickPicture() {
    const picker = Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
    picker.init(window.browsingContext, say("Выбрать картинку"), Ci.nsIFilePicker.modeOpen);
    picker.appendFilter("JPG, PNG, WebP, AVIF, GIF, BMP", "*.jpg; *.jpeg; *.jfif; *.png; *.webp; *.avif; *.gif; *.bmp");
    return new Promise((done) => picker.open((result) => done(result == Ci.nsIFilePicker.returnOK ? picker.file.path : "")));
  }

  // Where files are saved. Until a person chooses, it is the folder Windows itself calls "Downloads", also when it was moved to another disk.
  const FOLDER = "browser.download.dir", KIND = "browser.download.folderList";
  let folder = "";
  const ownFolder = () => Services.prefs.getIntPref(KIND, 1) == 2;
  async function readFolder() {
    folder = await lazy.Downloads.getPreferredDownloadsDirectory();
    push();
  }
  async function pickFolder() {
    const picker = Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
    picker.init(window.browsingContext, say("Папка для файлов"), Ci.nsIFilePicker.modeGetFolder);
    try { picker.displayDirectory = await IOUtils.getDirectory(folder); } catch { /* that disk is not there now */ }
    return new Promise((done) => picker.open((result) => done(result == Ci.nsIFilePicker.returnOK ? picker.file.path : "")));
  }

  // ---- popups
  let popup = null, field = null, section = "", secret = false, showTimer = 0, hideTimer = 0, stopped = 0;
  const { parts } = velm;
  const POPUPS = ["palette", "menu", "guard", "tabs", "library", "apps", "translate", "welcome", "feedback", "snap", "addons", "equal", "news"];

  function openPopup(kind, text = "", typed = "", at = null) {
    if (popup?.kind == kind) return closePopup();
    if (kind == "snap") { if (isStart(gBrowser.selectedTab)) return; at = pageBox(); }
    closeFind(false);
    popup = { kind, text, at };
    if (!at) phrase = null;
    warm(false);
    if (kind == "guard") stopped = countStopped();
    if (kind == "apps") sendApps().catch(console.error);
    if (kind == "translate") tellLanguages().catch(console.error);
    if (kind == "palette" || kind == "library") readPast().then(() => { if (popup?.kind == "palette" && !typed) commands.find(""); });
    clearTimeout(hideTimer);
    parts.overlay.el.toggleAttribute("shown", true);
    popup.from = buttonOf(kind);
    if (kind == "guard") popup.under = shieldAt();
    pushNow();
    parts.overlay.el.focus();
    parts.overlay.win?.focus();
    velm.emit("overlay", "popup", popup);
    // The first letter was typed on the page of a new tab, not in the field.
    if (typed && parts.overlay.ready) { const input = parts.overlay.win.document.getElementById("query"); input.value = typed; input.setSelectionRange(typed.length, typed.length); input.oninput(); }
  }
  // With the tabs at the side the shield stands in the field with the address, and its card hangs under it.
  function shieldAt() {
    const el = get("layout") == "side" && parts.main.win?.document.querySelector(".url #guard"), r = el && el.getBoundingClientRect();
    return r?.width ? parts.main.el.getBoundingClientRect().x + r.x + r.width / 2 - parts.overlay.el.getBoundingClientRect().x : 0;
  }
  // Without panels a card grows from the very button of the island that opened it: how far that is from the middle and from the bottom of the window.
  function buttonOf(kind) {
    if (get("layout") != "none") return null;
    const el = [...(parts.island.win?.document.querySelectorAll(`[data-cmd=popup][data-value="${kind}"]`) || [])].find((b) => b.offsetWidth && b.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
    if (!el) return null;
    const r = el.getBoundingClientRect(), i = parts.island.el.getBoundingClientRect(), o = parts.overlay.el.getBoundingClientRect();
    return { x: i.x + r.x + r.width / 2 - o.x, y: i.y + r.y + r.height / 2 - o.y };
  }
  function closePopup() {
    if (!popup) return;
    if (popup.kind == "flip" && flip) { clearTimeout(flip.clock); flip = null; }
    if (popup.kind == "palette") VelmVoice.stop(); else if (popup.kind == "library") VelmVoice.forget();
    popup = phrase = null;
    velm.emit("overlay", "popup", null);
    // The popup is drawn back into its button, then its page goes.
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (!popup) parts.overlay.el.toggleAttribute("shown", false); }, get("motion") ? 290 : 0);
    focusPage();
    push();
  }
  // The greeting comes by itself only once, in a profile made just now. Later it can be opened from the settings.
  const GREETED = "velm.welcomed";
  async function greet() {
    if (!Services.prefs.prefHasUserValue(GREETED)) Services.prefs.setBoolPref(GREETED, lazy.PlacesUtils.history.databaseStatus != Ci.nsINavHistoryService.DATABASE_STATUS_CREATE);
    for (let i = 0; i < 100 && !parts.overlay.ready; i++) await new Promise((done) => setTimeout(done, 50));
    await new Promise((done) => setTimeout(done, 500)); // the window is seen first
    if (window.closed || secret || velm.single || popup || Services.prefs.getBoolPref(GREETED) || !isStart(gBrowser.selectedTab)) return;
    Services.prefs.setBoolPref(GREETED, true);
    openPopup("welcome");
  }
  // Every popup is drawn once out of sight, in a quiet moment: otherwise the graphics card gets ready for them in the middle of the first animation.
  function warm(on) {
    // Without a video card the processor draws everything: then the big card is painted in one colour while it moves, see [plain] in ui.css.
    const weak = /software/i.test(window.windowUtils.layerManagerType);
    for (const p of ["overlay", "island"]) parts[p].win?.document.documentElement.toggleAttribute("plain", weak);
    document.documentElement.toggleAttribute("velm-weak", weak); // there a page fades out instead of being blurred in every frame, see velm.css
    if (on && popup) return;
    parts.overlay.el.toggleAttribute("warm", on);
    if (!popup) parts.overlay.el.toggleAttribute("shown", on);
  }
  const editAddress = () => openPopup("palette", isStart(gBrowser.selectedTab) ? "" : VelmAddress.readableAddress(urlOf(gBrowser.selectedTab)));
  function countStopped() {
    try {
      const log = JSON.parse(gBrowser.selectedBrowser.getContentBlockingLog()), W = Ci.nsIWebProgressListener;
      return Object.values(log).filter((list) => list.some(([state, was]) => was && state & (W.STATE_BLOCKED_TRACKING_CONTENT | W.STATE_BLOCKED_FINGERPRINTING_CONTENT | W.STATE_BLOCKED_CRYPTOMINING_CONTENT | W.STATE_BLOCKED_SOCIALTRACKING_CONTENT | W.STATE_REPLACED_TRACKING_CONTENT))).length;
    } catch { return 0; }
  }

  function spared() { try { const L = lazy.ContentBlockingAllowList, b = gBrowser.selectedBrowser; return L.canHandle(b) && L.includes(b); } catch { return false; } }
  // The lock beside the address: "safe", "open", or nothing for what is not a site.
  function trust(tab) {
    const url = isStart(tab) ? "" : urlOf(tab), W = Ci.nsIWebProgressListener, how = tab.linkedBrowser?.securityUI?.state ?? 0;
    if (!/^https?:/.test(url) || (url.startsWith("http:") && /^(localhost|127\.)/.test(hostOf(url)))) return "";
    return url.startsWith("http:") || how & (W.STATE_CERT_USER_OVERRIDDEN | W.STATE_LOADED_MIXED_ACTIVE_CONTENT) ? "open" : "safe";
  }
  // The site in front: is it really it, and what was it allowed.
  function siteNow() {
    const browser = gBrowser.selectedBrowser, uri = browser.currentURI, { SitePermissions: P } = lazy;
    if (!/^https?$/.test(uri.scheme)) return null;
    const { state: how = 0, secInfo } = browser.securityUI ?? {}, W = Ci.nsIWebProgressListener;
    const secure = !!(how & W.STATE_IS_SECURE) && !(how & (W.STATE_CERT_USER_OVERRIDDEN | W.STATE_LOADED_MIXED_ACTIVE_CONTENT));
    const rights = P.getAllPermissionDetailsForBrowser(browser).filter((p) => p.label && [P.ALLOW, P.BLOCK].includes(p.state)).map((p) => ({ id: p.id, label: p.label, allowed: p.state == P.ALLOW }));
    return { host: showHost(uri.spec), hidden: secret ? -1 : lazy.VelmHide.count(uri.host), secure, by: secure ? secInfo?.serverCert?.issuerOrganization || "" : "", rights };
  }

  function showSoon() { showTimer ||= setTimeout(() => { showTimer = 0; if (popup?.kind == "library" && section == "downloads") showLibrary({ section }); }, 100); }
  async function showLibrary({ section: name, q = "" }) {
    section = name;
    q = String(q).trim().toLowerCase().slice(0, 200);
    if (name == "history") await readPast();
    const items = name == "history" ? search(past, q, q ? 300 : 1000).map(colored) : name == "bookmarks" ? (q ? search(marks, q, 300).map(colored) : markTree()) : name == "later" ? (secret ? [] : search(VelmLater.list.toSorted((a, b) => b.time - a.time), q, 300).map(colored)) : name == "downloads" ? loads.list.slice(0, 200).map(entry) : name == "passwords" ? await passwords(q) : name == "addresses" || name == "cards" ? await forms(name, q) : [];
    if (name == "downloads" && !going().length) { loads.fresh = false; push(); }
    if (items.some((i) => i.url)) await faces(items.filter((i) => i.url));
    velm.emit("overlay", "library", { section: name, q, items });
  }
  async function forms(kind, q) {
    const list = await lazy.VelmForms.list(kind).catch((e) => { console.error("velm: forms", e?.message); return []; });
    return list.filter((i) => !q || Object.values(i).concat(Object.values(i.fields || {})).join(" ").toLowerCase().includes(q));
  }
  // Without the passwords themselves: the card asks for each on its own.
  async function passwords(q) {
    const list = await lazy.VelmPasswords.list().catch((e) => { console.error("velm: passwords", e?.message); return []; }); // the main password was not given
    return list.map(colored).filter((i) => !q || (i.host + " " + i.user).toLowerCase().includes(q)).sort((a, b) => a.host.localeCompare(b.host) || a.user.localeCompare(b.user)).slice(0, 1000);
  }
  // The icons of the sites in the lists, from what the engine has kept. Each site is asked for once.
  const faceOf = new Map();
  async function faces(items) {
    if (faceOf.size > 400) faceOf.clear();
    const asked = new Map();
    for (const { url } of items) { const host = hostOf(url); if (!faceOf.has(host) && !asked.has(host) && asked.size < 150) asked.set(host, url); }
    await Promise.all([...asked].map(async ([host, url]) => {
      const it = await lazy.PlacesUtils.favicons.getFaviconForPage(Services.io.newURI(url), 32).catch(() => null), data = it?.dataURI?.spec || "";
      faceOf.set(host, data.length < 40000 ? data : "");
    }));
    const sent = new Set();
    for (const i of items) { const host = hostOf(i.url); i.site = host; if (!sent.has(host)) { sent.add(host); i.face = faceOf.get(host) || ""; } }
  }

  // Search suggestions, asked without cookies: the search engine gets the words, not who asks.
  let hinting = null;
  async function hint(text) {
    hinting?.abort();
    const q = text.trim();
    // Addresses, paths and anything with a password in it are nobody's business.
    if (secret || !get("hints") || !VelmAddress.ENGINES[get("engine")].hints || q.length < 2 || q.length > 80 || /[/:@\\]/.test(q) || /^(localhost|\d+(\.\d*)+)$/.test(q)) return;
    const mine = (hinting = new AbortController());
    try {
      await new Promise((done) => setTimeout(done, 90));
      if (mine.signal.aborted) return;
      const reply = await fetch(VelmAddress.ENGINES[get("engine")].hints + encodeURIComponent(q), { signal: AbortSignal.any([mine.signal, AbortSignal.timeout(2500)]), credentials: "omit", referrerPolicy: "no-referrer" });
      const body = reply.ok ? await reply.text() : "";
      if (mine.signal.aborted || body.length > 50000) return;
      const items = JSON.parse(body)[1].filter((i) => typeof i == "string" && i.length < 120).slice(0, 7);
      if (popup?.kind == "palette") velm.emit("overlay", "hints", { text, items });
    } catch { /* offline or changed its mind: there are other suggestions */ }
  }

  // Windows listens and types where the cursor is: Win + H.
  const voice = {
    able: Services.appinfo.OS == "WINNT",
    press() {
      const { ctypes } = ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs");
      const lib = ctypes.open("user32.dll");
      try {
        const key = lib.declare("keybd_event", ctypes.winapi_abi, ctypes.void_t, ctypes.uint8_t, ctypes.uint8_t, ctypes.uint32_t, ctypes.uintptr_t);
        for (const [code, up] of [[0x5b, 0], [0x48, 0], [0x48, 2], [0x5b, 2]]) key(code, 0, up, 0);
      } finally { lib.close(); }
    },
  };

  let ghost = null;
  let sources = []; // other browsers, found the last time
  async function bringMarks(items) {
    const { bookmarks } = lazy.PlacesUtils;
    await readMarks();
    const fresh = items.filter((i) => !starred.has(i.url)), named = new Map();
    for (const i of fresh) named.set(i.folder, [...(named.get(i.folder) || []), { url: i.url, title: i.title }]);
    const children = [...named].flatMap(([title, list]) => (title ? [{ type: bookmarks.TYPE_FOLDER, title, children: list }] : list));
    if (children.length) await bookmarks.insertTree({ guid: bookmarks.unfiledGuid, children });
    await readMarks();
    return fresh.length;
  }

  // ---- what the interface asks for
  const commands = {
    set,
    find: (text) => {
      if (popup?.kind == "palette") velm.emit("main", "typed", String(text).length); // Rostok reads along: he is told only how long the words are
      text = String(text).slice(0, 4000);
      hint(text);
      const q = text.trim().toLowerCase().slice(0, 200), site = q.length > 1 && !/\s/.test(q) ? siteFor(q) : null;
      const open = new Set(all().map(urlOf)), seen = new Set();
      const items = [...search(marks, q, 4).map((i) => ({ ...i, kind: "star" })), ...search(past, q, 40).map((i) => ({ ...i, kind: "clock" }))]
        .filter((i) => !open.has(i.url) && !seen.has(i.url) && seen.add(i.url)).slice(0, q ? 4 : 6);
      velm.emit("overlay", "found", { text, site, closed: closedTabs(), later: secret || !q ? [] : search(VelmLater.list, q, 3).map(colored), items: items.map(({ url, title, kind }) => ({ url, title: title || showHost(url), host: showHost(url), kind })) });
    },
    field: (rect) => { field = rect; push(); },
    library: showLibrary,
    visit: ({ url, fresh }) => {
      if (!/^(https?|about|file):/.test(url)) return;
      closePopup();
      if (fresh) openTab(url); else load(gBrowser.selectedBrowser, url);
      focusPage();
    },
    // A site goes to the shelf and its tab closes; from the shelf it comes back as a tab.
    later: async (what) => {
      const { id, due } = typeof what == "object" && what ? what : { id: what };
      const tab = id ? tabOf(id) : gBrowser.selectedTab;
      if (!tab || !canPut(tab)) return;
      const it = { id: Date.now(), url: urlOf(tab), title: tab.label, due };
      await VelmLater.add(it);
      if (!tab.isConnected || tab.closing) return;
      velm.emit("main", "flies", idOf(tab));
      if (all().filter((t) => !t.closing && !isChoosing(t)).length < 2) openTab(); // the window stays
      shut(tab);
      tellPut(it);
    },
    // The clock on a tab: now, or at a time.
    laterAsk: ({ id, x, y }) => { const tab = tabOf(id); if (tab && canPut(tab)) openMenu([[say("Просто потом"), () => commands.later(id), true], null, ...whenLines((due) => commands.later({ id, due }))], x, y, () => tab.isConnected && !tab.closing); },
    laterMenu: ({ url, x, y }) => {
      const it = VelmLater.list.find((i) => i.url == url);
      if (it) openMenu([...whenLines((due) => VelmLater.remind(url, due)), ...(it.due ? [[say("Без напоминания"), () => VelmLater.remind(url, 0), true]] : []), null, [say("Убрать с полки"), () => commands.dropLater(url), true]], x, y);
    },
    swapLater: ({ a, b }) => VelmLater.swap(a, b),
    chooseTab,
    takeLater: ({ url, fresh }) => {
      unring(url);
      const group = VelmLater.list.find((i) => i.url == url && i.tabs);
      if (group) {
        const front = gBrowser.selectedTab, empty = isStart(front) && !front.splitview && !front.pinned && !front.group;
        VelmLater.remove(url);
        closePopup();
        if (putAway?.url == url) { clearTimeout(putClock); putAway = null; }
        gBrowser.selectedTab = bringTabs(group.tabs, { tone: group.tone, title: group.title })[0];
        if (empty) gBrowser.removeTab(front, { animate: false });
        return focusPage();
      }
      if (!/^https?:/.test(url)) return;
      VelmLater.remove(url);
      closePopup();
      if (putAway?.url == url) { clearTimeout(putClock); putAway = null; }
      if (!fresh && isStart(gBrowser.selectedTab)) load(gBrowser.selectedBrowser, url); else openTab(url);
      focusPage();
    },
    dropLater: async (url) => { const gone = await VelmLater.remove(url); unring(url); if (gone.length) tellUndo("Убрано с полки", () => VelmLater.putBack(gone)); },
    shelf: () => sendShelf().catch(console.error),
    joinTabs: ({ id, mate }) => { const tab = tabOf(id), rest = tab ? withPicked(tab) : []; groupTabs(tab, tabOf(mate)); if (rest.length > 1 && tab.group) { groupMany(rest.filter((t) => t != tab), tab.group); dropPicked(); } },
    joinGroup: ({ id, group }) => { const tab = tabOf(id), to = groupOf(group); if (canGroup(tab) && to && tab.group != to) { groupMany(withPicked(tab), to); dropPicked(); } },
    foldGroup: (id) => { const group = groupOf(id); if (group) { group.collapsed = !group.collapsed; pushNow(); } },
    tintGroup: openTint,
    toneGroup: ({ id, tone }) => { const group = groupOf(id); if (group && TONES.includes(tone)) { group.color = tone; pushNow(); } },
    sortTabs,
    nameGroup: ({ group: id, name }) => {
      naming = false;
      const group = groupOf(id);
      if (group && typeof name == "string") group.label = name.replace(/\s+/g, " ").trim().slice(0, 60);
      if (!popup) focusPage();
      pushNow();
    },
    closeGroup: async (id) => { const group = groupOf(id); if (group) await closeGroup(group); },
    groupMenu: ({ id, x, y }) => { const group = groupOf(id); if (group) openGroupMenu(group, x, y); },
    "visit-settings": () => commands.visit({ url: "about:preferences#privacy", fresh: true }),
    addApp: async (text) => {
      const url = webOnly(/^[a-z][a-z\d+.-]*:\/\//i.test(text = String(text).trim()) ? text : "https://" + text), list = ownApps();
      if (secret || !url || !/\.|^localhost$/.test(new URL(url).hostname) || list.length >= 24) return void velm.emit("overlay", "badApp");
      const open = all().find((t) => urlOf(t) == url), known = open ? open.label : (await lazy.PlacesUtils.history.fetch(url).catch(() => null))?.title;
      if (!list.some((a) => a.url == url)) Services.prefs.setStringPref(OWN, JSON.stringify([...list, { url, title: known || showHost(url) }]));
      push(); await sendApps();
    },
    dropApp: async (url) => { Services.prefs.setStringPref(OWN, JSON.stringify(ownApps().filter((a) => a.url != url))); push(); await sendApps(); },
    favourites: (list) => { Services.prefs.setStringPref("velm.favourites", list.join(",")); push(); },
    star: async () => {
      const tab = gBrowser.selectedTab, url = urlOf(tab), { bookmarks } = lazy.PlacesUtils;
      if (popup?.kind != "library") closePopup();
      if (secret || isStart(tab)) return;
      const on = !starred.has(url), title = tab.label, was = on ? await bookmarks.insert({ parentGuid: bookmarks.unfiledGuid, url, title }) : await commands.unstar(url);
      if (on) await readMarks(); // a second press right after the first must take it away, not add it once more
      tellMark({ id: Date.now(), url, title, on, was });
    },
    unstar: async (url) => {
      const found = [];
      await lazy.PlacesUtils.bookmarks.fetch({ url }, (b) => found.push(b));
      for (const b of found) await lazy.PlacesUtils.bookmarks.remove(b);
      await readMarks();
      return found;
    },
    // The list is read again only when they are really gone, otherwise the old ones would come back into it.
    forget: async ({ url, urls }) => { await lazy.PlacesUtils.history.remove(urls || url); pastGone(); },
    foldMark: (id) => { if (!unfolded.delete(id)) unfolded.add(id); velm.emit("overlay", "changed", "bookmarks"); },
    // Beside another bookmark or into a folder. In a folder the order goes down, without one the newest is above, so there "over" is the later place.
    moveMark: async ({ id, side, by }) => {
      const { bookmarks } = lazy.PlacesUtils, near = marks.find((m) => m.id == by), what = { guid: id, index: bookmarks.DEFAULT_INDEX, parentGuid: bookmarks.unfiledGuid };
      if (side == "into") what.parentGuid = by;
      else if (near) { what.parentGuid = near.parent; what.index = near.at + ((side == "under") == shelves.some((f) => f.id == near.parent) ? 1 : 0); }
      if (id != by) await bookmarks.update(what).catch((e) => console.error("velm: bookmark", e?.message));
      await readMarks();
    },
    nameMark: async ({ id, title }) => { await lazy.PlacesUtils.bookmarks.update({ guid: id, title: String(title).trim().slice(0, 300) }).catch((e) => console.error("velm: bookmark", e?.message)); await readMarks(); },
    newFolder: async () => {
      const { bookmarks } = lazy.PlacesUtils, made = await bookmarks.insert({ type: bookmarks.TYPE_FOLDER, parentGuid: bookmarks.unfiledGuid, title: say("Новая папка") });
      velm.emit("overlay", "madeFolder", made.guid);
      await readMarks();
    },
    // Only the folder goes: what was in it takes its place one level up.
    dropFolder: async (id) => {
      const { bookmarks } = lazy.PlacesUtils, folder = shelves.find((f) => f.id == id);
      if (!folder) return;
      const inside = (await rows("SELECT b.guid, p.guid AS parent FROM moz_bookmarks b JOIN moz_bookmarks p ON p.id = b.parent ORDER BY b.position")).filter((r) => r.getResultByName("parent") == id).map((r) => r.getResultByName("guid"));
      try { if (inside.length) await bookmarks.moveToFolder(inside, folder.parent, bookmarks.DEFAULT_INDEX); await bookmarks.remove(id, { preventRemovalOfNonEmptyFolders: true }); } catch (e) { console.error("velm: folder", e?.message); }
      await readMarks();
    },
    // hour, day or all; history, signs-in, pictures
    wipe: async ({ span, what }) => {
      const C = Ci.nsIClearDataService, from = span == "all" ? 0 : Date.now() - (span == "day" ? 864e5 : 36e5);
      if (what.includes("history")) {
        if (from) await lazy.PlacesUtils.history.removeVisitsByFilter({ beginDate: new Date(from), endDate: new Date() }); else await lazy.PlacesUtils.history.clear();
        forgetPlaces(); forgetClosed(from); pastGone();
      }
      const flags = (what.includes("signed") ? C.CLEAR_COOKIES_AND_SITE_DATA | C.CLEAR_AUTH_TOKENS | C.CLEAR_AUTH_CACHE : 0) | (what.includes("pictures") ? C.CLEAR_ALL_CACHES : 0);
      if (flags) await new Promise((done) => { if (from) Services.clearData.deleteDataInTimeRange(from * 1000, Date.now() * 1000, true, flags, done); else Services.clearData.deleteData(flags, done); });
      velm.emit("overlay", "wiped", what);
      if (what.includes("signed") && !isStart(gBrowser.selectedTab)) gBrowser.selectedBrowser.reload();
    },
    clearLoads: () => { for (const d of loads.list.filter((x) => x.stopped && !(x.canceled && x.hasPartialData))) commands.download({ id: entry(d).id, act: "remove" }); },
    clearHistory: async () => { await lazy.PlacesUtils.history.clear(); forgetPlaces(); forgetClosed(0); pastGone(); },
    clearSites: () => {
      const P = Services.prompt, sure = P.confirmEx(window, "Velm", say("Удалить cookie и данные всех сайтов?") + "\n" + say("Вы выйдете из аккаунтов на сайтах. История и закладки останутся."),
        P.BUTTON_POS_0 * P.BUTTON_TITLE_IS_STRING + P.BUTTON_POS_1 * P.BUTTON_TITLE_IS_STRING + P.BUTTON_POS_1_DEFAULT, say("Удалить"), say("Отмена"), null, null, {});
      if (sure != 0) return;
      const C = Ci.nsIClearDataService;
      forgetPlaces();
      Services.clearData.deleteData(C.CLEAR_COOKIES_AND_SITE_DATA | C.CLEAR_ALL_CACHES | C.CLEAR_AUTH_TOKENS | C.CLEAR_AUTH_CACHE, () => { closePopup(); gBrowser.selectedBrowser.reload(); });
    },
    passShow: async (id) => { velm.emit("overlay", "pass", { id, password: await lazy.VelmPasswords.password(window, id, say("Velm покажет сохранённый пароль")) }); },
    passCopy: async ({ id, what }) => {
      const text = what == "user" ? await lazy.VelmPasswords.user(id) : await lazy.VelmPasswords.password(window, id, say("Velm скопирует сохранённый пароль"));
      if (text == null) return;
      lazy.VelmPasswords.copy(window, text);
      velm.emit("overlay", "passCopied", { id, what });
    },
    cardShow: async (id) => { velm.emit("overlay", "pass", { id, password: await lazy.VelmForms.number(window, id, say("Velm покажет номер карты")).catch((e) => { console.error("velm: card", e?.message); return null; }) }); },
    cardCopy: async (id) => {
      const number = await lazy.VelmForms.number(window, id, say("Velm скопирует номер карты")).catch(() => null);
      if (!number) return;
      lazy.VelmPasswords.copy(window, number);
      velm.emit("overlay", "passCopied", { id, what: "password" });
    },
    formSave: async ({ kind, ...it }) => { velm.emit("overlay", "passSaved", await lazy.VelmForms.save(kind, it).catch((e) => { console.error("velm: form", e?.message); return "lost"; })); },
    formDrop: ({ kind, id }) => lazy.VelmForms.remove(kind, id).catch(console.error),
    passMake: () => velm.emit("overlay", "passMade", lazy.VelmPasswords.make()),
    passSave: async (it) => { velm.emit("overlay", "passSaved", await lazy.VelmPasswords.save(it).catch((e) => { console.error("velm: password", e?.message); return "site"; })); },
    copyState: async () => velm.emit("overlay", "copy", await lazy.VelmCopy.state()),
    copyOn: async (on) => { lazy.VelmCopy.set(on); await commands.copyState(); },
    copyLock: async (password) => {
      if (password && !(await lazy.VelmPasswords.sure(window, say("Velm добавит пароли в копию")))) return;
      await lazy.VelmCopy.lock(password);
      await commands.copyState();
    },
    copyNow: async () => {
      let how = "done";
      try { await lazy.VelmCopy.make(); } catch (e) { console.error("velm: copy", e?.message); how = "failed"; }
      velm.emit("overlay", "copyMade", how);
      await commands.copyState();
    },
    copyFolder: async () => { const { dir } = await lazy.VelmCopy.state(); if (await IOUtils.exists(dir)) new lazy.FileUtils.File(dir).launch(); },
    // The file is chosen once; the password for it may be asked after that.
    copyBack: async ({ password, without } = {}) => {
      if (password === undefined && !without) {
        const { dir } = await lazy.VelmCopy.state(), picker = Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
        picker.init(window.browsingContext, say("Вернуть из копии"), Ci.nsIFilePicker.modeOpen);
        picker.appendFilter("Velm", "*.json");
        if (await IOUtils.exists(dir)) picker.displayDirectory = new lazy.FileUtils.File(dir);
        velm.copyFile = await new Promise((done) => picker.open((result) => done(result == Ci.nsIFilePicker.returnOK ? picker.file.path : "")));
      }
      if (!velm.copyFile) return;
      velm.emit("overlay", "copyBack", await lazy.VelmCopy.bring(velm.copyFile, without ? null : password).catch((e) => { console.error("velm: copy", e?.message); return "file"; }));
    },
    passDrop: (id) => lazy.VelmPasswords.remove(id).catch(console.error),
    openFind, closeFind: () => closeFind(), seek, seekExact,
    tools, warm,
    copyPhrase: () => { if (phrase?.result) Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(phrase.result); },
    // Translates the page, or brings the original back.
    translate: () => {
      if (phrase) return translatePhrase();
      const tab = gBrowser.selectedTab, t = translation(tab);
      if (!t) return;
      more(tab).byHand = true;
      if (t.state == "busy" || t.state == "done") translatorOf(tab).restorePage(); else translate(tab);
      push();
    },
    tongue: ({ from, to }) => {
      if (phrase) { Object.assign(phrase, { from: from || phrase.from, to: to || phrase.to, result: "" }); return translatePhrase(); }
      const tab = gBrowser.selectedTab, it = more(tab), t = translation(tab);
      if (!t) return;
      Object.assign(it, { from: from || t.from, to: to || t.to, byHand: true });
      if ((t.state == "busy" || t.state == "done") && !sameLanguage(it.from, it.to)) translatorOf(tab).translate({ sourceLanguage: it.from, targetLanguage: it.to }, false).catch(console.error);
      push();
    },
    translateAlways: () => {
      const tab = gBrowser.selectedTab, t = translation(tab);
      if (!t?.from) return;
      Services.prefs.setStringPref(ALWAYS, (t.always ? always().filter((l) => l != t.from) : [...always(), t.from]).join(","));
      if (!t.always && (!t.state || t.state == "failed")) translate(tab);
    },
    private: () => { closePopup(); window.OpenBrowserWindow({ private: true }); },
    pip: () => { closePopup(); pip(); },
    timer: (seconds) => { closePopup(); timer.start(Number(seconds)); },
    live: ({ kind, ...what }) => liveActs[kind]?.(what),
    ownVoice: () => VelmVoice.toggle(window, VelmLang.current),
    renew: () => { if (VelmUpdate.state?.state == "ready") { closePopup(); VelmUpdate.restart(); } else VelmUpdate.look(true); },
    feedback: (what) => sendFeedback(what),
    snap,
    main: () => VelmHome.become(),
    tabMenu: ({ id, x, y }) => { const tab = tabOf(id); if (tab && !isLeaving(tab)) openTabMenu(tab, x, y); },
    imports: async () => {
      if (secret) return;
      const found = (sources = await lazy.VelmImport.find());
      velm.emit("overlay", "imports", found.map(({ name, count, person, number, opened }) => ({ name, count, person, number, opened })));
    },
    import: async ({ at, what }) => {
      const from = sources[at], added = {}, wrong = [];
      if (secret || !from || from.busy) return;
      from.busy = true;
      const part = async (kind, run) => { if (what.includes(kind) && from.count[kind]) try { added[kind] = await run(); } catch (error) { wrong.push(kind); console.error("velm: import", kind, error?.message); } };
      await part("marks", () => bringMarks(from.items));
      await part("signed", async () => lazy.VelmImport.addCookies(await from.cookies()));
      await part("passwords", async () => {
        const list = await from.passwords(async (again) => { const box = { value: "" }; return Services.prompt.promptPassword(window, "Firefox", VelmLang.say(again ? "Пароль не подошёл. Попробуйте ещё раз." : "Введите основной пароль Firefox, чтобы перенести сохранённые пароли."), box, null, {}) ? box.value : null; });
        if (!list) { wrong.push("passwords"); return 0; }
        return lazy.VelmImport.addPasswords(list);
      });
      await part("history", async () => lazy.VelmImport.addHistory(await from.history()));
      from.busy = false;
      velm.emit("overlay", "imported", { at, added, wrong });
    },
    wallpaper: async (path) => {
      path ||= await pickPicture();
      if (path) try { await takeWall(path); } catch (e) { console.error("velm: background", e); Services.prompt.alert(window, "Velm", say("Не получилось открыть картинку. Попробуйте другую.")); }
    },
    folder: async (path) => {
      path ||= await pickFolder();
      if (!path) return;
      // A folder one may not write to would only fail later, in the middle of a download.
      const probe = PathUtils.join(path, `velm-${Date.now()}.tmp`);
      try { await IOUtils.writeUTF8(probe, ""); await IOUtils.remove(probe); } catch { Services.prompt.alert(window, "Velm", say("В эту папку нельзя сохранять. Выберите другую.")); return; }
      Services.prefs.setStringPref(FOLDER, path);
      Services.prefs.setIntPref(KIND, 2);
    },
    openFolder: () => { if (folder) try { new lazy.FileUtils.File(folder).launch(); } catch (e) { console.error("velm: folder", e?.message); } },
    listenKey: (id) => { heardKey("off"); if (Object.hasOwn(ACTS, id)) { listening = id; heardKey("on"); } },
    // Back to the usual one, if nobody has taken it meanwhile; without a name all of them.
    usualKey: (id) => {
      heardKey("off");
      if (Object.hasOwn(ACTS, id)) { const now = keysNow(), who = Object.keys(now).find((k) => k != id && now[k] == ACTS[id]); if (who) keepKey(who, now[id] == ACTS[who] ? "" : now[id]); keepKey(id, ""); }
      else { Services.prefs.clearUserPref(OWN_KEYS); Services.prefs.clearUserPref(SNAP); ownKeys = null; }
      push();
    },
    folderOff: () => { Services.prefs.clearUserPref(KIND); Services.prefs.clearUserPref(FOLDER); },
    wallpaperOff: () => { Services.prefs.clearUserPref(WALL); for (const soft of [false, true]) IOUtils.remove(wallFile(soft), { ignoreAbsent: true }).catch(console.error); },
    preset,
    // The background for the small window in the settings.
    viewWall: async () => { let bytes = null; if (!secret && Services.prefs.getStringPref(WALL, "")) try { bytes = await IOUtils.read(wallFile(false)); } catch { /* it has just been taken away */ } velm.emit("overlay", "view", bytes); },
    quick: (name) => { const on = quick(); Services.prefs.setStringPref("velm.quick", QUICK.filter((n) => (n == name) != on.includes(n)).join(",")); },
    equal: (list) => {
      if (!Array.isArray(list) || list.length != 5 || !list.every((n) => Number.isInteger(n) && Math.abs(n) <= 12) || list.join() == equal().join()) return;
      if (list.some(Boolean)) Services.prefs.setStringPref(EQUAL, list.join()); else Services.prefs.clearUserPref(EQUAL);
      tellEqual();
      push();
    },
    dark: () => { closePopup(); set({ key: "dark", value: !get("dark") }); },
    extensions: () => { if (addons().length) openPopup("addons"); else commands.addonsPage(); },
    addonsPage: () => { closePopup(); window.BrowserAddonUI.openAddonsMgr("addons://list/extension"); },
    addon: (id) => runAddon(id),
    pinned: ({ id, right }) => runAddon(id, Math.round(right)),
    pinAddon: (id) => pinAddon(id),
    addonMenu: (at) => openAddonMenu(at),
    moreAddons: () => { closePopup(); commands.visit({ url: "https://addons.mozilla.org/firefox/extensions/", fresh: true }); },
    bell: () => { bellNow()?.reshow(); push(); },
    reader: () => {
      const tab = gBrowser.selectedTab;
      closePopup();
      if (isReading(tab) || tab.linkedBrowser.isArticle) tab.linkedBrowser.browsingContext.currentWindowGlobal.getActor("AboutReader").sendAsyncMessage("Reader:ToggleReaderMode", {});
    },
    leaveOpen: (browser) => { const tab = gBrowser.getTabForBrowser(browser); if (!tab) return; if (gBrowser.tabs.length > 1) gBrowser.removeTab(tab); else browser.fixupAndLoadURIString(velm.START, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() }); },
    // Takes a window or a banner off the page, and remembers it for this site.
    takeOff: () => { closePopup(); gBrowser.selectedBrowser.focus(); try { gBrowser.selectedBrowser.browsingContext.currentWindowGlobal.getActor("Velm").sendAsyncMessage("choose", say("Нажмите на то, что убрать. Esc — отмена")); } catch (e) { console.error("velm: pick", String(e)); } },
    putBack: async () => { const { selectedBrowser: b } = gBrowser; let host = ""; try { host = b.contentPrincipal.host; } catch { return; } await lazy.VelmHide.drop(host); closePopup(); b.reload(); },
    unallow: (id) => {
      const browser = gBrowser.selectedBrowser;
      if (["camera", "microphone", "screen"].includes(id.split("^")[0])) lazy.webrtcUI.clearPermissionsAndStopSharing([id.split("^")[0]], browser);
      lazy.SitePermissions.removeFromPrincipal(browser.contentPrincipal, id, browser);
      push();
    },
    forgetSite: async () => {
      const browser = gBrowser.selectedBrowser, { host } = browser.currentURI;
      keepPlace(hostOf(urlOf(gBrowser.selectedTab)), "");
      closePopup();
      let base = host;
      try { base = Services.eTLD.getBaseDomainFromHost(host); } catch { /* an address made of numbers */ }
      await lazy.SiteDataManager.remove(base);
      browser.reload();
    },
    licence: (name) => { closePopup(); openTab(name == "engine" ? "about:license" : velm.BASE + "licenses.txt"); focusPage(); }, // visit takes no pages of Velm itself
    download: ({ id, act }) => actOnLoad(Number(id), act),
    step: (by) => gBrowser.tabContainer.advanceSelectedTab(by > 0 ? 1 : -1, true),
    carry, drop,
    expand: () => { islandUntil = Date.now() + 2500; watch(); },
    island: ({ key, width, height }) => {
      if (key != islandKey || !(width > 0 && height > 0)) return;
      islandBox = { width: Math.ceil(width), height: Math.ceil(height) };
      placeIsland();
    },
    sunk: () => { if (!islandWanted()) { liveUntil = 0; placeIsland(); } },
    pick: (id) => {
      dropPicked();
      closePopup();
      const tab = tabOf(id);
      if (!tab) return;
      if (choosing() && canJoin(tab)) join(tab); else gBrowser.selectedTab = tab; // while a tab is being chosen, any click on a tab is the choice
    },
    "pick-pane": (id) => { closePopup(); const tab = tabOf(id); if (tab) gBrowser.selectedTab = tab; },
    join: (id) => { closePopup(); join(tabOf(id)); },
    pair: ({ id, first }) => { closePopup(); ghost?.hidePopup(); const tab = tabOf(id); if (tab) pair(gBrowser.selectedTab, tab, first); },
    unchoose: () => { const empty = choosing(); if (empty) part(empty, true); },
    swap: () => {
      closePopup();
      flush();
      const { splitview } = gBrowser.selectedTab;
      if (!splitview || choosing()) return;
      const pages = splitview.tabs.map(panelOf), was = pages.map((p) => p.getBoundingClientRect().x);
      seams.set(splitview, 1 - seamNow());
      splitview.reverseTabs();
      putSeam();
      velm.emit("main", "pairing", { swap: true });
      if (get("motion") && !quiet.matches) pages.forEach((p, i) => velm.steady(window, p.animate([{ transform: `translateX(${was[i] - p.getBoundingClientRect().x}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,.9,.3,1)" })));
      pushNow();
    },
    seam: ({ pages = [], share, soft, settle, done }) => {
      for (const { id, clip, shift } of pages) {
        const panel = cut(tabOf(id), clip);
        if (!panel) continue;
        if (shift !== undefined) panel.style.transform = shift;
        if (soft) { panel.setAttribute("velm-soft", ""); if (settle === false) panel.setAttribute("velm-quick", ""); }
        if (settle) { panel.removeAttribute("velm-wide"); showLaid(tabOf(id)); }
      }
      if (!done) return;
      const { splitview } = gBrowser.selectedTab;
      if (splitview && share > 0.1 && share < 0.9) seams.set(splitview, share);
      putSeam();
      for (const panel of gBrowser.tabpanels.children) { panel.removeAttribute("velm-wide"); if (panel.hasAttribute("velm-seam")) panel.style.clipPath = panel.style.transform = ""; }
      const run = seamRun;
      Promise.all(panesOf(gBrowser.selectedTab).map(laid)).then(() => { if (run == seamRun) calm(); });
      if (share) pushNow();
    },
    close: (id) => { const tab = tabOf(id); if (tab && !isLeaving(tab)) shut(tab); },
    // One empty tab is enough: if there is one already, it is shown, and in front of it the search opens.
    new: () => {
      const tab = gBrowser.selectedTab, empty = isStart(tab) ? tab : all().find((t) => isStart(t) && !t.splitview && !t.pinned);
      if (empty == tab && popup?.kind == "palette") return;
      closePopup();
      if (!empty) openTab(); else if (empty == tab) editAddress(); else gBrowser.selectedTab = empty;
    },
    go: (text) => { closePopup(); go(text); focusPage(); },
    // The tab begins with the site itself: an empty one turned into it at once confuses the engine, which is still busy with showing it.
    goNew: (text) => {
      closePopup();
      text = String(text).trim().slice(0, 4000);
      const inner = /^(about|view-source|moz-extension|file):\S+$/i.test(text) && !/^about:(newtab|home)$/i.test(text), target = !inner && VelmAddress.parseAddress(text, get("engine"));
      if (inner) openTab(text); else if (target) openTab(target.url, { schemeless: target.upgraded }); else openTab();
      focusPage();
    },
    back: () => { if (gBrowser.canGoBack) gBrowser.goBack(); },
    forward: () => { if (gBrowser.canGoForward) gBrowser.goForward(); },
    reload: () => { closePopup(); gBrowser.selectedBrowser.reload(); },
    stop: () => { gBrowser.selectedBrowser.stop(); push(); },
    // Outside the list the carried tab hangs on the cursor, also over other windows.
    ghost: (what) => {
      if (!what) { ghost?.hidePopup(); return; }
      if (!ghost) {
        ghost = document.createXULElement("panel");
        ghost.id = "velm-ghost";
        for (const [name, value] of [["noautofocus", "true"], ["noautohide", "true"], ["level", "top"], ["mousethrough", "always"], ["animate", "false"]]) ghost.setAttribute(name, value);
        const box = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
        box.append(document.createElementNS("http://www.w3.org/1999/xhtml", "i"), document.createElementNS("http://www.w3.org/1999/xhtml", "span"));
        ghost.append(box);
        document.getElementById("mainPopupSet").append(ghost);
      }
      const x = Math.round(what.x + 10), y = Math.round(what.y + 8), [box] = ghost.children;
      box.lastChild.textContent = what.title;
      box.firstChild.style.background = what.color;
      if (ghost.state == "closed") ghost.openPopupAtScreen(x, y, false); else ghost.moveTo(x, y);
    },
    // A tab was carried: to another place in the list, into another window of Velm or into a new one.
    // "next" and "prev" are its new neighbours in the list, each a tab or the head of a group; "group" is where it lies now.
    moveTab: ({ id, next, prev, group, away, x, y }) => {
      const tab = tabOf(id), what = tab?.splitview || tab;
      if (!tab || isLeaving(tab)) return;
      if (!away) {
        const it = (k) => k && (k.group ? groupOf(k.group) : tabOf(k.id)), after = it(next), before = it(prev), into = group && !tab.pinned ? groupOf(group) : null;
        if (tab.splitview && [after, before].some((t) => t?.splitview == tab.splitview)) return;
        if (into) {
          if (after?.group == into) gBrowser.moveTabBefore(what, whole(after)); else if (before?.group == into) gBrowser.moveTabAfter(what, whole(before)); else gBrowser.moveTabToExistingGroup(tab, into);
        } else if (after) gBrowser.moveTabBefore(what, after.group || whole(after)); else if (before) gBrowser.moveTabAfter(what, before.group || whole(before));
        if (withPicked(tab).length > 1) { gather(tab, pickedNow()); dropPicked(); }
        return pushNow();
      }
      dropPicked();
      closePopup();
      setTimeout(() => ghost?.hidePopup(), 450); // the new window is coming up under it
      const under = [...Services.wm.getEnumerator("navigator:browser")].find((w) => w != window && w.velm?.started && !w.velm.single && w.windowState != w.STATE_MINIMIZED && x >= w.screenX && x < w.screenX + w.outerWidth && y >= w.screenY && y < w.screenY + w.outerHeight);
      if (under && lazy.PrivateBrowsingUtils.isWindowPrivate(under) == secret && !tab.splitview) { under.gBrowser.adoptTab(tab, { tabIndex: under.velm.placeAt(x, y), selectTab: true }); under.focus(); return; }
      pullOut(tab, x, y);
    },
    moveGroup: ({ id, next, prev }) => {
      const group = groupOf(id), it = (k) => k && (k.group ? groupOf(k.group) : tabOf(k.id)), after = it(next), before = it(prev);
      if (!group) return;
      if (after) gBrowser.moveTabBefore(group, after.group || whole(after)); else if (before) gBrowser.moveTabAfter(group, before.group || whole(before));
      pushNow();
    },
    split: () => { closePopup(); split(); },
    sleepOthers: () => { closePopup(); return sleepOthers().catch(console.error); },
    reopen: () => { closePopup(); window.undoCloseTab?.(); if (!window.undoCloseTab) ChromeUtils.importESModule("moz-src:///browser/components/sessionstore/SessionWindowUI.sys.mjs").SessionWindowUI.undoCloseTab(window); },
    // A closed tab comes back by its number: the list may have changed since it was shown.
    reopenOne: (id) => { closePopup(); lazy.SessionStore.undoCloseById(Number(id), secret, window); },
    copyAnswer: (text) => { closePopup(); velm.copy(String(text).slice(0, 200)); tellSaid("Скопировано", String(text)); focusPage(); },
    ownEngine: (it) => {
      const own = it && VelmAddress.ownFrom(it);
      if (it && !own) return;
      if (own) Services.prefs.setStringPref(OWN_ENGINE, JSON.stringify(own)); else { if (get("engine") == "own") set({ key: "engine", value: "google" }); Services.prefs.clearUserPref(OWN_ENGINE); }
      if (own) set({ key: "engine", value: "own" }); else push();
    },
    shield: () => set({ key: "shield", value: !get("shield") }),
    // The width of the tabs at the side. While the edge is moving, the page is only shown narrower or wider, soft: it is laid out anew once, at the end.
    edge: ({ at, done, width, narrow }) => {
      const root = document.documentElement, box = document.getElementById("browser");
      if (!(at >= 0 && at < 2000)) return;
      if (!done) {
        edgeRun++;
        if (!root.hasAttribute("velm-edging")) { root.setAttribute("velm-edging", ""); pageWidth = box.clientWidth; }
        const by = at - sideAt;
        // It slides along with the edge. To fill a wider place it is stretched in a few steps, not in every frame: a new scale means a new blur, and frames came late.
        const wide = by < 0 ? Math.ceil((pageWidth - by) / pageWidth / 0.04) * 0.04 : 1;
        box.style.transform = `translateX(${by}px) scaleX(${wide})`;
        box.style.clipPath = `inset(0 ${pageWidth - (pageWidth - by) / wide}px 0 0 round 14px)`;
        return;
      }
      sideAt = at;
      root.style.setProperty("--velm-side", at + "px");
      box.style.transform = box.style.clipPath = "";
      if (width) Services.prefs.setIntPref("velm.side.width", Math.round(width));
      if (typeof narrow == "boolean") Services.prefs.setBoolPref("velm.side.narrow", narrow);
      // The blur goes as soon as the pages themselves say that they are drawn with their new width.
      const run = ++edgeRun, tab = gBrowser.selectedTab;
      Promise.all([new Promise((soon) => requestAnimationFrame(soon)), ...(tab.splitview?.tabs ?? [tab]).map(laid)]).then(() => { if (run == edgeRun) root.removeAttribute("velm-edging"); });
    },
    fold: () => { if (get("layout") == "side" && !velm.single) { closePopup(); set({ key: "narrow", value: !get("narrow") }); } },
    // The card with the name of the tab under the cursor and a picture of its page, beside it.
    hint: async (what) => {
      if (!parts.side) { if (!what || velm.single) return; addPart("side"); }
      const turn = ++hintTurn;
      if (what && !parts.side.ready) { for (let i = 0; i < 40 && !parts.side.ready; i++) await new Promise((done) => setTimeout(done, 50)); if (turn != hintTurn) return; }
      const { side } = parts; // only now: the page of the layer has put its own in the place of the first one
      if (!side.ready) return;
      if (!what) return velm.emit("side", "hint", null);
      if (popup || carrying || get("layout") == "none") return;
      const tab = what.id && tabOf(what.id), pic = !!tab && canLook(tab);
      side.el.style.width = Math.min(window.innerWidth, what.x + 330) + "px";
      side.el.toggleAttribute("hint", true);
      velm.emit("side", "hint", { ...what, pic, src: pic ? more(tab).look?.src : "" });
      if (!pic) return;
      const src = await lookOf(tab);
      if (turn == hintTurn) velm.emit("side", "look", { id: what.id, src });
    },
    hinted: () => parts.side?.el.removeAttribute("hint"),
    layout: (name) => { closePopup(); set({ key: "layout", value: name }); },
    address: editAddress,
    // The shield for the site in front only. Some sites do not work without their ads.
    shieldHere: () => {
      const { ContentBlockingAllowList: L } = lazy, browser = gBrowser.selectedBrowser;
      if (!L.canHandle(browser)) return;
      if (L.includes(browser)) L.remove(browser); else L.add(browser);
      browser.reload();
      push();
    },
    voiceSoon() {},
    voice: () => {
      if (!voice.able) return;
      const opening = popup?.kind != "palette";
      if (opening) editAddress();
      if (VelmVoice.own) {
        if (VelmVoice.listening && !opening) return VelmVoice.stop();
        VelmVoice.listen(window, VelmLang.current, (what) => velm.emit("overlay", "spoken", what));
        return;
      }
      setTimeout(() => { if (popup?.kind == "palette" && document.hasFocus()) voice.press(); }, opening ? 300 : 30);
    },
    popup: (kind) => { const [name, text] = String(kind).split(":"); if (POPUPS.includes(name)) openPopup(name, text); },
    closePopup,
    color: ({ id, color }) => {
      const tab = tabOf(id);
      if (tab && /^#[0-9a-f]{6}$/.test(color)) { colors.set(hostOf(urlOf(tab)), color); push(); }
    },
    // The colour of the glass, for the panels the engine draws itself.
    tint: ({ h, s, own }) => {
      const { style } = document.documentElement;
      style.setProperty("--velm-h", h);
      style.setProperty("--velm-s", s);
      document.documentElement.toggleAttribute("velm-own", own);
    },
    minimize: () => window.minimize(),
    maximize: () => (window.windowState == window.STATE_MAXIMIZED ? window.restore() : window.maximize()),
    quit: () => window.BrowserCommands.tryToCloseWindow(),
  };

  const NOT_IN_MENU = /^(context-(openlinkincontainertab|openlinkinusercontext-menu|openlink|openlinksmartwindow|previewlink|bookmarklink|stripOnShareLink|sendlinktodevice|sep-sendlinktodevice|media-(hide|show)controls|viewvideo|video-saveimage|send(image|video|audio)|imagetext|viewimage(info|desc)|visual-search|sep-setbackground|setDesktopBackground|copy(-clean)?-link-to-highlight|remove-highlight|sep-highlights|take-screenshot|use-mini-window|sep-screenshots|add-engine|searchselect-private|turn-on-highlight-menu|ask-chat|create-aitab|viewpartialsource-selection|viewsource|inspect-a11y|sep-sendpagetodevice|sendpagetodevice|media-eme-separator|media-eme-learnmore|sep-bidi|bidi-.*)|use-relay-mask|manage-saved-logins|frame|frame-sep)$/;

  // ---- keys. Physical ones (code), so that they work in the Russian layout too.
  let panels = "side"; // what F10 brings back
  function togglePanels() {
    const layout = get("layout");
    if (layout != "none") panels = layout;
    commands.layout(layout == "none" ? panels : "none");
  }
  // The keys of Velm. Any of them can be changed: "F8", "Ctrl+Alt+KeyS". The one of the snapshot is kept under its first name.
  const SNAP = "velm.snap.key", OWN_KEYS = "velm.keys", CHORD = /^(Ctrl\+)?(Alt\+)?(Shift\+)?(Key[A-Z]|Digit\d|F\d+|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Comma|Period|Slash|Space|Insert|Pause|ScrollLock)$/;
  const ACTS = {
    search: "Ctrl+KeyK", address: "Ctrl+KeyL", voice: "Ctrl+Shift+Space", find: "Ctrl+KeyF", new: "Ctrl+KeyT", close: "Ctrl+KeyW", reopen: "Ctrl+Shift+KeyT", private: "Ctrl+Shift+KeyN", reload: "Ctrl+KeyR", star: "Ctrl+KeyD", later: "Ctrl+Shift+KeyD", snap: "F8", pip: "Ctrl+Shift+KeyP",
    panels: "F10", fold: "Ctrl+F10", split: "Ctrl+Backslash", bookmarks: "Ctrl+Shift+KeyO", history: "Ctrl+KeyH", downloads: "Ctrl+KeyJ", settings: "Ctrl+Comma", keys: "F1", tools: "F12",
  };
  let ownKeys = null; // read once, and again when it changes
  function keysNow() {
    if (ownKeys) return ownKeys;
    let kept = {};
    try { kept = JSON.parse(Services.prefs.getStringPref(OWN_KEYS, "{}")) || {}; } catch { /* spoiled: the usual ones */ }
    kept.snap = Services.prefs.getStringPref(SNAP, "");
    return (ownKeys = Object.fromEntries(Object.entries(ACTS).map(([id, usual]) => [id, CHORD.test(kept[id]) ? kept[id] : usual])));
  }
  function keepKey(id, chord) {
    if (id == "snap") { if (chord && chord != ACTS.snap) Services.prefs.setStringPref(SNAP, chord); else Services.prefs.clearUserPref(SNAP); }
    else {
      const now = { ...keysNow() };
      if (chord) now[id] = chord; else now[id] = ACTS[id];
      delete now.snap;
      const own = Object.entries(now).filter(([k, c]) => c != ACTS[k]);
      if (own.length) Services.prefs.setStringPref(OWN_KEYS, JSON.stringify(Object.fromEntries(own))); else Services.prefs.clearUserPref(OWN_KEYS);
    }
    ownKeys = null;
  }
  const chordOf = (e) => [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.code].filter(Boolean).join("+");
  const setOf = ({ ctrlKey: ctrl, altKey: alt, shiftKey: shift }) => KEYS[ctrl && !alt ? (shift ? "ctrlShift" : "ctrl") : alt && !ctrl && !shift ? "alt" : !ctrl && !alt ? (shift ? "shift" : "plain") : ""];
  // What a usual shortcut does, whoever asks for it now.
  const runOf = (id) => { if (id == "snap") return () => openPopup("snap"); const [code, ...how] = ACTS[id].split("+").reverse(); return setOf({ ctrlKey: how.includes("Ctrl"), altKey: how.includes("Alt"), shiftKey: how.includes("Shift") })[code]; };
  // Taken by Velm, by the engine (its own list of keys, extensions are there too), by every text field or by Windows.
  function takenKey(e, id) {
    const chord = chordOf(e), now = keysNow(), usual = Object.keys(ACTS).find((k) => ACTS[k] == chord);
    if (/^(Ctrl\+(Key[ACVXYZ]|Insert|Digit\d)|Ctrl\+Shift\+Key[VZ]|Shift\+Insert|Alt\+F4)$/.test(chord) || Object.keys(now).some((k) => k != id && now[k] == chord)) return true;
    if (usual) return false; // left by the one who had it
    if (setOf(e)?.[e.code]) return true;
    return [...document.querySelectorAll("key")].some((k) => {
      const how = k.getAttribute("modifiers") || "", code = k.getAttribute("keycode"), key = k.getAttribute("key")?.toLowerCase();
      if (k.id == "key_screenshot" || k.getAttribute("disabled") == "true" || /accel|control/.test(how) != e.ctrlKey || how.includes("alt") != e.altKey || how.includes("shift") != e.shiftKey) return false;
      return code ? code == "VK_" + e.code.toUpperCase() : !!key && (key == e.key.toLowerCase() || "key" + key == e.code.toLowerCase());
    });
  }
  let listening = "";
  const heardKey = (how, name = "") => { const id = listening; if (how == "done" || how == "off") listening = ""; if (id) velm.emit("overlay", "heardKey", { id, how, name }); };
  function hearKey(e) {
    if (e.code == "Tab") return heardKey("off"); // on to the next button, as always
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat || /^(Control|Shift|Alt|Meta|OS)/.test(e.code)) return;
    if (e.code == "Escape") return heardKey("off");
    const name = chordOf(e), plain = !e.ctrlKey && !e.altKey && !/^F\d+$/.test(e.code);
    if (plain || e.getModifierState("AltGraph")) return heardKey("plain");
    if (e.metaKey || !CHORD.test(name) || takenKey(e, listening)) return heardKey("taken", name);
    keepKey(listening, name);
    push();
    heardKey("done", name);
  }
  const KEYS = {
    ctrl: {
      F10: () => commands.fold(),
      Backslash: () => commands.split(), KeyF: openFind, KeyG: () => { if (finding) seek({ text: finding.text }); else openFind(); }, KeyD: commands.star, KeyH: () => openPopup("library", "history"), KeyJ: () => openPopup("library", "downloads"), Comma: () => openPopup("library", "settings"),
      KeyK: () => openPopup("palette"), KeyL: editAddress, KeyT: commands.new, KeyW: () => { const empty = choosing(); if (empty) part(empty, true); else shut(gBrowser.selectedTab); }, Tab: () => commands.step(1), KeyR: () => gBrowser.selectedBrowser.reload(),
    },
    ctrlShift: { Space: commands.voice, KeyD: () => commands.later(), KeyO: () => openPopup("library", "bookmarks"), KeyN: commands.private, KeyP: commands.pip, KeyG: () => { if (finding) seek({ text: finding.text, by: -1 }); }, KeyT: commands.reopen, Tab: () => commands.step(-1) },
    alt: { KeyD: editAddress },
    plain: { F1: () => { popup = null; openPopup("library", "keys"); }, F3: () => { if (finding) seek({ text: finding.text }); else openFind(); }, F6: editAddress, F10: togglePanels, F12: tools },
    shift: { F3: () => { if (finding) seek({ text: finding.text, by: -1 }); else openFind(); } },
  };
  // Shortcuts of the engine which lead to its hidden sidebar or its own windows. A site still gets them first: Ctrl+B and Ctrl+I are bold and italic in editors.
  const ENGINE_KEYS = {
    viewBookmarksSidebarKb: () => openPopup("library", "bookmarks"), viewBookmarksToolbarKb: () => openPopup("library", "bookmarks"), showAllHistoryKb: () => openPopup("library", "history"),
    key_screenshot: () => {}, key_viewInfo: () => openPopup("guard"), key_search: () => openPopup("palette"), key_search2: () => openPopup("palette"), key_searchTabs: () => openPopup("tabs"),
    viewGenaiChatSidebarKb: () => {}, viewOpenTabsSidebarKb: () => {}, toggleSidebarKb: () => {},
  };
  function engineKeys() {
    for (const [id, run] of Object.entries(ENGINE_KEYS)) {
      const key = document.getElementById(id);
      if (!key) continue;
      key.removeAttribute("command");
      key.addEventListener("command", (event) => { event.preventDefault(); event.stopImmediatePropagation(); run(); }, true);
    }
  }
  // Many extensions (uBlock Origin, Bitwarden) ask for a place on the toolbar of Firefox, which nobody sees here: all of them go into the panel of extensions.
  function gatherExtensions() {
    const ui = window.CustomizableUI, moved = new Set();
    const gather = (id) => {
      if (!ui.isWebExtensionWidget(id) || moved.has(id)) return;
      moved.add(id);
      setTimeout(() => { // the engine is still busy with it
        moved.delete(id);
        const area = ui.getPlacementOfWidget(id)?.area;
        if (area && area != ui.AREA_ADDONS) ui.addWidgetToArea(id, ui.AREA_ADDONS);
        for (const policy of addons()) { const it = window.gUnifiedExtensions.browserActionFor(policy); if (it) ownWindows(it); }
        push();
      });
    };
    const listener = { onWidgetAdded: gather, onWidgetAfterCreation: gather, onWidgetDestroyed: () => setTimeout(push, 300) };
    ui.addListener(listener);
    window.addEventListener("unload", () => ui.removeListener(listener), { once: true });
    for (const area of ui.areas) for (const id of ui.getWidgetIdsInArea(area)) gather(id);
    // Whoever in the engine asks for its list gets ours.
    window.gUnifiedExtensions.togglePanel = window.gUnifiedExtensions.openPanel = async () => commands.extensions();
  }
  // The words of the clipboard, in one line as in any address field.
  velm.copied = () => {
    const box = Cc["@mozilla.org/widget/transferable;1"].createInstance(Ci.nsITransferable), out = {};
    box.init(null);
    box.addDataFlavor("text/plain");
    try {
      Services.clipboard.getData(box, Ci.nsIClipboard.kGlobalClipboard);
      box.getTransferData("text/plain", out);
      return out.value.QueryInterface(Ci.nsISupportsString).data;
    } catch { return ""; } // empty, or a picture
  };
  function onKey(event) {
    if (carrying && event.code == "Escape") { event.preventDefault(); event.stopImmediatePropagation(); velm.emit("island", "dropped"); return drop(false); }
    if (listening && popup?.kind == "library") return hearKey(event);
    if (event.code == "Tab" && event.ctrlKey && !event.altKey && !event.metaKey && !document.fullscreenElement && !choosing()) { event.preventDefault(); event.stopImmediatePropagation(); return flipBy(event.shiftKey ? -1 : 1); }
    if (flip && event.code == "Escape") { event.preventDefault(); event.stopImmediatePropagation(); return flipEnd(false); }
    listening = "";
    if (event.defaultPrevented || event.isReplyEventFromRemoteContent || event.getModifierState("AltGraph") || event.metaKey || document.fullscreenElement) return;
    const { ctrlKey: ctrl, shiftKey: shift, altKey: alt, code } = event;
    let run = setOf(event)?.[code];
    const chord = chordOf(event), now = keysNow(), mine = Object.keys(now).find((id) => now[id] == chord);
    if (mine && mine != "snap") run = runOf(mine);
    else if (run && Object.values(ACTS).includes(chord)) run = () => {}; // it was given another key, and the engine must not do its own instead
    // In the tools for developers F8 goes on from a stop.
    if (mine == "snap" && !isStart(gBrowser.selectedTab) && !document.activeElement?.className.includes?.("devtools")) run = () => openPopup("snap");
    if (code == "Escape" && !ctrl && !alt) run = popup ? () => parts.overlay.win.velmEscape?.() || closePopup() : finding ? () => closeFind() : isChoosing(gBrowser.selectedTab) ? commands.unchoose : bunch.size ? dropPicked : null;
    // On a new tab one can just start typing.
    if (!run && !popup && !naming && !finding && !ctrl && !alt && event.key.length == 1 && event.key != " " && isStart(gBrowser.selectedTab) && !panelOpen()) run = () => openPopup("palette", "", event.key);
    // The same with what was copied.
    if (!run && !popup && !naming && !finding && !alt && isStart(gBrowser.selectedTab) && !panelOpen() && (ctrl ? code == "KeyV" : shift && code == "Insert")) {
      const text = velm.copied().replace(/\s+/g, " ").trim().slice(0, 4000);
      if (text) run = () => openPopup("palette", "", text);
    }
    if (!run) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat || code == "Tab") run();
  }
  const panelOpen = () => !!document.querySelector("panel[panelopen], menupopup[open]");

  // ---- the island and the window buttons
  let islandBox = null, lastBox = null, roomy = { w: 0, h: 0 }, islandKey = "", islandUntil = 0, cornerUntil = 0, near = false, cornerOn = false, watching = 0, placed = "", cursor = null, dwell = 0;
  // The island is small and grows only under the cursor: not from scrolling, a new page or an opened card.
  // ---- the place of the island. By itself it stands over the bar at the bottom of a site; carried to another place with the mouse, it is remembered for that site.
  const PLACES = "velm.island.places", KNOWN = /^(-1|0|1)(up|down)$/;
  let places = null, moved = null, islandAt = { x: 0, up: false, lift: 0 }, barClock = 0, barSoon = 0;
  const readPlaces = () => { if (!places) { let kept = {}; try { kept = JSON.parse(Services.prefs.getStringPref(PLACES, "{}")); } catch { /* spoiled: as if nothing was moved */ } places = new Map(Object.entries(kept).filter(([, p]) => KNOWN.test(p))); } return places; };
  function keepPlace(host, place) {
    readPlaces().delete(host);
    if (place) places.set(host, place);
    if (!secret) Services.prefs.setStringPref(PLACES, JSON.stringify(Object.fromEntries([...places].slice(-300))));
  }
  // The closed tabs and windows tell where one has been too.
  function forgetClosed(from) {
    const S = lazy.SessionStore;
    try {
      for (const w of Services.wm.getEnumerator("navigator:browser")) { if (w.closed) continue; for (const g of S.getClosedTabGroups({ sourceWindow: w, closedTabsFromAllWindows: false, closedTabsFromClosedWindows: false })) if (g.closedAt >= from) S.forgetClosedTabGroup(w, g.id); for (const t of S.getClosedTabDataForWindow(w)) if (t.closedAt >= from) S.forgetClosedTabById(t.closedId, w); }
      const shut = S.getClosedWindowData(); for (let i = shut.length - 1; i >= 0; i--) if (shut[i].closedAt >= from) S.forgetClosedWindow(i);
    } catch (e) { console.error("velm: closed tabs", e?.message); }
  }
  const forgetPlaces = () => { places = null; Services.prefs.clearUserPref(PLACES); Services.prefs.clearUserPref(FLOATS); floated.clear(); push(); }; // it is a list of visited sites too: it goes with the history
  if (!window.velmPlacesSeen) { window.velmPlacesSeen = true; const seen = { observe: () => { if (!secret) places = null; } }; Services.prefs.addObserver(PLACES, seen); window.addEventListener("unload", () => Services.prefs.removeObserver(PLACES, seen), { once: true }); } // another window has moved it
  const ground = (tab) => more(panesOf(tab)[0]); // two screens have one island, so also one memory of bars
  function islandPlace() {
    const tab = gBrowser.selectedTab, none = get("layout") == "none", host = hostOf(urlOf(tab)), own = none && host && KNOWN.exec(readPlaces().get(host) || "");
    const x = own ? Number(own[1]) : 0, up = own?.[2] == "up", bar = panesOf(tab).every(isStart) ? 0 : ground(tab).bars?.[x] || 0;
    return { x, up, lift: up ? 0 : Math.max(0, bar - 10) };
  }
  // Where the middle of the island is in the window for each of the three places in a row.
  const middleOf = (x, up) => (x < 0 ? 91 : x > 0 ? window.innerWidth - 91 - (up ? 118 : 0) : window.innerWidth / 2);
  async function measureBars(tab, spots) {
    const found = {};
    for (const x of spots) found[x] = 0;
    await Promise.all(panesOf(tab).map(async (pane) => {
      const browser = pane.linkedBrowser, actor = /^https?:/.test(urlOf(pane)) && browser?.browsingContext?.currentWindowGlobal?.getActor("Velm");
      if (!actor) return;
      const r = browser.getBoundingClientRect(), zoom = browser.fullZoom || 1, here = spots.filter((x) => middleOf(x) > r.left - 70 && middleOf(x) < r.right + 70); // on two screens it stands over both
      const heights = here.length ? await actor.sendQuery("bars", here.map((x) => (middleOf(x) - r.left) / zoom)) : [];
      here.forEach((x, i) => { if (heights[i] > 0) found[x] = Math.max(found[x], window.innerHeight - r.bottom + heights[i] * zoom); });
    }));
    return found;
  }
  // A few points of the page are asked, and only while the island is over it and somebody is here.
  async function checkBars(why = "") {
    clearTimeout(barClock);
    const tab = gBrowser.selectedTab;
    if (window.closed || !velm.started || !islandWanted() || carrying) return;
    barClock = setTimeout(checkBars, 3000, "clock");
    if (panesOf(tab).every(isStart) || popup || document.hidden || why == "clock" && (Services.focus.activeWindow != window || idleFor() > 60000)) return;
    const found = await measureBars(tab, [islandPlace().x]).catch(() => null), it = ground(tab);
    if (!found || window.closed || tab != gBrowser.selectedTab || carrying) return;
    const [[x, high]] = Object.entries(found), was = it.bars?.[x] || 0;
    if (Math.abs(high - was) < 2) { it.bars ||= found; return; }
    // Up at once; down only when it is still so a moment later: some sites draw their bar anew.
    if (high < was && why != "sure") { clearTimeout(barClock); barClock = setTimeout(checkBars, 450, "sure"); return; }
    it.bars = { ...it.bars, ...found };
    push();
  }
  const idleFor = () => { try { return Cc["@mozilla.org/widget/useridleservice;1"].getService(Ci.nsIUserIdleService).idleTime; } catch { return 0; } };
  function barsSoon(after = 300) { clearTimeout(barSoon); barSoon = setTimeout(checkBars, after); }
  // The capsule as it is seen in the window.
  function capsule() {
    const el = parts.island.win?.document.querySelector(".island"), f = parts.island.el.getBoundingClientRect(), r = el && !el.hidden && el.getBoundingClientRect();
    return r?.width ? { x: f.x + r.x + r.width / 2, y: f.y + r.y + r.height / 2, w: r.width, h: r.height } : { x: f.x + f.width / 2, y: f.bottom - 34, w: 0, h: 0 };
  }
  let hopping = null, carrying = null, restUntil = 0;
  // From where it was seen to its new place.
  function hop(was) {
    const { el } = parts.island;
    hopping?.cancel();
    hopping = null;
    el.style.transform = "";
    if (!get("motion") || quiet.matches) return;
    const now = capsule(), dx = was.x - now.x, dy = was.y - now.y;
    if (Math.hypot(dx, dy) < 2) return;
    hopping = velm.steady(window, el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 520, easing: getComputedStyle(document.documentElement).getPropertyValue("--velm-spring") }));
    hopping.onfinish = () => { hopping = null; };
  }
  // Carried by the mouse: the frame follows the cursor, six places are shown, the nearest one takes it.
  const slotBox = (slot) => ({ x: middleOf(slot.x, slot.up), y: slot.up ? 34 : window.innerHeight - 34 - Math.max(0, (carrying.bars[slot.x] || 0) - 10) });
  function placeSlots() {
    for (const slot of carrying.slots) { const { x, y } = slotBox(slot); slot.el.style.translate = `${x - 75}px ${y - 17}px`; }
  }
  function carry({ x, y }) {
    const host = hostOf(urlOf(gBrowser.selectedTab));
    if (get("layout") != "none" || !host || isStart(gBrowser.selectedTab) || finding) return;
    if (!carrying) {
      const box = document.createElementNS(HTML, "div"), was = capsule();
      box.id = "velm-slots";
      carrying = { host, tab: gBrowser.selectedTab, from: { x, y }, was, bars: { ...ground(gBrowser.selectedTab).bars }, box, slots: [] };
      hopping?.cancel();
      hopping = null;
      for (const up of [true, false]) for (const at of [-1, 0, 1]) { const el = document.createElementNS(HTML, "i"); box.append(el); carrying.slots.push({ x: at, up, el }); }
      placeSlots();
      document.body.append(box);
      box.getBoundingClientRect();
      box.toggleAttribute("shown", true);
      const mine = carrying;
      measureBars(mine.tab, [-1, 0, 1]).then((bars) => { if (carrying == mine) { mine.bars = bars; ground(mine.tab).bars = bars; placeSlots(); } }).catch(() => {});
      // In the hand it is small and grows from its own middle, wherever it was taken from.
      islandAt = { x: 0, up: false, lift: 0 };
      pushNow();
      const now = capsule();
      carrying.shift = { x: was.x - now.x, y: was.y - now.y };
      carrying.hold = { x: x - window.mozInnerScreenX - was.x, y: y - window.mozInnerScreenY - was.y };
    }
    // It was large and is small now: over the first steps its middle comes under the cursor.
    const { from, was, shift, hold } = carrying, k = Math.min(1, Math.hypot(x - from.x, y - from.y) / 60), dx = x - from.x + hold.x * k, dy = y - from.y + hold.y * k, cx = was.x + dx, cy = was.y + dy;
    parts.island.el.style.transform = `translate(${dx + shift.x}px,${dy + shift.y}px)`;
    let best = null, least = 1 / 0;
    for (const slot of carrying.slots) { const b = slotBox(slot), d = Math.hypot(b.x - cx, b.y - cy); if (d < least) { least = d; best = slot; } }
    if (carrying.at != best) { carrying.at?.el.removeAttribute("at"); best.el.setAttribute("at", ""); carrying.at = best; }
  }
  function drop(kept) {
    if (!carrying) return;
    const { box, at, host, tab } = carrying, was = capsule();
    carrying = null;
    box.removeAttribute("shown");
    setTimeout(() => box.remove(), 220);
    if (kept && at && tab == gBrowser.selectedTab) keepPlace(host, at.x || at.up ? at.x + (at.up ? "up" : "down") : ""); // in the middle below it finds its height by itself, as before
    moved = was;
    near = false; // it flies small, and opens again when the cursor moves over it later
    islandUntil = 0;
    restUntil = Date.now() + 700;
    pushNow();
    barsSoon(700);
  }
  const isCompact = () => !!carrying || (!near && !finding);
  // The capsule itself, not the clear frame around it and not the drops beside it; below it down to the edge of the window.
  function overIsland() {
    if (!cursor || (!islandAt.up && cursor.y < window.innerHeight - 120 - islandAt.lift)) return false;
    const el = parts.island.win?.document.querySelector(".island");
    if (!el || el.hidden) return false;
    const f = parts.island.el.getBoundingClientRect(), r = el.getBoundingClientRect();
    return cursor.x >= f.x + r.x - 6 && cursor.x <= f.x + r.right + 6 && cursor.y >= f.y + r.y - 6 && (!islandAt.up && !islandAt.lift || cursor.y <= f.y + r.bottom + 6);
  }
  // Open it stays until the mouse is well away from it (the author's choice): a hand which slips off by a little loses nothing.
  const AWAY = 90;
  function besideIsland() {
    const { x, y, w, h } = cursor ? capsule() : {};
    return !!w && Math.hypot(Math.max(0, Math.abs(cursor.x - x) - w / 2), Math.max(0, Math.abs(cursor.y - y) - h / 2)) <= AWAY;
  }
  const islandWanted = () => get("layout") == "none" || !!finding || live.length > 0;
  // No longer needed: its place is kept until it has gone down, whoever notices it first.
  function leaveIsland() {
    const wanted = islandWanted();
    if (islandWas && !wanted) { liveUntil = Date.now() + 1500; setTimeout(placeIsland, 1520); } // it says itself when it is down ("sunk"), this is for the case it cannot
    islandWas = wanted;
  }
  function placeIsland() {
    leaveIsland();
    const width = window.innerWidth, none = get("layout") == "none", { el } = parts.island;
    const shown = (islandWanted() || Date.now() < liveUntil) && !(none && popup?.kind == "palette");
    // Until the page tells its new size, the view does not get smaller: what is still moving there would be cut.
    const guess = { width: (finding ? 460 : none ? 420 + quick().length * 36 + (gBrowser.canGoForward ? 36 : 0) : 60) + live.reduce((sum, i) => sum + (i.kind == "update" ? 520 : 330), 0), height: 46 };
    const box = islandBox || { width: Math.max(guess.width, lastBox?.width || 0), height: Math.max(guess.height, lastBox?.height || 0) };
    lastBox = shown ? box : null;
    let w = Math.min(box.width + 32, width - 16);
    w += (width - w) % 2;
    const h = box.height + 28, was = el.hasAttribute("shown");
    // While it is seen the view itself never gets smaller, only the part of it which is not cut off: with a new size it was drawn for one frame in its old place, and the island jumped.
    const wide = was && shown ? Math.min(Math.max(w, roomy.w), width - 16 - ((width - 16 - w) % 2)) : w, tall = Math.max(h, 74, was && shown ? roomy.h : 0);
    roomy = { w: wide, h: tall };
    const { x, up, lift } = islandAt, next = [w, h, wide, tall, shown, x, up, lift].join();
    if (next == placed) return;
    placed = next;
    el.style.width = wide + "px";
    el.style.height = tall + "px";
    const spare = wide - w, rest = tall - h;
    el.style.clipPath = !spare && !rest || carrying ? "" : `inset(${up ? 0 : rest}px ${x < 0 ? spare : x > 0 ? 0 : spare / 2}px ${up ? rest : 0}px ${x < 0 ? 0 : x > 0 ? spare : spare / 2}px)`;
    Object.assign(el.style, { top: up ? "0" : "", bottom: up ? "auto" : lift + "px", marginLeft: x < 0 ? "0" : "", marginRight: x > 0 ? (up ? "118px" : "0") : "" });
    el.toggleAttribute("shown", shown);
    if (shown && !was) { velm.emit("island", "shown"); barsSoon(50); }
  }
  // ---- the panel of tabs at the side
  const WIDTH = 216, sideWidth = () => Math.max(180, Math.min(360, Services.prefs.getIntPref("velm.side.width", WIDTH)));
  let edgeRun = 0, sideAt = WIDTH, pageWidth = 0;
  // The cursor opens the island and brings out the window buttons.
  function onMove(x, y, buttons) {
    if (get("layout") != "none") return;
    const now = Date.now();
    cursor = { x, y };
    // Passing over it on the way elsewhere, or with a button held, does not open it.
    if (now > restUntil && !carrying) { if (near) { if (besideIsland()) islandUntil = Math.max(islandUntil, now + 200); } else if (!buttons && overIsland()) dwell ||= setTimeout(() => { dwell = 0; if (overIsland()) { islandUntil = Math.max(islandUntil, Date.now() + 350); watch(); } }, 60); }
    if (y <= STRIP || (y < 38 && x > window.innerWidth - 64) || (cornerOn && y < 50 && x > window.innerWidth - 160)) cornerUntil = now + 400;
    watch();
  }
  function watch() {
    const now = Date.now(), open = popup ? near : now < islandUntil; // under an open card it stays as it was
    if (near != open || cornerOn != now < cornerUntil) { near = open; cornerOn = now < cornerUntil; push(); }
    clearTimeout(watching);
    if (near || cornerOn) watching = setTimeout(() => {
      // Resting on the island keeps it open: no new movement comes then.
      if (near && !carrying && Date.now() > restUntil && besideIsland()) islandUntil = Math.max(islandUntil, Date.now() + 200);
      if (parts.corner.el.matches(":hover")) cornerUntil = Date.now() + 300;
      watch();
    }, 120);
  }

  // ---- from page to page. Only a slow one: the old page melts while the new one is on its way, and the new one comes out of the blur with its first paint.
  const PATIENCE = 200, LONGEST = 8000; // whoever waits longer than that gets the old page back, to read on
  const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
  function melt(tab, on) {
    const it = more(tab);
    clearTimeout(it.waiting);
    if (!!it.passing == on) return;
    it.passing = on;
    if (tab.linkedPanel) document.getElementById(tab.linkedPanel)?.toggleAttribute("velm-passing", on);
    if (on) it.waiting = setTimeout(() => melt(tab, false), LONGEST);
    push();
  }
  function leaving(tab, progress) {
    const it = more(tab);
    if (it.passing) return clearTimeout(it.ending); // the same journey, only another process took it over
    if (!get("pass") || !get("motion") || quiet.matches || it.fresh || urlOf(tab) == "about:blank" || progress.loadType & Ci.nsIDocShell.LOAD_CMD_RELOAD || !panesOf(gBrowser.selectedTab).includes(tab)) return;
    clearTimeout(it.waiting);
    it.waiting = setTimeout(() => { if (tab.isConnected && !tab.closing) melt(tab, true); }, PATIENCE);
  }
  function came(tab) { // the address has changed: what is left is the first paint
    const it = more(tab);
    clearTimeout(it.waiting);
    if (it.passing) it.waiting = setTimeout(() => melt(tab, false), 1200);
  }
  function ended(tab) { // loaded, stopped, or it was a file
    const it = more(tab);
    clearTimeout(it.ending);
    it.ending = setTimeout(() => melt(tab, false), 60);
  }

  // ---- feedback: goes only when the person sends it, without cookies, and only what the form shows. The address comes with the program, a profile cannot change it.
  const fixedPref = (name) => Services.prefs.getDefaultBranch("velm.feedback.").getStringPref(name, "");
  let named = Services.appinfo.version, build = ""; // of Velm itself: the engine keeps its number for a long time
  IOUtils.readJSON(PathUtils.join(Services.dirsvc.get("GreD", Ci.nsIFile).path, "velm.json")).then((it) => { build = ` (${it.build})`; if (it.name) named = it.name; push(); }, () => {});
  const aboutHere = () => `Velm ${named}${build}, ${Services.appinfo.version}, Windows ${Services.sysinfo.getProperty("version")} (${Services.sysinfo.getProperty("build")}), ${VelmLang.current}`;
  async function sendFeedback({ kind, text, contact }) {
    const names = fixedPref("fields").split(","), values = [kind, text, contact, aboutHere()].map((v) => String(v ?? "").trim().slice(0, 5000));
    if (!fixedPref("url") || !values[1]) return;
    let sent = false;
    try {
      const answer = await fetch(fixedPref("url"), { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(20000), body: new URLSearchParams(names.map((n, i) => [n, values[i]])) });
      sent = answer.ok && new URL(answer.url).host == new URL(fixedPref("url")).host; // a form that asks to sign in first has not taken anything
    } catch (error) { console.error("velm: feedback", String(error)); }
    velm.emit("overlay", "feedback", sent);
  }

  // ---- telling the interface. The first change is shown at once; a busy page is shown at most 20 times a second.
  let pushing = 0, pushedAt = 0;
  const markStart = () => { for (const t of gBrowser.tabs) if (t.linkedPanel) document.getElementById(t.linkedPanel)?.toggleAttribute("velm-start", isStart(t)); };
  function push() { pushing ||= setTimeout(pushNow, Math.max(0, pushedAt + 50 - Date.now())); }
  function pushNow() {
    clearTimeout(pushing);
    pushing = 0;
    pushedAt = Date.now();
    if (window.closed || !velm.started) return;
    const tab = gBrowser.selectedTab, layout = get("layout");
    live = liveNow();
    // The last drop sinks before its page goes.
    leaveIsland();
    const cramped = window.innerWidth < (layout == "none" ? 400 + quick().length * 36 : 40) + live.reduce((sum, i) => sum + (i.kind == "zoom" ? 150 : i.brief ? 210 : 250), 0);
    const tight = window.innerWidth < 396 + quick().length * 36 + live.length * 60; // no room for the quick buttons
    const key = [idOf(tab), hostOf(urlOf(tab)), trust(tab), isCompact(), cramped, tight, quick().join("+"), gBrowser.canGoForward, finding?.n, layout, ...live.map((i) => [i.kind, i.id, i.title, i.state, i.paused, i.ringing, i.brief])].join();
    if (key != islandKey) { islandKey = key; islandBox = null; }
    // Another place: it flies there from where it is seen, when everything has been told of it (below).
    const at = carrying ? islandAt : islandPlace(), seen = parts.island.ready && parts.island.el.hasAttribute("shown") && !carrying && (moved || at.x != islandAt.x || at.up != islandAt.up || at.lift != islandAt.lift) ? moved || capsule() : null;
    moved = null;
    islandAt = at;
    placeIsland();
    const root = document.documentElement;
    if (root.getAttribute("velm-layout") != layout) root.setAttribute("velm-layout", layout);
    parts.corner.el.toggleAttribute("shown", layout == "none");
    parts.corner.el.toggleAttribute("open", cornerOn);
    markStart();
    // What stands over the page beside the narrow strip is made only for those who have it.
    if (!parts.side && layout == "side" && get("narrow") && !velm.single) addPart("side");
    const url = urlOf(tab);
    const state = {
      mark: get("mark"), side: { width: sideWidth(), narrow: get("narrow") },
      private: secret, single: velm.single, video: !!more(tab).video, live, cramped, tight, finding: finding && { text: finding.text, at: finding.at, total: finding.total, n: finding.n, exact }, liveOn: get("live"), voice: voice.able || VelmVoice.own, ownVoice: VelmVoice.own, model: VelmVoice.state,
      language: get("language"), lang: VelmLang.current, version: named, home: popup && ["library", "welcome"].includes(popup.kind) ? VelmHome.main : null, update: VelmUpdate.state, renew: get("renew"), layout, maximized: window.windowState == window.STATE_MAXIMIZED,
      translate: translation(tab), phrase: phrase && { from: phrase.from, to: phrase.to, state: phrase.state, result: phrase.result },
      shield: get("shield"), spared: spared(), shieldReady: true, feedback: fixedPref("url") ? aboutHere() : "", shieldFailed: false, bell: !!bellNow(), reading: isReading(tab) ? "on" : tab.linkedBrowser?.isArticle && !isStart(tab) ? "can" : "", stopped: popup?.kind == "guard" ? (stopped = countStopped()) : stopped, site: popup?.kind == "guard" ? siteNow() : null, extensions: !!addons().length, addons: popup?.kind == "addons" ? addonsNow() : null, pins: pinsNow(),
      active: idOf(tab), panes: panesOf(tab).map(idOf), seam: seamNow(), choice: choosing() && all().filter((t) => canJoin(t) && !isStart(t)).sort((a, b) => b.lastAccessed - a.lastAccessed).map(idOf), canBack: gBrowser.canGoBack, canForward: gBrowser.canGoForward, popup: popup?.kind || null,
      accentLight: secret ? "lavender" : get("accentLight"), accentDark: secret ? "lavender" : get("accentDark"), theme: theme(), engine: get("engine"), ownEngine: VelmAddress.own, ask: !Services.prefs.getBoolPref(PLACE, true), keep: Services.prefs.getIntPref(KEEP, 3) == 3, folder, ownFolder: ownFolder(), keys: keysNow(), usual: ACTS, size: get("size"), themeFrom: hourOf("themeFrom"), themeTo: hourOf("themeTo"), hints: get("hints"), dark: get("dark"), motion: get("motion"), pass: get("pass"), pet: get("pet"), petWear: get("petWear"), petAt: Services.prefs.getIntPref("velm.pet.place", -1), shelfOn: get("shelfOn"), saver: get("saver"), thrifty, passing: !!more(tab).passing, google: get("google"), ai: get("ai"), favourites: favourites(), quick: quick(), equal: equal(), deaf: popup?.kind == "equal" && equal().some(Boolean) && !!tab.soundPlaying && more(tab).equal === false, sets: { on: setNow(), back: !!before() }, wall: !!Services.prefs.getStringPref(WALL, ""),
      isle: islandAt, corner: cornerOn, ownApps: ownApps().length, field: isStart(tab) ? field : null, compact: isCompact(), islandKey, starred: starred.has(url), trust: trust(tab), marks: marks.slice(0, 8).map((m) => ({ url: m.url, title: m.title, color: colors.get(hostOf(m.url)) || null })),
      downloads: { shown: loads.fresh, done: loads.done, progress: progress() }, tabs: all().map(describe), groups: groupsNow(), sorts: piles().length, shelf: secret ? 0 : VelmLater.version,
    };
    const text = JSON.stringify(state);
    for (const [name, it] of Object.entries(parts)) {
      // A closed popup and a hidden island are told later, when they show.
      const shown = name == "main" || it.el.hasAttribute("shown");
      if (!it.ready || it.sent == text || (it.sent && !shown && !it.told)) continue;
      it.told = shown; // the state in which it went away is told too
      it.sent = text;
      velm.emit(name, "state", state);
    }
    if (seen) hop(seen);
  }

  // Windows draws its own three buttons under the glass, and they show through beside ours. Without a system menu a window has none of them.
  let user32 = null;
  function ownButtons() {
    if (Services.appinfo.OS != "WINNT") return;
    try {
      if (!user32) {
        const { ctypes: c } = ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs"), lib = c.open("user32.dll"), W = c.winapi_abi;
        user32 = {
          get: lib.declare("GetWindowLongPtrW", W, c.intptr_t, c.uintptr_t, c.int), set: lib.declare("SetWindowLongPtrW", W, c.intptr_t, c.uintptr_t, c.int, c.intptr_t),
          place: lib.declare("SetWindowPos", W, c.bool, c.uintptr_t, c.uintptr_t, c.int, c.int, c.int, c.int, c.uint32_t), handle: (text) => c.uintptr_t(text),
        };
        window.addEventListener("unload", () => { lib.close(); user32 = null; }, { once: true });
      }
      const STYLE = -16, SYSTEM_MENU = 0x80000, hwnd = user32.handle(window.docShell.treeOwner.QueryInterface(Ci.nsIInterfaceRequestor).getInterface(Ci.nsIBaseWindow).nativeHandle), style = Number(user32.get(hwnd, STYLE));
      if (!(style & SYSTEM_MENU)) return;
      user32.set(hwnd, STYLE, style & ~SYSTEM_MENU);
      user32.place(hwnd, 0, 0, 0, 0, 0, 0x37); // the frame is made anew: same place, same size, same order, not activated
    } catch (e) { console.error("velm: buttons", e); }
  }

  // ---- a small sign with words under the cursor
  let tip, tipTimer = 0;
  function sign(event) {
    clearTimeout(tipTimer);
    tip.hidePopup();
    const el = event.type == "mouseover" && event.target.closest?.("[data-tip]"), { screenX: x, screenY: y } = event;
    if (el?.dataset?.tip && !(el.classList.contains("open") && el.closest("aside .tab, aside .group, .tabs-top .tab"))) tipTimer = setTimeout(() => {
      if (!el.isConnected) return;
      tip.setAttribute("label", el.ownerDocument.defaultView.velmTip?.(el.dataset.tip) ?? el.dataset.tip);
      // At the bottom of the window it stands above, so as not to cover what it tells about.
      const low = window.mozInnerScreenY + window.innerHeight - y < 110, top = el.ownerDocument.defaultView.mozInnerScreenY + el.getBoundingClientRect().top;
      tip.openPopupAtScreen(x + 4, low ? top - 40 : y + 20, false);
    }, 650);
  }

  // Every page of the interface: keys, cursor and focus are shared with the window.
  function listen(win, part) {
    win.addEventListener("keydown", onKey, true);
    win.addEventListener("keyup", onKeyUp, true);
    win.addEventListener("mousemove", (event) => { const r = parts[part].el.getBoundingClientRect(); onMove(event.clientX + r.x, event.clientY + r.y, event.buttons); }, { passive: true });
    win.addEventListener("mouseout", (event) => { if (!event.relatedTarget) cursor = null; }, { passive: true }); // out of the window: it must not stay open for ever
    for (const name of ["mouseover", "mouseout", "mousedown"]) win.addEventListener(name, sign, { passive: true });
    if (part != "overlay") win.addEventListener("click", () => setTimeout(() => { // these are for the mouse only: the keyboard goes back to the page
      if (popup) parts.overlay.win.focus();
      else if (!(finding && part == "island") && !panelOpen()) focusPage();
    }));
  }
  // The buttons a page draws itself have loaded.
  function arrived(part) { parts[part].sent = ""; if (WITH_TABS.includes(part)) for (const [data, n] of icons) velm.emit(part, "icon", { n, data }); pushNow(); if (part == "main") { wallSeen = undefined; showWall(); } if (part == "overlay" && popup) velm.emit(part, "popup", popup); }

  function favicon(tab) {
    if (!tab?.linkedBrowser) return; // closed in the meantime
    const host = hostOf(urlOf(tab)), data = gBrowser.getIcon(tab);
    if (data && !isStart(tab) && !colors.has(host)) velm.emit("main", "favicon", { id: idOf(tab), data });
  }

  const fill = (part) => { const { el } = parts[part]; if (!el.hasAttribute("src")) el.setAttribute("src", velm.BASE + "index.html#" + part); };
  function addPart(part, later = false) {
    const el = document.createElementNS(HTML, "iframe");
    el.id = "velm-" + part;
    parts[part] = { el };
    if (!later) fill(part);
    document.body.append(el);
  }
  // Will the window begin with the start page? Known before the engine has opened it, so the window never shows an empty page first.
  function startsEmpty() {
    try {
      const { SessionStartup } = ChromeUtils.importESModule("moz-src:///browser/components/sessionstore/SessionStartup.sys.mjs"), first = [...Services.wm.getEnumerator("navigator:browser")].length < 2;
      const past = first && SessionStartup.willRestore() && SessionStartup.state?.windows?.[0], opened = window.arguments?.[0];
      if (past) { const tab = past.tabs[(past.selected || 1) - 1]; return EMPTY.test(tab?.entries?.[(tab.index || tab.entries.length) - 1]?.url ?? velm.START); }
      return opened == null || (typeof opened == "string" && EMPTY.test(opened));
    } catch (e) { console.error("velm: first page", e); return false; }
  }

  function start() {
    secret = lazy.PrivateBrowsingUtils.isWindowPrivate(window);
    velm.single = !window.toolbar.visible;
    document.documentElement.toggleAttribute("velm-single", velm.single);
    speak();
    document.documentElement.setAttribute("velm-layout", get("layout"));
    tip = document.createXULElement("tooltip");
    tip.id = "velm-tip";
    document.getElementById("mainPopupSet").append(tip);
    more(gBrowser.selectedTab).fresh = startsEmpty();
    // The first picture needs only two of them. The others follow when it is there, or in a moment for a window nobody sees yet.
    for (const part of ["main", "corner", "island", "overlay"]) addPart(part, part == "island" || part == "overlay");
    const rest = () => { fill("overlay"); fill("island"); };
    delayedStartupPromise.then(rest);
    setTimeout(rest, 2000);
    sideAt = get("narrow") ? 40 : sideWidth();
    document.documentElement.style.setProperty("--velm-side", sideAt + "px");
    velm.started = true;

    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("deactivate", (event) => { if (event.target == window) flipEnd(false); }); // Ctrl was let go in another program
    engineKeys();
    delayedStartupPromise.then(dress);
    window.addEventListener("mousemove", (event) => onMove(event.clientX, event.clientY, event.buttons), { capture: true, passive: true });
    window.addEventListener("resize", () => { placed = ""; push(); });
    window.addEventListener("sizemodechange", () => { ownButtons(); push(); });
    ownButtons();
    window.addEventListener("load", ownButtons, { once: true });
    delayedStartupPromise.then(ownButtons);
    delayedStartupPromise.then(watchZoom);
    delayedStartupPromise.then(() => {
      lazy.attachSwipe(window, { back: commands.back, forward: commands.forward, can: { back: () => gBrowser.canGoBack, forward: () => gBrowser.canGoForward }, still: () => quiet.matches || !get("motion") });
      // Whether a page is an article is known a moment after it was loaded.
      const told = { receiveMessage: () => push() };
      lazy.AboutReaderParent.addMessageListener("Reader:UpdateReaderButton", told);
      window.addEventListener("unload", () => lazy.AboutReaderParent.removeMessageListener("Reader:UpdateReaderButton", told), { once: true });
    }).catch((e) => console.error("velm: page", e));
    setTimeout(tidyOffer, 90000);
    setInterval(tidyOffer, 1800000);
    velm.tidyNow = tidyOffer; // for the checks
    window.gBrowser.tabContainer.addEventListener("TabClose", (event) => bunch.delete(event.target));
    delayedStartupPromise.then(watchPower).catch((e) => console.warn("velm: battery", e));
    delayedStartupPromise.then(gatherExtensions).catch((e) => console.error("velm: extensions", e));
    window.addEventListener("mousedown", (event) => { if (popup && event.target.ownerDocument == document) closePopup(); }, true);
    const { tabContainer } = gBrowser;
    for (const name of ["TabOpen", "TabClose", "TabMove", "TabShow", "TabHide", "TabPinned", "TabUnpinned", "TabBrowserDiscarded", "TabSplitViewActivate", "TabSplitViewDeactivate", "SplitViewRemoved", "TabGrouped", "TabUngrouped", "TabGroupCreate", "TabGroupRemoved", "TabGroupUpdate", "TabGroupCollapse", "TabGroupExpand"]) tabContainer.addEventListener(name, push);
    tabContainer.addEventListener("TabSelect", (event) => {
      floatOffer(event.detail?.previousTab, gBrowser.selectedTab);
      putSeam();
      // Another tab was opened instead of choosing: the empty screen goes.
      setTimeout(() => { for (const tab of gBrowser.tabs) if (more(tab).choosing && tab.splitview && !tab.splitview.hasActiveTab && !tab.closing && isStart(tab)) gBrowser.removeTab(tab, { animate: false }); });
       if (finding && finding.tab != gBrowser.selectedTab) closeFind(false);
      if (["palette", "guard", "translate", "snap", "addons"].includes(popup?.kind)) closePopup(); // they are about the page which was in front
      translateItself(gBrowser.selectedTab); drop(false); push(); barsSoon(120); });
    tabContainer.addEventListener("TabAttrModified", ({ target, detail }) => {
      if (detail.changed.includes("image") && !(more(target).renames > 5)) favicon(target);
      if (detail.changed.some((c) => c == "soundplaying" || c == "muted")) listenTo(target);
      // Some sites change their name or icon many times a second without end (running titles, counters). The first five are shown at once, those after them are gathered.
      if (detail.changed.every((c) => c == "label" || c == "image")) {
        const it = more(target), now = Date.now();
        it.renames = now - (it.renamedAt || 0) > 1000 ? 1 : it.renames + 1;
        it.renamedAt = now;
        if (it.renames > 5) { it.renaming ||= setTimeout(() => { it.renaming = 0; push(); }, detail.changed.includes("image") ? 1000 : 250); return; }
      }
      push();
    });
    gBrowser.addTabsProgressListener({
      onStateChange(browser, progress_, request, flags) {
        const W = Ci.nsIWebProgressListener, tab = progress_.isTopLevel && flags & W.STATE_IS_NETWORK && gBrowser.getTabForBrowser(browser);
        if (!tab) return;
        if (flags & W.STATE_START) leaving(tab, progress_);
        else if (flags & W.STATE_STOP) { ended(tab); if (tab == gBrowser.selectedTab) barsSoon(400); }
      },
      onLocationChange(browser, progress_, request, location, flags) {
        if (!progress_.isTopLevel) return;
        const tab = gBrowser.getTabForBrowser(browser);
        if (tab && !(flags & Ci.nsIWebProgressListener.LOCATION_CHANGE_SAME_DOCUMENT)) {
          const it = more(tab);
          came(tab);
          it.video = it.itself = false;
          // The same page loaded again (that is how the original comes back) keeps what was chosen for it.
          if (it.page != location.specIgnoringRef) Object.assign(it, { page: location.specIgnoringRef, from: "", to: "", byHand: false });
          if (!tab.soundPlaying) it.sound = null; // the music went away with its page
          if (finding?.tab == tab) closeFind(false);
          setTimeout(() => favicon(tab), 0);
        }
        push();
      },
    });
    // The engine tells these to its own panel; Velm hears them first and shows them itself.
    window.addEventListener("TranslationsParent:OfferTranslation", (event) => event.stopPropagation(), true);
    window.addEventListener("TranslationsParent:LanguageState", (event) => {
      event.stopPropagation();
      const tab = gBrowser.getTabForBrowser(event.target);
      if (tab) translateItself(tab);
      push();
    }, true);
    const prefs = { observe: (s, t, name) => { if (name == "velm.language") speak(); if (name == "velm.saver") weighPower(); if (name == OWN_ENGINE) readOwn(); if (name == "velm.engine" || name == OWN_ENGINE) sameEngine().catch(console.error); if (name == WALL) showWall(); if (name == OWN_KEYS || name == SNAP) ownKeys = null; if (name == SETTINGS.size[0]) resize(); if (name.startsWith(BY_TIME.slice(0, -4))) themeByTime(); if (name == FOLDER || name == KIND) readFolder().catch(console.error); push(); } }, watched = [FOLDER, KIND, "velm.", THEME, PLACE, SETTINGS.shield[0]];
    for (const name of watched) Services.prefs.addObserver(name, prefs);
    const renewed = () => { tellNews(); push(); };
    Services.obs.addObserver(renewed, VelmUpdate.TOPIC);
    Services.obs.addObserver(renewed, VelmVoice.TOPIC);
    const keysChanged = () => { if (popup?.kind == "library" && section == "passwords") velm.emit("overlay", "changed", "passwords"); };
    Services.obs.addObserver(keysChanged, "passwordmgr-storage-changed");
    const formsChanged = () => { if (popup?.kind == "library" && ["addresses", "cards"].includes(section)) velm.emit("overlay", "changed", section); };
    Services.obs.addObserver(formsChanged, "formautofill-storage-changed");
    window.addEventListener("unload", () => Services.obs.removeObserver(formsChanged, "formautofill-storage-changed"), { once: true });
    // "Manage cards" and "Manage addresses" of the engine lead to the card of Velm.
    const { openPreferences } = window;
    window.openPreferences = function (pane, ...rest) { const to = /address-autofill/.test(pane) ? "addresses" : /credit-card|payment-methods/.test(pane) ? "cards" : ""; return to ? commands.popup("library:" + to) : openPreferences.call(this, pane, ...rest); };
    setTimeout(() => { try { lazy.VelmPasswords.lead(); } catch (e) { console.error("velm: passwords", e); } }, 5000);
    const soon = () => { clearTimeout(soon.timer); soon.timer = setTimeout(() => readMarks().catch(console.error), 150); };
    const PLACES = ["bookmark-added", "bookmark-removed", "bookmark-moved", "bookmark-title-changed", "bookmark-url-changed", "history-cleared"];
    lazy.PlacesUtils.observers.addListener(PLACES, soon);
    window.addEventListener("unload", () => {
      for (const name of watched) Services.prefs.removeObserver(name, prefs);
      Services.obs.removeObserver(renewed, VelmUpdate.TOPIC);
      Services.obs.removeObserver(renewed, VelmVoice.TOPIC);
      Services.obs.removeObserver(keysChanged, "passwordmgr-storage-changed");
      if (!secret) { Services.obs.removeObserver(laterChanged, VelmLater.TOPIC); Services.obs.removeObserver(laterDue, VelmLater.DUE); }
      VelmVoice.stop();
      lazy.PlacesUtils.observers.removeListener(PLACES, soon);
      timer.on = false;
    }, { once: true });
    // The menu of a page: only what is needed for the page itself.
    const pageMenu = document.getElementById("contentAreaContextMenu");
    document.addEventListener("popupshowing", (event) => {
      if (event.target != pageMenu) return;
      let seen = null;
      for (const item of pageMenu.children) {
        const line = item.localName == "menuseparator", gone = item.hidden || NOT_IN_MENU.test(item.id);
        // No line at the top, at the bottom or next to another one.
        item.removeAttribute("accesskey"); // no underlined letters
        item.toggleAttribute("velm-gone", gone || (line && (!seen || seen.localName == "menuseparator")));
        if (!item.hasAttribute("velm-gone")) seen = item;
      }
      if (seen?.localName == "menuseparator") seen.toggleAttribute("velm-gone", true);
    });
    Object.defineProperty(window, "SelectTranslationsPanel", { value: forPhrase, configurable: true });
    if (!secret) { Services.obs.addObserver(laterChanged, VelmLater.TOPIC); Services.obs.addObserver(laterDue, VelmLater.DUE); VelmLater.load().then(laterDue); }
    // Bars come and go with scrolling, a click or a key (a player opens with the first song).
    for (const name of ["wheel", "mouseup", "keyup", "resize"]) window.addEventListener(name, () => { if (islandWanted()) barsSoon(name == "wheel" ? 200 : 350); }, { passive: true, capture: true });
    window.addEventListener("activate", () => { if (popup) push(); }); // back from the settings of Windows
    window.openLocation = editAddress; // other code of the browser asks for the address too
    soon();
    resize();
    themeByTime();
    window.addEventListener("activate", themeByTime);
    shareEqual();
    delayedStartupPromise.then(letGo);
    delayedStartupPromise.then(() => Promise.all([readFolder(), watchDownloads(), sameEngine(), greet()])).catch(console.error);
    for (const tab of gBrowser.tabs) if (tab.soundPlaying) listenTo(tab);
  }

  const laterChanged = () => { push(); velm.emit("overlay", "changed", "later"); };
  // The engine counts itself for Mozilla. Velm never started that, and the counts waited in the memory for somebody to take them: 16 MB a minute on a lively page.
  // Started with sending off, they are thrown away at once and nothing leaves the computer.
  function letGo() {
    const send = "datareporting.healthreport.uploadEnabled";
    if (Services.fog.initialized) return;
    if (Services.prefs.getBoolPref(send, false)) Services.prefs.setBoolPref(send, false);
    Services.fog.initializeFOG();
  }

  // From the pages (VelmChild).
  async function picked(browser, host, it) {
    if (!it || secret) return false;
    const done = await lazy.VelmHide.add(host, it);
    if (done && browser == gBrowser.selectedBrowser) tellSaid("Убрано с этого сайта", showHost("https://" + host));
    return done;
  }
  function heard(browser, name, value) {
    const tab = gBrowser.getTabForBrowser(browser);
    if (!tab) return;
    if (name == "painted") { more(tab).equal = undefined; return melt(tab, false); }
    if (name == "video") more(tab).video = true;
    if (name == "equal") more(tab).equal = value;
    if (name == "theme") more(tab).theme = { host: hostOf(urlOf(tab)), color: value };
    push();
  }

  // Where in the list of this window a tab from another one lands.
  function placeAt(x, y) {
    const el = parts.main.win.document.elementFromPoint(x - window.mozInnerScreenX, y - window.mozInnerScreenY)?.closest?.(".tab"), tab = el && tabOf(el.dataset.id);
    return tab ? tab.index : gBrowser.tabs.length;
  }

  Object.defineProperty(velm, "popup", { get: () => popup });
  // The words for the page of a site which did not open: it stands in another process and has none of its own.
  const WAIT = ["Ждём ответа от {name}", "Velm попробует ещё раз через {n} с и откроет сайт сам", "Пробуем ещё раз…", "Нет интернета", "Velm откроет сайт сам, как только связь появится", "Сайт {name} не отвечает", "Возможно, он сейчас не работает. Попробуйте позже.",
    "Сайт {name} не нашёлся", "Проверьте, нет ли в адресе ошибки", "Страница не открылась", "Попробовать сейчас", "Найти в {name}", "Подробности", "Сайт {name} без защиты", "Всё, что вы на нём прочитаете и введёте, могут увидеть другие. Не вводите там пароли и номера карт.", "Назад", "Всё равно открыть"];
  const waiting = () => ({ words: Object.fromEntries(WAIT.map((w) => [w, say(w)])), engine: VelmAddress.ENGINES[get("engine")].name, search: VelmAddress.ENGINES[get("engine")].search, pet: get("pet") ? { ...parts.main.win?.VelmPet?.tone, moves: get("motion"), secret } : null });

  return { start, speak, commands, waiting, placeAt, listen, arrived, heard, picked, dragFile, push };
})());

// As early as possible, so that nothing of the engine starts in another language.
if (document.documentElement.getAttribute("windowtype") == "navigator:browser") velm.speak();
