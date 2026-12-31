/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The shelf "Later": sites put aside. One small file in the profile, the same for all windows. Private windows never write here.
const MOST = 200;
const file = () => PathUtils.join(PathUtils.profileDir, "velm-later.json");
let list = [], loading = null;

export const VelmLater = {
  TOPIC: "velm-later",
  version: 0, // grows with every change; 0 is an empty shelf that was never touched

  get list() { return list; },

  load() {
    return (loading ||= (async () => {
      try {
        const kept = await IOUtils.readJSON(file());
        list = (Array.isArray(kept) ? kept : []).filter((i) => i && /^https?:/.test(i.url)).map(({ url, title, time }) => ({ url, title: String(title || ""), time: Number(time) || 0 })).slice(0, MOST);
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

  async add({ url, title }) {
    await this.load();
    list = [{ url, title: String(title || "").slice(0, 300), time: Date.now() }, ...list.filter((i) => i.url != url)].slice(0, MOST);
    this.save();
  },
  async remove(url) {
    await this.load();
    const left = list.filter((i) => i.url != url);
    if (left.length == list.length) return;
    list = left;
    this.save();
  },
};
