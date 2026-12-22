/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Works in the hidden page ear.html, see VelmVoice.
export class VelmEarChild extends JSWindowActorChild {
  handleEvent() { if (this.document.documentURI.endsWith("/ear.html")) this.sendAsyncMessage("ready"); }
  receiveMessage({ name, data }) {
    const { SpeechRecognition } = this.contentWindow;
    this.document.notifyUserGestureActivation(); // the person has just pressed a button of Velm, the page cannot know it
    if (name == "stop") { this.now?.abort(); this.now = null; return undefined; }
    if (name == "install") return SpeechRecognition.install(Cu.cloneInto({ langs: [data.lang], processLocally: true }, this.contentWindow));
    this.now?.abort();
    const ear = (this.now = new SpeechRecognition()), say = (what) => { if (this.now == ear) this.sendAsyncMessage("heard", what); };
    Object.assign(ear, { lang: data.lang, interimResults: true, continuous: false, processLocally: true });
    ear.onaudiostart = () => say({ state: "on" });
    ear.onresult = (event) => {
      let text = "", last = true;
      for (const r of event.results) { text += r[0].transcript; last &&= r.isFinal; }
      say({ state: "on", text: text.trim(), last });
    };
    ear.onerror = (event) => { if (event.error != "no-speech" && event.error != "aborted") { console.error("velm: voice", event.error, event.message); say({ state: "failed", why: event.error }); this.now = null; } };
    ear.onend = () => { say({ state: "off" }); if (this.now == ear) this.now = null; };
    ear.start();
    return undefined;
  }
}
