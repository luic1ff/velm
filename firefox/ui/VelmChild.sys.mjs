/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Stands beside every web page, invisible to it. Tells Velm that there is a video.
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

// ---- the equalizer
const BANDS = [60, 250, 1000, 4000, 14000];
const wanted = () => Services.cpmm.sharedData.get("velm.equal") || null;

export class VelmChild extends JSWindowActorChild {
  // The sound of the page goes through five filters. Nothing is made until a slider has been moved; what has been led through them once cannot be led back, so at zero they only let it pass.
  rig = null;
  led = new WeakSet();
  // The engine gives silence instead of the sound of another site, and refuses protected video: such ones are left alone.
  open(el) {
    const url = el.currentSrc, { location, performance } = this.contentWindow;
    if (!url || el.srcObject || el.mediaKeys || el.sinkId || el.mozAudioCaptured) return false; // captured: the page leads the sound itself
    if (/^(blob|data):/.test(url) || el.crossOrigin !== null) return true;
    try { if (new URL(url).origin != location.origin || location.origin == "null") return false; } catch { return false; }
    const seen = performance.getEntriesByName(url).at(-1);
    return !seen || seen.responseStart > 0; // no times: it was led on to another site
  }
  async equalize(el) {
    const bands = wanted();
    if (this.rig) this.tune(bands || [0, 0, 0, 0, 0]);
    if (this.led.has(el)) return void this.wake();
    if (!bands?.some(Boolean) || el.paused) return;
    // A moment later: by then a player has told whether its video is protected.
    await new Promise((done) => this.contentWindow.setTimeout(done, 700));
    if (el.paused || this.led.has(el) || !wanted()?.some(Boolean)) return;
    if (el.muted) return void el.addEventListener("volumechange", () => this.equalize(el).catch(() => {}), { once: true }); // a video which starts without sound: when the sound is turned on
    const say = (can) => { if (this.document?.documentURI) this.sendAsyncMessage("equal", can); };
    if (!this.open(el) || !(await this.ready())) return say(false);
    if (this.led.has(el)) return;
    try { this.rig.audio.createMediaElementSource(el).connect(this.rig.first); } catch { return say(false); } // the page itself has already led it somewhere
    this.led.add(el);
    this.rig.playing.add(el);
    for (const name of ["pause", "ended", "emptied"]) el.addEventListener(name, () => this.rest(el));
    say(true);
  }
  making = null;
  ready() {
    if (this.rig) return this.wake().then(() => true);
    return (this.making ||= (async () => {
      const win = this.contentWindow, audio = new win.AudioContext(), first = audio.createGain();
      // Without a sound card or leave to play it would never start, and the page would fall silent.
      await Promise.race([audio.resume().catch(() => {}), new Promise((done) => win.setTimeout(done, 1500))]);
      if (audio.state != "running") { audio.close().catch(() => {}); return false; }
      const filters = BANDS.map((hz) => { const f = audio.createBiquadFilter(); f.type = "peaking"; f.frequency.value = hz; f.Q.value = 0.8; f.gain.value = 0; return f; });
      [first, ...filters, audio.destination].reduce((a, b) => (a.connect(b), b));
      this.rig = { audio, first, filters, playing: new Set(), timer: 0 };
      this.tune(wanted() || [0, 0, 0, 0, 0]);
      return true;
    })().catch(() => false).finally(() => { this.making = null; }));
  }
  tune(bands) {
    const { audio, first, filters } = this.rig, now = audio.currentTime;
    filters.forEach((f, i) => f.gain.setTargetAtTime(bands[i], now, 0.03));
    first.gain.setTargetAtTime(10 ** (-0.7 * Math.max(0, ...bands) / 20), now, 0.03); // room for what is raised, otherwise it crackles
  }
  // No sound, no work.
  wake() { const { rig } = this; this.contentWindow.clearTimeout(rig.timer); return rig.audio.state == "suspended" ? rig.audio.resume().catch(() => {}) : Promise.resolve(); }
  rest(el) {
    const { rig } = this;
    rig.playing.delete(el);
    if (rig.playing.size) return;
    this.contentWindow.clearTimeout(rig.timer);
    rig.timer = this.contentWindow.setTimeout(() => { if (!rig.playing.size) rig.audio.suspend().catch(() => {}); }, 2000);
  }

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
  receiveMessage({ name, data }) { if (name == "dark") this.darken(); else if (name == "choose") { if (data) this.choose(data); else this.unchoose?.(); } else if (name == "equal") { if (this.rig) this.tune(data); for (const el of this.document.querySelectorAll("video,audio")) if (!el.paused) this.equalize(el).catch(() => {}); } else if (name == "laid") return this.laid(data); else if (name == "sheet") return this.sheet(); else if (name == "bars") return this.bars(data); else if (name == "marks") return this.marks(); }
  // Where on the page the words of a search are, from 0 to 1, for the ticks at its edge. The engine draws its own only on a scrollbar which is always seen.
  marks() {
    const { contentWindow: win, docShell } = this, control = docShell?.QueryInterface(Ci.nsIInterfaceRequestor).getInterface(Ci.nsISelectionDisplay)?.QueryInterface(Ci.nsISelectionController);
    if (!control || win.scrollMaxY <= win.scrollMinY) return null;
    const all = control.getSelection(Ci.nsISelectionController.SELECTION_FIND), one = control.getSelection(Ci.nsISelectionController.SELECTION_NORMAL), high = win.scrollMaxY - win.scrollMinY + win.innerHeight, step = Math.max(1, Math.ceil(all.rangeCount / 600)), at = new Set();
    const place = (range) => { const r = range.getBoundingClientRect(); return Math.round(((win.scrollY - win.scrollMinY + r.y + r.height / 2) / high) * 400) / 400; };
    for (let i = 0; i < all.rangeCount; i += step) at.add(place(all.getRangeAt(i)));
    return { at: [...at], now: one.rangeCount ? place(one.getRangeAt(0)) : -1 };
  }
  // What a person has taken off the pages of this site.
  async hideOwn() {
    const { document } = this;
    if (this.browsingContext.parent || !document?.documentURI?.startsWith("http")) return;
    const css = await this.sendQuery("hidden");
    if (css && document == this.document) this.cover(css);
  }
  cover(css) { this.contentWindow.windowUtils.loadSheetUsingURIString("data:text/css;charset=utf-8," + encodeURIComponent(css), this.contentWindow.windowUtils.USER_SHEET); }
  // One moves over the page and presses what has to go. The layer above it belongs to Velm: the page neither sees it nor gets the presses.
  choose(words) {
    this.unchoose?.();
    const { document: d, contentWindow: w } = this, layer = d.insertAnonymousContent(), { root } = layer;
    if (!root) return;
    const make = (name, css) => { const el = d.createElement(name); el.setAttribute("style", css); root.append(el); return el; };
    const net = make("div", "position:fixed;inset:0;pointer-events:auto;cursor:crosshair"), frame = make("div", "position:fixed;display:none;pointer-events:none;box-sizing:border-box;border:2px solid #2f8fa8;border-radius:10px;background:rgba(47,143,168,.22)");
    const hint = make("div", "position:fixed;left:50%;top:18px;translate:-50% 0;pointer-events:none;padding:10px 16px;border-radius:14px;background:#16262d;color:#fff;font:500 14px/1.3 'Segoe UI',sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)");
    hint.textContent = words;
    let el = null, x = -1, y = -1, waits = 0;
    const own = (at) => {
      net.style.pointerEvents = "none";
      let found = d.elementFromPoint(...at);
      net.style.pointerEvents = "auto";
      if (!found || found == d.documentElement || found == d.body) return null;
      // A window is held above the page; else what is pressed, with the wraps of the same size around it.
      for (let up = found; up && up != d.body; up = up.parentElement) if (/fixed|sticky/.test(w.getComputedStyle(up).position)) return up;
      for (let up = found.parentElement; up && up != d.body && up != d.documentElement; up = up.parentElement) { const a = found.getBoundingClientRect(), b = up.getBoundingClientRect(); if (b.width * b.height > a.width * a.height * 1.15) break; found = up; }
      const r = found.getBoundingClientRect();
      return r.width * r.height > w.innerWidth * w.innerHeight * 0.9 ? null : found; // the whole page is not a window
    };
    const show = () => {
      waits = 0;
      el = x < 0 ? null : own([x, y]);
      const r = el?.getBoundingClientRect();
      frame.style.display = r ? "block" : "none";
      if (r) Object.assign(frame.style, { left: r.x + "px", top: r.y + "px", width: r.width + "px", height: r.height + "px" });
    };
    const end = () => { if (!this.unchoose) return; this.unchoose = null; for (const t of ["mousemove", "mousedown", "mouseup", "click", "keydown", "contextmenu"]) w.removeEventListener(t, on, true); w.removeEventListener("pagehide", end); try { d.removeAnonymousContent(layer); } catch { /* it went with the page */ } };
    const on = (event) => {
      if (event.type == "keydown" && event.key != "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type == "keydown" || event.type == "contextmenu") { end(); return void this.sendAsyncMessage("picked", null); }
      if (event.type == "mousemove") { x = event.clientX; y = event.clientY; waits ||= w.requestAnimationFrame(show); return; }
      if (event.type != "click") return;
      x = event.clientX; y = event.clientY;
      show();
      if (!el) return;
      const locked = [d.documentElement, d.body].some((e) => e && /hidden|clip/.test(w.getComputedStyle(e).overflowY)), it = { css: this.wayTo(el), free: locked && /fixed/.test(w.getComputedStyle(el).position) };
      end();
      this.sendQuery("picked", it).then((ok) => { if (ok && this.document == d) this.cover(it.css + "{display:none!important}" + (it.free ? "html,body{overflow:auto!important}" : "")); }).catch(() => {});
    };
    for (const t of ["mousemove", "mousedown", "mouseup", "click", "keydown", "contextmenu"]) w.addEventListener(t, on, true);
    w.addEventListener("pagehide", end);
    this.unchoose = end;
  }
  // A name which finds the same thing on the next visit: an id or classes made by people, else its place among the neighbours.
  wayTo(el) {
    const { document: d } = this, { CSS } = this.contentWindow, human = (n) => n.length < 40 && !/\d{3}|[A-Z]{2}.*\d|^[a-z]{1,2}\d/.test(n), one = (s) => { try { return d.querySelectorAll(s).length == 1; } catch { return false; } };
    const parts = [];
    for (let e = el; e && e != d.documentElement; e = e.parentElement) {
      const tag = CSS.escape(e.localName), names = [...e.classList].filter(human).slice(0, 3).map((c) => "." + CSS.escape(c)).join("");
      for (const s of [e.id && human(e.id) && "#" + CSS.escape(e.id), names && tag + names]) if (s && one([s, ...parts].join(">"))) return [s, ...parts].join(">");
      parts.unshift(e == d.body ? "body" : tag + names + ":nth-child(" + (1 + [...(e.parentNode?.children || [])].indexOf(e)) + ")");
    }
    return parts.join(">");
  }
  // How large the whole page is and which part of it is seen, for a picture of it.
  sheet() {
    const { document: d, contentWindow: w } = this, e = d.scrollingElement || d.documentElement;
    return { x: w.scrollX, y: w.scrollY, w: Math.min(w.innerWidth, d.documentElement.clientWidth || w.innerWidth), h: w.innerHeight, width: Math.max(e.scrollWidth, e.clientWidth), height: Math.max(e.scrollHeight, w.innerHeight), dpr: w.devicePixelRatio };
  }
  // How high the bar at the bottom of the page is (a player, the field of a chat, "Order"), where the island would stand: `spots` are the x of its middle.
  // What scrolls away by itself is no bar, and neither is what cannot be used.
  bars(spots) {
    const { document: d, contentWindow: w } = this, root = d.scrollingElement || d.documentElement, H = w.innerHeight, most = Math.min(H * 0.35, 260), scrolls = root.scrollHeight > H + 4;
    const USED = "a[href],button,input,textarea,select,video,audio,iframe,[role=button],[role=textbox],[role=slider],[contenteditable]";
    const under = (x, y) => {
      let el = d.elementFromPoint(x, y), best = null, top = H, held = false;
      for (let inner; (inner = el?.openOrClosedShadowRoot?.elementFromPoint(x, y)) && inner != el; ) el = inner;
      for (; el && el != d.documentElement; el = el.flattenedTreeParentNode) {
        if (el.nodeType != 1) continue;
        const how = w.getComputedStyle(el), r = el.getBoundingClientRect();
        if (/auto|scroll/.test(how.overflowY) && el.scrollHeight > el.clientHeight + 4 && !(el == d.body && scrolls) && el.localName != "textarea") break;
        if (how.position == "fixed" || how.position == "sticky") held = true;
        if (r.height && H - r.top <= most && r.top < top) { best = el; top = r.top; }
        if (held && how.position == "fixed") { el = null; break; }
      }
      // Broken off at something that scrolls, or the whole page does: only what is held in its place counts.
      return best && (held || (!el || el == d.documentElement) && !scrolls) && (best.matches(USED) || best.querySelector(USED)) ? H - top : 0;
    };
    return spots.map((x) => Math.round(Math.max(0, ...[-70, 0, 70].flatMap((dx) => [14, 34, 56].map((dy) => (x + dx > 0 && x + dx < w.innerWidth ? under(x + dx, H - dy) : 0))))));
  }
  // Answers when the page has its new width and has been drawn with it.
  async laid(width) {
    const { contentWindow: win } = this, frame = () => new Promise((done) => win.requestAnimationFrame(done));
    if (!win) return; // closed in this very moment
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
    if (type == "DOMDocElementInserted") { this.tellPainted(); this.hideOwn().catch(() => {}); }
    if (type == "DOMDocElementInserted") return void this.hideAds().catch(() => {}); // the page went away meanwhile
    if (type == "DOMContentLoaded") { this.tellTheme(); return this.darken(); }
    if (type == "play") {
      if (target.localName == "video" && target.videoWidth) this.sendAsyncMessage("video");
      if (this.led.has(target)) this.rig.playing.add(target);
      if (this.rig || wanted()?.some(Boolean)) this.equalize(target).catch(() => {});
    }
  }
}
