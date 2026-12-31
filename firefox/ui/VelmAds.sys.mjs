/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Ads. The engine has a fast blocker of requests of its own, which sleeps without lists: here it gets EasyList (it comes with the other
   lists of Mozilla) and, for people who read Russian or Ukrainian, RU AdList. The rules which hide the empty places are read here too,
   VelmChild asks for them. The lists are taken apart once and kept in the profile until they change. */
const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  ContentClassifierRemoteSettingsClient: "moz-src:///toolkit/components/content-classifier/ContentClassifierRemoteSettingsClient.sys.mjs",
  RemoteSettings: "resource://services-settings/remote-settings.sys.mjs",
});

const SHIELD = "privacy.trackingprotection.enabled", CONTENT = "privacy.trackingprotection.content.protection.";
const LIST = "unwanted-content", PLACE = "disconnect-tracker-content", FEATURE = "trackers-content"; // the place in the engine which our list takes
const RU = "https://easylist-downloads.adblockplus.org/advblock.txt", DAY = 24 * 3600 * 1000, FORM = 1;
const file = (name) => PathUtils.join(PathUtils.profileDir, name);
const HIDING = "velm-ads.json", NET = "velm-ads.txt", RU_FILE = "velm-ads-ru.txt";

let ready = null, rules = null, service = null, reading = null;

// What the lists say about hiding: common selectors, those which some sites must not get, and those for single sites.
export async function takeApart(texts, pause = () => {}) {
  const net = [], common = new Set(), besides = new Map(), sites = {}, spare = {}, calm = { all: [], common: [] };
  const probe = new DOMParser().parseFromString("<p></p>", "text/html");
  const good = (s) => { if (/[{}]|\/\*|:-abp|:has-text|:contains/.test(s)) return false; try { probe.querySelector(s); return true; } catch { return false; } };
  const add = (box, host, s) => { if (/^[\w.*-]+$/.test(host)) (box[host] ||= []).push(s); };
  let n = 0;
  for (const text of texts) for (const raw of text.split("\n")) {
    if (++n % 4000 == 0) await pause();
    const line = raw.trim();
    if (!line || line[0] == "!" || line[0] == "[") continue;
    const at = /#(@?)([?$%]?)#/.exec(line);
    if (!at) {
      net.push(line);
      const quiet = /^@@\|\|([\w.-]+)\^?\$(?:[\w,~]*,)?(generichide|elemhide|ghide|ehide)\b/.exec(line);
      if (quiet) calm[/^g/.test(quiet[2]) ? "common" : "all"].push(quiet[1]);
      continue;
    }
    if (at[2]) continue; // scripts and long rules, the engine has nothing for them
    const s = line.slice(at.index + at[0].length), hosts = line.slice(0, at.index).toLowerCase().split(",").filter(Boolean);
    if (!good(s)) continue;
    const yes = hosts.filter((h) => h[0] != "~"), no = hosts.filter((h) => h[0] == "~").map((h) => h.slice(1));
    if (at[1]) { for (const h of yes) add(spare, h, s); continue; }
    for (const h of yes) add(sites, h, s);
    if (!yes.length) { common.add(s); if (no.length) for (const h of no) add(spare, h, s); }
  }
  // A selector taken back somewhere leaves the sheet which all pages share.
  for (const list of Object.values(spare)) for (const s of list) if (common.delete(s)) besides.set(s, 1);
  return { net: net.join("\n") + "\n", hiding: { common: sheet([...common]), besides: [...besides.keys()], sites, spare, calm } };
}
const sheet = (list) => { const out = []; for (let i = 0; i < list.length; i += 200) out.push(list.slice(i, i + 200).join(",") + "{display:none!important}"); return out.join("\n"); };

// a.b.example.co.uk, b.example.co.uk ... and example.* for lists which name a site in all countries.
export function namesOf(host) {
  const parts = host.split("."), out = [];
  for (let i = 0; i < parts.length; i++) out.push(parts.slice(i).join("."));
  for (let i = 0; i < parts.length - 1; i++) for (const cut of [1, 2]) if (parts.length - i > cut) out.push(parts.slice(i, parts.length - cut).join(".") + ".*");
  return out;
}
const collect = (box, names) => names.flatMap((n) => (Object.hasOwn(box, n) ? box[n] : []));

const idle = () => new Promise((done) => ChromeUtils.idleDispatch(done, { timeout: 200 }));
const readsRussian = () => [...Services.locale.requestedLocales, ...Services.prefs.getStringPref("intl.accept_languages", "").split(",")].some((l) => /^\s*(ru|uk|be|kk)\b/.test(l));

async function russian() {
  const path = file(RU_FILE), age = await IOUtils.stat(path).then((s) => Date.now() - s.lastModified, () => Infinity);
  if (age > 4 * DAY) {
    try {
      const answer = await fetch(RU, { credentials: "omit", referrerPolicy: "no-referrer" }), text = answer.ok ? await answer.text() : "";
      if (/^\[Adblock/.test(text)) await IOUtils.writeUTF8(path, text, { tmpPath: path + ".tmp" });
    } catch { /* no internet: the old one is better than none */ }
  }
  return IOUtils.readUTF8(path).catch(() => "");
}

// Reads the lists again if they have changed. Runs in quiet moments.
async function refresh() {
  const box = lazy.RemoteSettings("content-classifier-lists"), record = (await box.get()).find((r) => r.Name == LIST);
  if (!record?.attachment) return;
  const ru = readsRussian() ? await russian() : "", stamp = [FORM, record.attachment.hash, ru.length, /! Version: (\d+)/.exec(ru)?.[1]].join();
  if (rules?.stamp == stamp) return;
  const { buffer } = await box.attachments.download(record, { fallbackToCache: true });
  const { net, hiding } = await takeApart([new TextDecoder().decode(buffer), ru], idle);
  hiding.stamp = stamp;
  await IOUtils.writeUTF8(file(NET), net, { tmpPath: file(NET) + ".tmp" });
  await IOUtils.writeJSON(file(HIDING), hiding, { tmpPath: file(HIDING) + ".tmp" });
  use(hiding);
  service?.onListsChanged([PLACE], []);
}
const refreshOnce = () => (reading ||= refresh().catch((e) => console.error("velm: ads", e)).finally(() => { reading = null; }));

function use(next) {
  rules = next;
  Services.ppmm.sharedData.set("velm.ads", { stamp: next.stamp, common: next.common });
}

function turn() {
  const on = Services.prefs.getBoolPref(SHIELD, true), base = Services.prefs.getDefaultBranch(CONTENT);
  base.setStringPref("engines", FEATURE);
  base.setStringPref("engines.pbmode", FEATURE);
  base.setBoolPref("enabled", on);
  const all = Services.prefs.getDefaultBranch("privacy.");
  for (const name of ["query_stripping.enabled", "query_stripping.enabled.pbmode", "globalprivacycontrol.enabled"]) all.setBoolPref(name, on);
}

export const VelmAds = {
  start() {
    return (ready ||= (async () => {
      const { prototype: client } = lazy.ContentClassifierRemoteSettingsClient, { getListBytes, onSync, init } = client;
      client.init = function (it) { service = it; return init.call(this, it); };
      client.getListBytes = function (name) { return name == PLACE ? IOUtils.read(file(NET)).catch(() => new Uint8Array()) : getListBytes.call(this, name); };
      client.onSync = async function (event) { await onSync.call(this, event); refreshOnce(); };
      Services.prefs.addObserver(SHIELD, turn);
      turn();
      const kept = await IOUtils.readJSON(file(HIDING)).catch(() => null);
      if (kept?.stamp?.startsWith(FORM + ",")) use(kept);
      setTimeout(refreshOnce, kept ? 20000 : 0);
      setInterval(refreshOnce, DAY);
    })());
  },
  refresh: refreshOnce,
  // For one page: { common, css }.
  hiding(host) {
    if (!rules) return null;
    const names = namesOf(host), { calm } = rules;
    if (names.some((n) => calm.all.includes(n))) return null;
    const common = !names.some((n) => calm.common.includes(n)), not = new Set(collect(rules.spare, names));
    return { common, css: sheet([...(common ? rules.besides : []), ...collect(rules.sites, names)].filter((s) => !not.has(s))) };
  },
};

const { setTimeout, setInterval } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
