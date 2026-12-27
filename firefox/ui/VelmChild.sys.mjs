/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Stands beside every web page, invisible to it. Tells Velm which way the page is being scrolled and that there is a video.
const DARK = "data:text/css," + encodeURIComponent('html{background:#fff!important;filter:invert(.92) hue-rotate(180deg)!important}img,video,canvas,[style*="background-image"]{filter:invert(1) hue-rotate(180deg)!important}');
function isDark(win, document) {
  for (const el of [document.body, document.documentElement]) {
    const c = el && win.getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
    if (c && (c[3] === undefined || c[3] > 0.5)) return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 90;
  }
  return win.matchMedia("(prefers-color-scheme:dark)").matches && /dark/.test(win.getComputedStyle(document.documentElement).colorScheme);
}

// ---- ads
const SHIELD = "privacy.trackingprotection.enabled";
const styles = Cc["@mozilla.org/content/style-sheet-service;1"].getService(Ci.nsIStyleSheetService);
let shared = null, stamp = "";
// The common rules are read once in every process, the pages of it share them.
function commonSheet() {
  const now = Services.cpmm.sharedData.get("velm.ads");
  if (now && now.stamp != stamp) {
    stamp = now.stamp;
    shared = styles.preloadSheetAsync(Services.io.newURI("data:text/css;charset=utf-8," + encodeURIComponent(now.common)), styles.USER_SHEET);
  }
  return shared;
}
// YouTube sends its advertisements together with the video, from the same address: they are taken out of the answer before the page reads it.
const YOUTUBE = `(() => {
  const NAMES = ["adPlacements", "adSlots", "playerAds", "adBreakHeartbeatParams"];
  const clean = (it) => {
    if (!it || typeof it != "object") return it;
    for (const box of [it, it.playerResponse, it.response, ...(Array.isArray(it) ? it.slice(0, 8).flatMap((x) => [x, x?.playerResponse]) : [])]) if (box && typeof box == "object") for (const n of NAMES) if (n in box) delete box[n];
    return it;
  };
  const { parse } = JSON, { json } = Response.prototype;
  JSON.parse = new Proxy(parse, { apply: (f, self, args) => clean(Reflect.apply(f, self, args)) });
  Response.prototype.json = new Proxy(json, { apply: (f, self, args) => Reflect.apply(f, self, args).then(clean) });
  let first;
  Object.defineProperty(window, "ytInitialPlayerResponse", { configurable: true, enumerable: true, get: () => first, set: (v) => { first = clean(v); } });
  // If one came through all the same, it is wound to its end.
  const skip = () => {
    const player = document.querySelector("#movie_player.ad-showing, .html5-video-player.ad-showing"), video = player?.querySelector("video");
    if (!video) return;
    if (video.duration > 0 && video.currentTime < video.duration - .2) video.currentTime = video.duration;
    player.querySelector(".ytp-skip-ad-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button")?.click();
  };
  document.addEventListener("timeupdate", skip, true);
  document.addEventListener("loadedmetadata", skip, true);
})()`;

export class VelmChild extends JSWindowActorChild {
  places = new WeakMap();
  run = 0;
  said = null;

  // Sites without a dark look of their own are turned over; pictures are turned back.
  darken() {
    const { document, contentWindow: win } = this, on = Services.prefs.getBoolPref("velm.dark", false);
    if (this.browsingContext.parent || !document?.documentElement || on == this.darkened) return;
    const { windowUtils } = win;
    if (on) {
      if (isDark(win, document)) return;
      windowUtils.loadSheetUsingURIString(DARK, windowUtils.USER_SHEET);
    } else if (this.darkened) windowUtils.removeSheetUsingURIString(DARK, windowUtils.USER_SHEET);
    this.darkened = on;
  }
  darkened = false;
  receiveMessage({ name, data }) { if (name == "dark") this.darken(); else if (name == "laid") return this.laid(data); else if (name == "sheet") return this.sheet(); }
  // How large the whole page is and which part of it is seen, for a picture of it.
  sheet() {
    const { document: d, contentWindow: w } = this, e = d.scrollingElement || d.documentElement;
    return { x: w.scrollX, y: w.scrollY, w: Math.min(w.innerWidth, d.documentElement.clientWidth || w.innerWidth), h: w.innerHeight, width: Math.max(e.scrollWidth, e.clientWidth), height: Math.max(e.scrollHeight, w.innerHeight), dpr: w.devicePixelRatio };
  }
  // Answers when the page has its new width and has been drawn with it.
  async laid(width) {
    const { contentWindow: win } = this, frame = () => new Promise((done) => win.requestAnimationFrame(done));
    for (let i = 0; i < 90 && Math.abs(win.innerWidth - width) > 2; i++) await frame();
    await frame();
    await frame();
  }

  get guarded() {
    const { document } = this;
    return !!document?.documentURI?.startsWith("http") && Services.prefs.getBoolPref(SHIELD, true) && !document.cookieJarSettings?.isOnContentBlockingAllowList;
  }
  beforeScripts() {
    const { contentWindow: win } = this;
    if (!this.guarded || !/(^|\.)(youtube|youtube-nocookie)\.com$/.test(win.location.hostname)) return;
    Cu.evalInSandbox(YOUTUBE, new Cu.Sandbox(win, { sandboxPrototype: win, wantXrays: false, sameZoneAs: win }));
  }
  // The first thing worth looking at has been drawn.
  tellPainted() {
    const { contentWindow: win, document } = this;
    if (this.browsingContext.parent || !document?.documentURI?.startsWith("http")) return;
    try {
      new win.PerformanceObserver((list, watcher) => { watcher.disconnect(); try { if (this.document == document) this.sendAsyncMessage("painted"); } catch { /* the page has just gone */ } }).observe({ type: "paint", buffered: true });
    } catch { /* the end of loading tells it too */ }
  }
  // The colour the site names for itself: the glass takes it when the icon has none.
  tellTheme() {
    const { document, contentWindow: win } = this;
    if (this.browsingContext.parent || !document?.documentURI?.startsWith("http")) return;
    const meta = [...document.querySelectorAll('meta[name="theme-color" i]')].find((m) => !m.media || win.matchMedia(m.media).matches);
    const c = meta && InspectorUtils.colorToRGBA(meta.content);
    this.sendAsyncMessage("theme", c && c.a > 0.5 ? "#" + [c.r, c.g, c.b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("") : "");
  }
  async hideAds() {
    const { document } = this;
    if (!this.guarded || document.contentType != "text/html") return;
    const { windowUtils } = this.contentWindow, got = await this.sendQuery("ads", this.contentWindow.location.hostname);
    if (!got || document != this.document) return;
    if (got.css) windowUtils.loadSheetUsingURIString("data:text/css;charset=utf-8," + encodeURIComponent(got.css), windowUtils.USER_SHEET);
    const common = got.common && (await commonSheet());
    if (common && document == this.document) windowUtils.addSheet(common, windowUtils.USER_SHEET);
  }

  handleEvent({ type, target }) {
    if (type == "DOMWindowCreated") return this.beforeScripts();
    if (type == "DOMDocElementInserted") this.tellPainted();
    if (type == "DOMDocElementInserted") return void this.hideAds().catch(() => {}); // the page went away meanwhile
    if (type == "DOMContentLoaded") { this.tellTheme(); return this.darken(); }
    if (type == "play") {
      if (target.localName == "video" && target.videoWidth) this.sendAsyncMessage("video");
      return;
    }
    const { document, contentWindow } = this;
    const box = target == document ? document.scrollingElement : target;
    if (!box || this.browsingContext.parent || box.clientHeight < contentWindow.innerHeight / 2) return; // small lists inside the page do not count
    const y = box.scrollTop, moved = y - (this.places.get(box) || 0);
    this.places.set(box, y);
    if (!moved) return;
    this.run = moved > 0 == this.run > 0 ? this.run + moved : moved;
    const down = y <= 8 ? false : this.run > 28 ? true : this.run < -28 ? false : null;
    if (down === null || down === this.said) return;
    this.said = down;
    this.sendAsyncMessage("scroll", down);
  }
}
