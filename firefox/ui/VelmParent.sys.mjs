/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, { VelmAds: "chrome://browser/content/velm/VelmAds.sys.mjs" });

export class VelmParent extends JSWindowActorParent {
  receiveMessage({ name, data }) {
    // Which rules a page gets depends on its real address, not on what it says.
    if (name == "ads") { try { return lazy.VelmAds.hiding(this.manager.documentPrincipal.host); } catch { return null; } }
    const browser = this.browsingContext?.top.embedderElement;
    browser?.documentGlobal.velm?.heard?.(browser, name, name == "theme" ? (/^#[0-9a-f]{6}$/.test(data) ? data : null) : data === true);
  }
}
