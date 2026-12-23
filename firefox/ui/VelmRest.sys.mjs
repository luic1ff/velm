/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The engine keeps a lot of what it no longer needs, most of all after the start. When nobody has touched the computer for a while,
   and nothing plays, it is asked to give the memory back: then nobody sees the short pause. */
const QUIET = 60, OFTEN = 5 * 60 * 1000;
let started = false, last = 0;

export const VelmRest = {
  start() {
    if (started) return;
    started = true;
    Cc["@mozilla.org/widget/useridleservice;1"].getService(Ci.nsIUserIdleService).addIdleObserver({
      observe(subject, topic) {
        if (topic != "idle" || Date.now() - last < OFTEN) return;
        for (const w of Services.wm.getEnumerator("navigator:browser")) if (w.gBrowser?.tabs.some((t) => t.soundPlaying)) return;
        last = Date.now();
        VelmRest.now();
      },
    }, QUIET);
  },
  now() { Services.obs.notifyObservers(null, "memory-pressure", "heap-minimize"); },
};
