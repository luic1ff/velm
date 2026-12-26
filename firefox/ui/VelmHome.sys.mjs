/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Velm in Windows: is it the program which opens links, and how to become it. The list of browsers itself is written by Velm.exe (setup/Browser.cs).
const program = Services.dirsvc.get("GreD", Ci.nsIFile).path, root = PathUtils.parent(program), OPENER = PathUtils.join(root, "Velm.exe");

let here = false, asking = null; // here: Velm was put by the installer, so there is something to open links with

// An update changes only the folder of the program, and the opener and the remover lie beside it. New ones come with the program and are put in their place here.
async function renew() {
  for (const name of ["Velm.exe", "Uninstall.exe"]) {
    const fresh = PathUtils.join(program, "setup", name), old = PathUtils.join(root, name);
    try {
      if (!(await IOUtils.exists(fresh)) || !(await IOUtils.exists(old))) continue;
      if ((await IOUtils.computeHexDigest(fresh, "sha256")) == (await IOUtils.computeHexDigest(old, "sha256"))) continue;
      await IOUtils.copy(fresh, old + ".new");
      await IOUtils.move(old + ".new", old);
    } catch (e) { console.error("velm: home", String(e)); }
  }
}

// Asks Windows itself who opens a link: the place in its registry is not the same in all its versions.
function opens(kind) {
  if (!asking) {
    const { ctypes: c } = ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs");
    asking = { c, ask: c.open("shlwapi.dll").declare("AssocQueryStringW", c.winapi_abi, c.long, c.uint32_t, c.int, c.char16_t.ptr, c.char16_t.ptr, c.char16_t.ptr, c.uint32_t.ptr) };
  }
  const { c, ask } = asking, text = c.char16_t.array(260)(), size = c.uint32_t(260);
  return ask(0, 20, kind, null, text, size.address()) ? "" : text.readString(); // 20: the name of the program in the registry
}

export const VelmHome = {
  async start() {
    if (Services.appinfo.OS != "WINNT" || PathUtils.filename(program) != "program" || !(await IOUtils.exists(OPENER)) || !(await IOUtils.exists(PathUtils.join(program, "setup", "Velm.exe")))) return;
    await renew();
    here = true;
  },
  // null: cannot be, this one was not installed.
  get main() {
    if (!here) return null;
    try { return opens("https") == "VelmURL"; } catch { return null; }
  },
  // Windows opens its settings, there the person chooses.
  become() {
    if (!here) return;
    const file = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile), run = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
    file.initWithPath(OPENER);
    run.init(file);
    run.runwAsync(["-default"], 1);
  },
};
