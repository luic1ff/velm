/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Back and forward by a finger: the page goes along with it and uncovers an arrow at the edge.
// On a touchpad the engine tells how far two fingers have gone (it asks first whether the page itself can be scrolled that way); on a touch screen the finger has to come from the very edge.
const EDGE = 24, FAR = 110, START = 10;
const SETTLE = "cubic-bezier(.22,1,.36,1)";
const ARROW = { 1: "M11 4.500 6.500 9 11 13.500", "-1": "M7 4.500 11.500 9 7 13.500" };

export function attachSwipe(window, { back, forward, can, still }) {
  const { document, gBrowser, gGestureSupport, gHistorySwipeAnimation } = window, HTML = "http://www.w3.org/1999/xhtml", SVG = "http://www.w3.org/2000/svg";
  let now = null;

  // To the right is back, to the left is forward.
  const allowed = (way) => (way > 0 ? can.back() : can.forward());
  // The page goes with the finger at first, then slower and slower.
  const soft = (px) => (px <= FAR ? px : FAR + (px - FAR) * 0.45);

  function begin() {
    drop();
    const panel = gBrowser.selectedTab.linkedPanel && document.getElementById(gBrowser.selectedTab.linkedPanel), page = panel?.querySelector(".browserContainer");
    if (!page) return;
    now = { panel, page, x: 0, way: 0, sign: null };
    panel.setAttribute("velm-slide", "");
  }
  function point(way) {
    now.sign?.remove();
    const box = now.panel.getBoundingClientRect(), sign = document.createElementNS(HTML, "div"), svg = document.createElementNS(SVG, "svg"), path = document.createElementNS(SVG, "path");
    sign.className = "velm-swipe";
    svg.setAttribute("viewBox", "0 0 18 18");
    path.setAttribute("d", ARROW[way]);
    svg.append(path);
    sign.append(svg);
    sign.style.top = box.top + box.height / 2 - 21 + "px";
    sign.style.left = (way > 0 ? box.left + 18 : box.right - 60) + "px";
    document.getElementById("browser").before(sign);
    Object.assign(now, { sign, way });
  }
  function move(px) {
    if (!now || now.gone) return;
    const way = Math.sign(px);
    if (!way || !allowed(way)) px = 0;
    else if (way != now.way) point(way);
    now.x = Math.sign(px) * soft(Math.abs(px));
    if (!still()) now.page.style.translate = now.x + "px 0";
    if (!now.sign) return;
    const part = Math.min(1, Math.abs(px) / FAR);
    now.sign.style.opacity = part;
    now.sign.style.scale = 0.6 + part * 0.4;
    now.sign.toggleAttribute("ready", part == 1);
  }
  function drop() {
    if (!now) return;
    const { page, panel, sign } = now;
    page.style.translate = page.style.opacity = "";
    panel.removeAttribute("velm-slide");
    sign?.remove();
    now = null;
  }
  // Not far enough: the page comes back to its place.
  function release() {
    if (!now || now.gone) return;
    const it = now;
    it.gone = true;
    if (!it.x || still()) return drop();
    it.sign?.animate([{ opacity: it.sign.style.opacity }, { opacity: 0 }], { duration: 180, fill: "forwards" });
    it.page.style.translate = "";
    it.page.animate([{ translate: it.x + "px 0" }, { translate: "0 0" }], { duration: 340, easing: SETTLE }).finished.catch(() => {}).then(() => { if (now == it) drop(); });
  }
  // The old page goes on the same way and melts, the next one comes from the other side.
  async function go(way) {
    if (!allowed(way)) return release();
    const it = now, act = () => (way > 0 ? back() : forward());
    if (!it || it.gone || still()) { drop(); return act(); }
    it.gone = true;
    const { page } = it, tab = gBrowser.selectedTab;
    await page.animate([{ translate: it.x + "px 0", opacity: 1 }, { translate: it.x + way * 90 + "px 0", opacity: 0 }], { duration: 150, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    if (now != it) return;
    const came = new Promise((done) => {
      const heard = { onLocationChange(browser, progress) { if (progress.isTopLevel && browser == tab.linkedBrowser) end(); } };
      const clock = window.setTimeout(() => end(), 900), end = () => { window.clearTimeout(clock); gBrowser.removeTabsProgressListener(heard); window.setTimeout(done, 60); };
      gBrowser.addTabsProgressListener(heard);
    });
    act();
    await came;
    page.getAnimations().forEach((a) => a.cancel());
    if (now == it) drop();
    page.animate([{ translate: way * -46 + "px 0", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 380, easing: SETTLE });
  }

  // ---- a touchpad
  Object.assign(gHistorySwipeAnimation, {
    startAnimation: begin,
    updateAnimation: ({ delta }) => move(delta * 4 * FAR), // a quarter is where the engine decides that it was meant
    isAnimationRunning: () => !!now,
    stopAnimation: release,
    canGoBack: can.back,
    canGoForward: can.forward,
  });
  const { onSwipe } = gGestureSupport;
  gGestureSupport.onSwipe = function (event) {
    if (event.direction == event.DIRECTION_LEFT) go(1);
    else if (event.direction == event.DIRECTION_RIGHT) go(-1);
    else onSwipe.call(this, event);
  };

  // ---- a finger on the screen
  let touch = null;
  const area = gBrowser.tabbox;
  area.addEventListener("touchstart", (event) => {
    touch = null;
    const [t] = event.touches, panel = event.touches.length == 1 && document.getElementById(gBrowser.selectedTab.linkedPanel), box = panel && panel.getBoundingClientRect();
    if (!box || t.clientY < box.top || t.clientY > box.bottom) return;
    const way = t.clientX >= box.left && t.clientX < box.left + EDGE ? 1 : t.clientX <= box.right && t.clientX > box.right - EDGE ? -1 : 0;
    if (way && allowed(way)) touch = { way, x: t.clientX, y: t.clientY, last: t.clientX, at: event.timeStamp, speed: 0, on: false };
  }, { capture: true, passive: true });
  area.addEventListener("touchmove", (event) => {
    if (!touch) return;
    const [t] = event.touches, x = (t.clientX - touch.x) * touch.way, y = Math.abs(t.clientY - touch.y);
    if (event.touches.length > 1) { if (touch.on) release(); touch = null; return; }
    if (!touch.on) {
      if (y > START && y > x) { touch = null; return; }
      if (x < START) return;
      touch.on = true;
      begin();
    }
    event.preventDefault();
    event.stopPropagation();
    const passed = event.timeStamp - touch.at;
    if (passed > 0) { touch.speed = ((t.clientX - touch.last) * touch.way) / passed; touch.last = t.clientX; touch.at = event.timeStamp; }
    move(Math.max(0, x - START) * touch.way);
  }, { capture: true, passive: false });
  // Far enough, or a quick flick.
  const up = (event) => {
    const it = touch;
    touch = null;
    if (!it?.on) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.type == "touchend" && now && (Math.abs(now.x) >= FAR || (it.speed > 0.5 && Math.abs(now.x) > 24))) go(it.way); else release();
  };
  area.addEventListener("touchend", up, true);
  area.addEventListener("touchcancel", up, true);
}
