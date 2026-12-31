/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Windows and banners a person has taken off the pages of a site. One small file in the profile: host → [{ css: selector, free: the page may scroll again }].
const file = () => PathUtils.join(PathUtils.profileDir, "velm-hidden.json"), MOST = 40;
let sites = {}, loading = null;
const good = (s) => typeof s == "string" && s.length < 600 && !/[{}<]|\/\*/.test(s);
const save = () => IOUtils.writeJSON(file(), sites, { tmpPath: file() + ".tmp" }).catch((e) => console.error("velm: hidden", e.message));

export const VelmHide = {
  load() {
    return (loading ||= IOUtils.readJSON(file()).then((kept) => {
      for (const [host, list] of Object.entries(kept || {})) if (Array.isArray(list)) sites[host] = list.filter((i) => good(i?.css)).map(({ css, free }) => ({ css, free: !!free })).slice(0, MOST);
    }, (e) => { if (e.name != "NotFoundError") console.error("velm: hidden", e.message); }));
  },
  count: (host) => (Object.hasOwn(sites, host) ? sites[host].length : 0),
  async sheet(host) {
    await this.load();
    const list = Object.hasOwn(sites, host) ? sites[host] : [];
    return list.length ? list.map((i) => i.css + "{display:none!important}").join("\n") + (list.some((i) => i.free) ? "\nhtml,body{overflow:auto!important}" : "") : "";
  },
  async add(host, { css, free }) {
    await this.load();
    if (!host || !good(css)) return false;
    sites[host] = [...(Object.hasOwn(sites, host) ? sites[host] : []).filter((i) => i.css != css), { css, free: !!free }].slice(-MOST);
    await save();
    return true;
  },
  async drop(host) { await this.load(); delete sites[host]; await save(); },
};
