/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, { VelmAds: "chrome://browser/content/velm/VelmAds.sys.mjs", VelmHide: "chrome://browser/content/velm/VelmHide.sys.mjs" });

export class VelmParent extends JSWindowActorParent {
  receiveMessage({ name, data }) {
    // Which rules a page gets depends on its real address, not on what it says.
    if (name == "ads") { try { return lazy.VelmAds.hiding(this.manager.documentPrincipal.host); } catch { return null; } }
    if (name == "hidden") { try { return lazy.VelmHide.sheet(this.manager.documentPrincipal.host); } catch { return ""; } }
    if (name == "picked") { const b = this.browsingContext == this.browsingContext?.top && this.browsingContext.embedderElement; let host = ""; try { host = this.manager.documentPrincipal.host; } catch { /* not a site */ } return b ? b.documentGlobal.velm?.picked?.(b, host, data) : null; }
    const browser = this.browsingContext?.top.embedderElement;
    browser?.documentGlobal.velm?.heard?.(browser, name, name == "theme" ? (/^#[0-9a-f]{6}$/.test(data) ? data : null) : data === true);
  }
}
