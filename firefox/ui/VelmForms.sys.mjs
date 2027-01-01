/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The addresses and bank cards which are written into forms. The engine keeps them, numbers of cards are locked by Windows; here is what the card of Velm asks for.
// The list never carries a whole number: one at a time leaves this file, after Windows has made sure who is asking. The code from the back of a card is not kept at all.
const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  formAutofillStorage: "resource://autofill/FormAutofillStorage.sys.mjs",
  CreditCard: "resource://gre/modules/CreditCard.sys.mjs",
  OSKeyStore: "resource://gre/modules/OSKeyStore.sys.mjs",
  VelmPasswords: "chrome://browser/content/velm/VelmPasswords.sys.mjs",
});
const ADDRESS = ["name", "tel", "email", "street-address", "address-level2", "postal-code"], NAMES = { visa: "Visa", mastercard: "Mastercard", amex: "American Express", mir: "Мир", discover: "Discover", jcb: "JCB", unionpay: "UnionPay", diners: "Diners Club", cartebancaire: "Carte Bancaire" };
const store = async (kind) => { await lazy.formAutofillStorage.initialize(); return lazy.formAutofillStorage[kind == "cards" ? "creditCards" : "addresses"]; };
const country = () => { try { return new Intl.Locale(Services.locale.regionalPrefsLocales[0]).maximize().region || ""; } catch { return ""; } };
// Mir has numbers of its own, which the engine does not know by name.
const typeOf = (c) => NAMES[c["cc-type"]] || "";
const last = (number) => String(number || "").replace(/\D/g, "").slice(-4);

export const VelmForms = {
  TOPIC: "formautofill-storage-changed",

  async list(kind) {
    const all = await (await store(kind)).getAll();
    if (kind == "cards") return all.map((c) => ({ kind, id: c.guid, title: [typeOf(c), "•• " + last(c["cc-number"])].filter(Boolean).join(" "), name: c["cc-name"] || "", month: c["cc-exp-month"] || 0, year: c["cc-exp-year"] || 0, tail: last(c["cc-number"]) }));
    return all.map((a) => ({ kind, id: a.guid, title: a.name || a["street-address"] || a.email || a.tel || "", more: [a["street-address"], a["address-level2"]].filter(Boolean).join(", ").replace(/\n/g, ", "), fields: Object.fromEntries(ADDRESS.map((f) => [f, String(a[f] ?? "")])) }));
  },

  async number(window, id, text) {
    if (!(await lazy.VelmPasswords.sure(window, text))) return null;
    const card = await (await store("cards")).get(id);
    return card?.["cc-number-encrypted"] ? lazy.OSKeyStore.decrypt(card["cc-number-encrypted"], "formautofill_cc") : null;
  },

  // Returns what is wrong: "empty", "number", "date", or nothing.
  async save(kind, { id, fields }) {
    const it = {}, text = (k) => String(fields[k] ?? "").trim().slice(0, 500), box = await store(kind);
    if (kind == "cards") {
      const number = text("cc-number").replace(/[\s-]/g, ""), date = text("date").match(/^(\d{1,2})\s*[/.\- ]\s*(\d{2}|\d{4})$/);
      if (number ? !lazy.CreditCard.isValidNumber(number) : !id) return "number"; // the engine takes an empty number for a right one
      if (!date || +date[1] < 1 || +date[1] > 12) return "date";
      Object.assign(it, { "cc-name": text("cc-name"), "cc-exp-month": +date[1], "cc-exp-year": date[2].length == 2 ? 2000 + +date[2] : +date[2] });
      if (number) it["cc-number"] = number;
    } else {
      for (const f of ADDRESS) it[f] = text(f);
      if (!Object.values(it).some(Boolean)) return "empty";
      if (!id) it.country = country();
    }
    if (id) await box.update(id, it, true); else await box.add(it);
    return "";
  },

  async remove(kind, id) { (await store(kind)).remove(id); },
};
