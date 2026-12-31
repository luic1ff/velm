/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The engine keeps a lot of what it no longer needs, most of all after the start. When nobody has touched the computer for a while,
   and nothing plays, it is asked to give the memory back: then nobody sees the short pause. */
const QUIET = 60, SOON = 10, OFTEN = 5 * 60 * 1000;
/* Pages nobody has looked at for two hours are put to sleep, with eight gigabytes or less after half an hour: the tab stays, a click loads the page again where it was.
   Not the pinned ones, not those with sound or a call, and the engine itself refuses where something would be lost. */
const SMALL = 8.6e9, FORGOTTEN = 2 * 60 * 60 * 1000, SOONER = 30 * 60 * 1000, LOW = 10 * 60 * 1000;
let started = false, last = 0, timer = null;

export const VelmRest = {
  low: false, // the battery is running out: pages are put to sleep after ten minutes
  start() {
    if (started) return;
    started = true;
    const idle = Cc["@mozilla.org/widget/useridleservice;1"].getService(Ci.nsIUserIdleService);
    // Now and then the engine renews its lists for safety. It works on them for half a minute more, and some forty megabytes stay behind: they go at the first ten quiet seconds after that.
    let waits = false;
    const later = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer), once = { observe(subject, topic) {
      if (topic != "idle") return;
      idle.removeIdleObserver(once, SOON);
      waits = false;
      if (!VelmRest.plays()) VelmRest.now();
    } };
    Services.obs.addObserver(() => later.initWithCallback(() => {
      if (waits) return;
      waits = true;
      idle.addIdleObserver(once, SOON);
    }, 45000, Ci.nsITimer.TYPE_ONE_SHOT), "remote-settings:changes-poll-end");
    idle.addIdleObserver({
      observe(subject, topic) {
        if (topic != "idle" || Date.now() - last < OFTEN) return;
        if (VelmRest.plays()) return;
        last = Date.now();
        VelmRest.now();
      },
    }, QUIET);
    timer = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer);
    timer.initWithCallback(() => VelmRest.sleep(), OFTEN, Ci.nsITimer.TYPE_REPEATING_SLACK);
  },
  async sleep(longer = VelmRest.low ? LOW : Services.sysinfo.getProperty("memsize") > SMALL ? FORGOTTEN : SOONER) {
    for (const w of Services.wm.getEnumerator("navigator:browser")) for (const tab of [...(w.gBrowser?.tabs ?? [])]) {
      const b = tab.linkedBrowser;
      if (tab.selected || !tab.linkedPanel || tab.pinned || tab.splitview || tab.soundPlaying || tab.hasAttribute("busy") || tab.hasAttribute("pictureinpicture") || b._sharingState?.webRTC?.sharing || !/^https?:/.test(b.currentURI.spec) || Date.now() - tab.lastAccessed < longer) continue;
      try { await w.gBrowser.prepareDiscardBrowser(tab); if (!tab.selected && !tab.closing) w.gBrowser.discardBrowser(tab); } catch (e) { console.error(e); }
    }
  },
  plays: () => [...Services.wm.getEnumerator("navigator:browser")].some((w) => w.gBrowser?.tabs.some((t) => t.soundPlaying)),
  now() { Services.obs.notifyObservers(null, "memory-pressure", "heap-minimize"); },
};
