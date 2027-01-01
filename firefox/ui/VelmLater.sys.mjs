/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The shelf "Later": sites put aside. One small file in the profile, the same for all windows. Private windows never write here.
const MOST = 200;
const file = () => PathUtils.join(PathUtils.profileDir, "velm-later.json");
let list = [], loading = null;
const site = (i) => i && /^https?:/.test(i.url), text = (s, most = 300) => String(s || "").slice(0, most);
// A site, or a whole group of tabs: its address is only a name for it, the real ones are inside.
function clean(i) {
  if (site(i)) return { url: i.url, title: text(i.title), time: Number(i.time) || 0 };
  if (!i || !/^group:\w+$/.test(i.url) || !Array.isArray(i.tabs)) return null;
  const tabs = i.tabs.filter(site).slice(0, 100).map(({ url, title }) => ({ url, title: text(title) }));
  return tabs.length ? { url: i.url, title: text(i.title, 60), time: Number(i.time) || 0, tone: /^\w+$/.test(i.tone) ? i.tone : "blue", tabs } : null;
}

export const VelmLater = {
  TOPIC: "velm-later",
  version: 0, // grows with every change; 0 is an empty shelf that was never touched

  get list() { return list; },

  load() {
    return (loading ||= (async () => {
      try {
        const kept = await IOUtils.readJSON(file());
        list = (Array.isArray(kept) ? kept : []).map(clean).filter(Boolean).slice(0, MOST);
      } catch (e) {
        if (e.name != "NotFoundError") { console.error("velm: shelf", e.message); await IOUtils.move(file(), file() + ".broken").catch(() => {}); }
      }
      if (list.length) this.changed();
    })());
  },
  changed() { this.version++; Services.obs.notifyObservers(null, this.TOPIC); },
  save() {
    this.changed();
    return IOUtils.writeJSON(file(), list, { tmpPath: file() + ".tmp" }).catch((e) => console.error("velm: shelf", e.message));
  },

  get room() { return MOST - list.length; },
  clean,
  // One or several at once, the first of them on top.
  async add(...items) {
    await this.load();
    const now = Date.now(), urls = new Set(), fresh = items.map((i) => clean({ ...i, time: now })).filter((i) => i && !urls.has(i.url) && urls.add(i.url));
    list = [...fresh, ...list.filter((i) => !urls.has(i.url))].slice(0, MOST);
    this.save();
  },
  async remove(...urls) {
    await this.load();
    const left = list.filter((i) => !urls.includes(i.url));
    if (left.length == list.length) return;
    list = left;
    this.save();
  },
};
