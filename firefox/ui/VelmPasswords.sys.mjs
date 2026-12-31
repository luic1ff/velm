/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The saved passwords. The engine keeps them, here is what the card of Velm asks for.
// The list never carries a password: only one at a time leaves this file, after Windows has made sure who is asking.
const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  LoginHelper: "resource://gre/modules/LoginHelper.sys.mjs",
  PasswordGenerator: "resource://gre/modules/shared/PasswordGenerator.sys.mjs",
});
const FOR = 5 * 60000; // asked once, one is not asked again for five minutes
let until = 0;

const all = async () => lazy.LoginHelper.getAllUserFacingLogins();
const byId = async (id) => (await all()).find((l) => l.guid == id);

export const VelmPasswords = {
  TOPIC: "passwordmgr-storage-changed",

  // Weak ones are marked: too short or too plain, or the same on several sites. Only the marks leave, everything is told on this computer.
  async list() {
    const logins = await all(), places = new Map();
    for (const l of logins) places.set(l.password, (places.get(l.password) || new Set()).add(l.origin));
    const plain = (w) => w.length < 8 || /^\d{1,11}$/.test(w) || new Set(w).size < 4;
    return logins.map((l) => ({ same: places.get(l.password).size, plain: plain(l.password), id: l.guid, url: /^https?:/.test(l.origin) ? l.origin : "https://" + (l.displayOrigin || l.origin).replace(/^\w+:\/\//, ""), title: l.username, user: l.username }));
  },

  async sure(window, text) {
    const { isAuthorized } = await lazy.LoginHelper.requestReauth(window.gBrowser.selectedBrowser, until, text, "Velm", "velm");
    if (isAuthorized) until = Math.max(until, Date.now() + FOR);
    return isAuthorized;
  },

  async password(window, id, text) { return (await this.sure(window, text)) ? (await byId(id))?.password ?? null : null; },
  async user(id) { return (await byId(id))?.username ?? ""; },

  // Windows keeps what is copied in its history (Win+V): a password is marked as not for it.
  copy(window, text) {
    const C = Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper);
    C.copyString(text, window.browsingContext.currentWindowContext, C.Sensitive);
  },

  make: () => lazy.PasswordGenerator.generatePassword({ length: 18 }),

  // Returns what is wrong: "site", "password", "twin", or nothing.
  async save({ id, site, user, password }) {
    user = String(user ?? "").trim(); password = String(password ?? "");
    if (id) {
      const old = await byId(id);
      if (!old) return "site";
      const next = old.clone();
      next.username = user;
      if (password) { next.password = password; next.QueryInterface(Ci.nsILoginMetaInfo).timePasswordChanged = Date.now(); }
      if ((await all()).some((l) => l.guid != id && l.origin == old.origin && l.httpRealm == old.httpRealm && l.username == user)) return "twin";
      await Services.logins.modifyLoginAsync(old, next);
      return "";
    }
    let origin = "";
    try {
      const uri = Services.io.newURI(/^https?:\/\//i.test(site.trim()) ? site.trim() : "https://" + site.trim());
      if (uri.host.includes(".") || uri.host.includes(":") || uri.host == "localhost") origin = uri.prePath.replace(/\/\/[^@/]*@/, "//");
    } catch { /* not an address */ }
    if (!origin) return "site";
    if (!password) return "password";
    if ((await all()).some((l) => l.origin == origin && l.username == user)) return "twin";
    const login = Cc["@mozilla.org/login-manager/loginInfo;1"].createInstance(Ci.nsILoginInfo);
    login.init(origin, "", null, user, password, "", "");
    await Services.logins.addLoginAsync(login);
    return "";
  },

  async remove(id) { const l = await byId(id); if (l) await Services.logins.removeLoginAsync(l); },

  // The words "Manage passwords" of the engine lead to the card of Velm, not to its own page.
  lead() {
    const { LoginHelper } = lazy, was = LoginHelper.openPasswordManager;
    if (was.velm) return;
    LoginHelper.openPasswordManager = function (window, ...rest) { const w = window?.velm ? window : Services.wm.getMostRecentWindow("navigator:browser"); if (w?.velm?.commands?.popup) { if (w.velm.popup?.kind != "library") w.velm.commands.popup("library:passwords"); } else was.call(this, window, ...rest); };
    LoginHelper.openPasswordManager.velm = true;
  },
};
