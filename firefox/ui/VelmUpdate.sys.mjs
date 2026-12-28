/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Updates. firefox/release.js makes a list of files, signed with the author's key, and the files themselves, all in one folder: they lie in the release "updates" on GitHub.
   Velm looks at the list half a minute after its start and then every three hours, takes only the files which have changed, checks each one, and puts the new program together beside
   the old one. They change places when Velm is closed. Address and key come with the program and cannot be changed from the profile. */
const { setTimeout, setInterval } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
const MINUTE = 60000, OFTEN = 180 * MINUTE, SOON = 15 * MINUTE, AUTO = "velm.update.auto", TOPIC = "velm-update";
const fixed = (name) => Services.prefs.getDefaultBranch("velm.update.").getStringPref(name, "");
const program = Services.dirsvc.get("GreD", Ci.nsIFile).path, root = PathUtils.parent(program);
const NEXT = PathUtils.join(root, "program-next"), OLD = PathUtils.join(root, "program-old"), PART = PathUtils.join(root, "program-part"), HELPER = PathUtils.join(root, "velm-update.cmd");
// Only names inside this folder are used, so the letters of the path do not matter. "call" and not "start": for a .cmd that opens a terminal of its own, which stays on the screen.
const SWAP = ["@echo off", 'cd /d "%~dp0"', "set n=0", "if not exist program-next\\velm.json exit /b 1", "if exist program-old rd /s /q program-old", ":wait", "ren program program-old 2>nul && goto swap", "set /a n+=1", "if %n% geq 90 exit /b 1", "ping -n 2 127.0.0.1 >nul", "goto wait",
  ":swap", "ren program-next program || ren program-old program", 'if "%1"=="start" call "%~dp0Velm.cmd"', ""].join("\r\n");

let started = false, own = null, work = null, again = false, next = 0;
let now = { state: "", version: "", done: 0, fresh: "" }; // "", "loading", "ready", "failed", "latest": looked by hand, nothing newer. fresh: the name of this version when it has just been put in
const nameOf = (about) => about.name || about.version;
const tell = (next) => { now = { ...now, ...next }; Services.obs.notifyObservers(null, TOPIC); };
const bytes = (text) => Uint8Array.from(atob(text.trim()), (c) => c.charCodeAt(0));
const remove = (path) => IOUtils.remove(path, { recursive: true, ignoreAbsent: true });

async function get(name) {
  const base = fixed("url"), url = new URL(name, base);
  if (url.protocol != "https:" && !/^(127\.0\.0\.1|localhost)$/.test(url.hostname)) throw new Error("not https");
  const answer = await fetch(url.href, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" });
  if (!answer.ok) throw new Error(name + ": " + answer.status);
  return answer;
}

// The list counts only with the signature of the author under it.
async function readList() {
  // One file, so that the signature and the list never come from two different days: the signature, a new line, the list.
  const all = new Uint8Array(await (await get("velm.list")).arrayBuffer()), end = all.indexOf(10);
  if (end < 1 || end > 200) throw new Error("not a list");
  const text = all.slice(end + 1), sign = bytes(new TextDecoder().decode(all.slice(0, end)));
  const key = await crypto.subtle.importKey("raw", bytes(fixed("key")), { name: "Ed25519" }, false, ["verify"]);
  if (!(await crypto.subtle.verify({ name: "Ed25519" }, key, sign, text))) throw new Error("the signature is wrong");
  const list = JSON.parse(new TextDecoder().decode(text));
  for (const f of list.files) if (!/^[\w.@+ -]+(\/[\w.@+ -]+)*$/.test(f.path) || f.path.split("/").some((p) => /^\.+$/.test(p)) || !/^[0-9a-f]{64}$/.test(f.sha256)) throw new Error("a strange name: " + f.path);
  return list;
}
const right = async (path, f) => (await IOUtils.stat(path).then((s) => s.size, () => -1)) == f.size && (await IOUtils.computeHexDigest(path, "sha256")) == f.sha256;

async function take(f, to) {
  const answer = await get(f.sha256 + ".gz"), reader = answer.body.pipeThrough(new DecompressionStream("gzip")).getReader();
  let size = 0, mode = "overwrite", box = [], held = 0;
  const flush = async () => { const all = new Uint8Array(held); let at = 0; for (const b of box) { all.set(b, at); at += b.length; } await IOUtils.write(to, all, { mode }); mode = "append"; box = []; held = 0; };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > f.size) throw new Error("too long: " + f.path);
    box.push(value);
    held += value.length;
    if (held > 4e6) await flush();
  }
  await flush();
  if (!(await right(to, f))) throw new Error("not the file it should be: " + f.path);
}

async function look(byHand) {
  if (now.state == "ready" || (!byHand && !Services.prefs.getBoolPref(AUTO, true))) return;
  const list = await readList();
  if (!(list.build > own.build)) return tell({ state: byHand ? "latest" : "", version: "" }); // never back to an older one
  tell({ state: "loading", version: nameOf(list), done: 0 });
  const whole = list.files.reduce((n, f) => n + f.size, 0);
  let done = 0;
  await IOUtils.makeDirectory(PART, { ignoreExisting: true });
  for (const f of list.files) {
    const names = f.path.split("/"), to = PathUtils.join(PART, ...names), have = PathUtils.join(program, ...names);
    if (!(await right(to, f))) { // it may be here since the last time
      await IOUtils.makeDirectory(PathUtils.parent(to), { ignoreExisting: true, createAncestors: true });
      if (await right(have, f)) await IOUtils.copy(have, to); else await take(f, to);
    }
    done += f.size;
    const part = Math.floor((done / whole) * 20) / 20;
    if (part != now.done) tell({ done: part });
  }
  await remove(NEXT);
  await IOUtils.move(PART, NEXT);
  tell({ state: "ready", done: 1 });
}

// After an update the list of programs in Windows still has the version of the installer.
function tellWindows() {
  const key = Cc["@mozilla.org/windows-registry-key;1"].createInstance(Ci.nsIWindowsRegKey);
  try {
    key.open(key.ROOT_KEY_CURRENT_USER, "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Velm", key.ACCESS_READ | key.ACCESS_WRITE);
    if (key.readStringValue("InstallLocation").replace(/\\+$/, "").toLowerCase() == root.toLowerCase() && own.name && key.readStringValue("DisplayVersion") != own.name) key.writeStringValue("DisplayVersion", own.name);
  } catch { /* put here without the installer */ } finally { key.close(); }
}

function swap() {
  Services.appinfo.invalidateCachesOnRestart(); // the engine remembers its windows and would show the old ones
  const cmd = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
  cmd.initWithPath(PathUtils.join(Services.dirsvc.get("SysD", Ci.nsIFile).path, "cmd.exe"));
  const run = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess), args = ["/d", "/c", HELPER, again ? "start" : "stay"];
  run.init(cmd);
  run.startHidden = true;
  run.noShell = true;
  run.runwAsync(args, args.length);
}

export const VelmUpdate = {
  TOPIC,
  get state() { return own ? now : null; },
  async start() {
    if (started) return;
    started = true;
    // Only the packed program (pack.js) renews itself, a build of a developer does not.
    if (Services.appinfo.OS != "WINNT" || PathUtils.filename(program) != "program" || !fixed("url") || !fixed("key") || !(await IOUtils.exists(PathUtils.join(root, "Velm.cmd")))) return;
    own = await IOUtils.readJSON(PathUtils.join(program, "velm.json")).catch(() => null);
    if (!own) return;
    tellWindows();
    Services.obs.addObserver(() => { if (now.state == "ready") try { swap(); } catch (e) { console.error("velm: update", e); } }, "quit-application");
    setTimeout(() => remove(OLD).catch(() => {}), 60000); // the new one works, the old one may go
    await IOUtils.writeUTF8(HELPER, SWAP);
    if (await IOUtils.exists(NEXT)) {
      const next = await IOUtils.readJSON(PathUtils.join(NEXT, "velm.json")).catch(() => null);
      if (next?.build > own.build) { tell({ state: "ready", version: nameOf(next) }); setTimeout(() => tell({}), 5000); return; } // Velm was closed too quickly the last time; the second word is for the window, which was not there yet
      await remove(NEXT);
    }
    tell({});
    if (await IOUtils.exists(OLD)) setTimeout(() => tell({ fresh: nameOf(own) }), 5000);
    // By the clock and not by one long timer: many never close Velm, and a computer that slept would wait for a day more.
    next = Date.now() + MINUTE / 2;
    setTimeout(() => this.look(), MINUTE / 2);
    setInterval(() => { if (Date.now() >= next) this.look(); }, MINUTE * 5);
  },
  look(byHand = false) {
    next = Date.now() + OFTEN;
    return (work ||= look(byHand).catch((e) => { next = Date.now() + SOON; console.error("velm: update", String(e)); tell({ state: byHand || now.state == "loading" ? "failed" : "" }); }).finally(() => { work = null; }));
  },
  restart() {
    if (now.state != "ready") return;
    again = true;
    Services.prefs.setBoolPref("browser.sessionstore.resume_session_once", true); // after an update the tabs come back even for those who always start afresh
    Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit);
  },
};
