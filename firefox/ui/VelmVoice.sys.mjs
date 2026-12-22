/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Voice input on this very computer. The engine can recognise speech by itself, but only for a page: so a page of Velm (ear.html)
   listens in a hidden browser, VelmEarChild works in it. The model is big and is downloaded only when the person has agreed. */
const { setTimeout, clearTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
const { Integration } = ChromeUtils.importESModule("resource://gre/modules/Integration.sys.mjs");
const PAGE = "resource:///chrome/browser/content/browser/velm/ear.html", BASE = "chrome://browser/content/velm/";
const OWN = "velm.voice.own", TOPIC = "velm-voice", PROGRESS = "ml-model-download-progress";

let started = false, ear = null, tired = 0, hearing = null, question = null, token = "";
let now = { state: "", size: 0, done: 0 }; // "", "asking", "loading", "failed"
const tell = (next) => { now = { ...now, ...next }; Services.obs.notifyObservers(null, TOPIC); };

function start() {
  if (started) return;
  started = true;
  ChromeUtils.registerWindowActor("VelmEar", { parent: { esModuleURI: BASE + "VelmEarParent.sys.mjs" }, child: { esModuleURI: BASE + "VelmEarChild.sys.mjs", events: { DOMContentLoaded: {} } }, messageManagerGroups: ["velm-ear"],
    safeForUntrustedWebProcess: true }); // it only says what it has heard, and only the hidden browser is believed
  // The question about the download is asked by Velm, in its settings. Sites keep the usual one.
  Integration.contentPermission.register((base) => ({
    createPermissionPrompt(type, request) {
      if (type != "speech-recognition-model-download" || !ear || request.element != ear.browser) return super.createPermissionPrompt(type, request);
      const { options } = request.types.queryElementAt(0, Ci.nsIContentPermissionType), text = (i) => options.queryElementAt(i, Ci.nsISupportsString).data;
      token = text(1);
      return { prompt() { question = request; tell({ state: "asking", size: Math.round(Number(text(0))) || 0 }); } };
    },
  }));
  Services.obs.addObserver((subject) => {
    const p = subject.QueryInterface(Ci.nsIPropertyBag2);
    if (now.state != "loading" || p.getPropertyAsAString("token") != token) return;
    const total = p.getPropertyAsInt64("total"), done = total > 0 ? Math.floor((p.getPropertyAsInt64("totalLoaded") / total) * 100) / 100 : 0;
    if (done > now.done) tell({ done });
  }, PROGRESS);
}

// The hidden browser with the page which listens. It goes when it has not been needed for a while, and the model leaves the memory.
async function open(window) {
  start();
  clearTimeout(tired);
  if (ear && !ear.browser.isConnected) ear = null;
  if (!ear) {
    const browser = window.document.createXULElement("browser");
    for (const [name, value] of Object.entries({ type: "content", remote: "true", remoteType: "web", disableglobalhistory: "true", messagemanagergroup: "velm-ear", style: "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none", tabindex: "-1", "aria-hidden": "true" })) browser.setAttribute(name, value);
    const mine = (ear = { browser });
    mine.ready = new Promise((done, fail) => { mine.done = done; setTimeout(() => fail(new Error("the page did not open")), 15000); });
    window.document.documentElement.append(browser);
    const uri = Services.io.newURI(PAGE);
    Services.perms.addFromPrincipal(Services.scriptSecurityManager.createContentPrincipal(uri, {}), "microphone", Services.perms.ALLOW_ACTION, Services.perms.EXPIRE_SESSION);
    browser.loadURI(uri, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
  }
  const mine = ear;
  try { await mine.ready; } catch (e) { if (ear == mine) shut(); throw e; }
  return mine.browser.browsingContext.currentWindowGlobal.getActor("VelmEar");
}
function shut() { ear?.browser.remove(); ear = null; }
function rest() { clearTimeout(tired); tired = setTimeout(() => { if (!hearing && now.state != "loading" && now.state != "asking") shut(); }, 60000); }

export const VelmVoice = {
  TOPIC,
  get state() { return now; },
  get own() { return Services.prefs.getBoolPref(OWN, false); },

  // The switch in the settings: the first press asks how big the model is, the second one downloads it. When it is on, a press gives the space back.
  async toggle(window, lang) {
    if (this.own) {
      Services.prefs.setBoolPref(OWN, false);
      this.stop();
      shut();
      const { SpeechRecognitionFeature } = ChromeUtils.importESModule("moz-src:///dom/media/webspeech/recognition/SpeechRecognitionFeature.sys.mjs");
      return SpeechRecognitionFeature.uninstall();
    }
    if (now.state == "asking" && question) {
      const request = question;
      question = null;
      tell({ state: "loading", done: 0 });
      return request.allow();
    }
    if (now.state == "asking" || now.state == "loading") return;
    tell({ state: "asking", size: 0, done: 0 });
    try {
      const ok = await (await open(window)).sendQuery("install", { lang });
      if (ok) Services.prefs.setBoolPref(OWN, true);
      tell({ state: ok ? "" : "failed" });
    } catch (e) { console.error("velm: voice", String(e)); tell({ state: "failed" }); }
    question = null;
    if (this.own) rest(); else shut();
  },
  // The settings are closed without an answer: that is a "no".
  forget() {
    if (now.state != "asking") return;
    question?.cancel();
    question = null;
    setTimeout(() => { if (now.state == "failed") tell({ state: "" }); }, 500);
  },

  // hear({ text, last, state }): state is "on", "off" or "failed".
  async listen(window, lang, hear) {
    this.stop();
    const mine = (hearing = { hear });
    try {
      const actor = await open(window);
      if (hearing != mine) return;
      actor.sendAsyncMessage("listen", { lang });
    } catch (e) { console.error("velm: voice", String(e)); if (hearing == mine) { hearing = null; hear({ state: "failed" }); } }
  },
  get listening() { return !!hearing; },
  stop() {
    if (!hearing) return;
    const { hear } = hearing;
    hearing = null;
    try { ear?.browser.browsingContext?.currentWindowGlobal?.getActor("VelmEar").sendAsyncMessage("stop"); } catch { /* not opened yet */ }
    hear({ state: "off" });
    rest();
  },
  from(browser, name, data) {
    if (!ear || browser != ear.browser) return;
    if (name == "ready") return ear.done();
    if (!hearing) return;
    const { hear } = hearing;
    if (data.state == "off" || data.state == "failed") { hearing = null; rest(); }
    hear(data);
  },
};
