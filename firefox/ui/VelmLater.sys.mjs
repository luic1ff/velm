/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The shelf "Later": sites put aside. One small file in the profile, the same for all windows. Private windows never write here.
// A site may have a time to speak up (due). Then it goes to the top, and one window says so (told).
import { setTimeout, clearTimeout } from "resource://gre/modules/Timer.sys.mjs";
const MOST = 200;
const file = () => PathUtils.join(PathUtils.profileDir, "velm-later.json");
let list = [], loading = null, clock = 0, ripe = [];
const site = (i) => i && /^https?:/.test(i.url), text = (s, most = 300) => String(s || "").slice(0, most);
const timed = ({ due, told }) => (Number(due) > 0 ? { due: Number(due), ...(told && { told: true }) } : {});
// A site, or a whole group of tabs: its address is only a name for it, the real ones are inside.
function clean(i) {
  if (site(i)) return { url: i.url, title: text(i.title), time: Number(i.time) || 0, ...timed(i) };
  if (!i || !/^group:\w+$/.test(i.url) || !Array.isArray(i.tabs)) return null;
  const tabs = i.tabs.filter(site).slice(0, 100).map(({ url, title }) => ({ url, title: text(title) }));
  return tabs.length ? { url: i.url, title: text(i.title, 60), time: Number(i.time) || 0, tone: /^\w+$/.test(i.tone) ? i.tone : "blue", tabs, ...timed(i) } : null;
}

export const VelmLater = {
  TOPIC: "velm-later",
  DUE: "velm-later-due",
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
  changed() { this.version++; Services.obs.notifyObservers(null, this.TOPIC); this.ring(); },
  // A computer that slept wakes up with its timers late, so while something waits the time is looked at every minute.
  ring() {
    clearTimeout(clock);
    const now = Date.now(), waits = list.filter((i) => i.due && !i.told), come = waits.filter((i) => i.due <= now);
    if (come.length) {
      for (const i of come) i.told = true;
      list = [...come, ...list.filter((i) => !come.includes(i))];
      ripe.push(...come);
      this.save(); // comes back here for the rest
      return Services.obs.notifyObservers(null, this.DUE);
    }
    if (waits.length) clock = setTimeout(() => this.ring(), Math.min(60000, Math.max(20, Math.min(...waits.map((i) => i.due)) - now)));
  },
  // Whoever asks first says it.
  takeRipe() { const all = ripe.filter((i) => list.includes(i)); ripe = []; return all; },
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
  // What was taken away is given back with its places, for putBack.
  async remove(...urls) {
    await this.load();
    const gone = list.map((item, at) => ({ at, item })).filter((g) => urls.includes(g.item.url));
    if (!gone.length) return gone;
    list = list.filter((i) => !urls.includes(i.url));
    this.save();
    return gone;
  },
  async putBack(gone) {
    await this.load();
    const next = [...list];
    for (const { at, item } of gone) if (!next.some((i) => i.url == item.url)) next.splice(at, 0, item);
    list = next.slice(0, MOST);
    this.save();
  },
  async swap(a, b) {
    await this.load();
    const [x, y] = [a, b].map((url) => list.findIndex((i) => i.url == url));
    if (x < 0 || y < 0 || x == y) return;
    list = list.with(x, list[y]).with(y, list[x]);
    this.save();
  },
  async remind(url, due) {
    await this.load();
    const at = list.findIndex((i) => i.url == url);
    if (at < 0) return;
    const { due: was, told, ...item } = list[at];
    list = list.with(at, { ...item, ...timed({ due }) });
    this.save();
  },
};
