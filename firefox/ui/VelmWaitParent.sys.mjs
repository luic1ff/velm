/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// A site which does not answer is tried again by itself: soon at first, then less and less often. A form which was being sent is never sent twice without the person.
const WAITS = { dnsNotFound: [8, 30], proxyConnectFailure: [8, 30, 60], other: [8, 15, 30, 60, 60, 60] };
const LONG = 10 * 60 * 1000; // after that it is a new story
const tries = new WeakMap(); // browser → { url, count, at }

export class VelmWaitParent extends JSWindowActorParent {
  get browser() { const { browsingContext: c } = this; return c && c == c.top ? c.embedderElement : null; }
  get sends() {
    try { const { sessionHistory: h } = this.browsingContext; return !!h.getEntryAtIndex(h.index).postData; } catch { return false; }
  }
  receiveMessage({ name, data }) {
    const { browser } = this, velm = browser?.documentGlobal.velm;
    if (!velm?.waiting) return null;
    const url = /^about:(neterror|httpsonlyerror)/.test(this.manager.documentURI?.spec) && browser.currentURI.spec;
    if (!url) return null;
    if (name == "about") {
      const it = tries.get(browser), count = it?.url == url && Date.now() - it.at < LONG ? it.count : 0;
      return { ...velm.waiting(), left: this.sends ? 0 : (WAITS[data] || WAITS.other)[count] || 0, sends: this.sends };
    }
    if (name == "leave") { if (browser.canGoBack) browser.goBack(); else velm.commands.leaveOpen(browser); return null; }
    if (name == "again" || name == "now") {
      const it = tries.get(browser);
      // By hand it starts from the beginning.
      tries.set(browser, { url, count: name == "now" ? 0 : (it?.url == url ? it.count : 0) + 1, at: Date.now() });
      if (name == "now") Services.io.offline = false;
      if (name == "again" && this.sends) return null;
      browser.reload();
    }
    if (name == "find" && /^https?:/.test(url)) velm.commands.visit({ url: velm.waiting().search + encodeURIComponent(new URL(url).hostname.replace(/^www\./, "")) });
    return null;
  }
}
