/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page of a site which did not open, in the words and the look of Velm. What the engine says stays under "Details".
const WAITING = ["connectionFailure", "netInterrupt", "netReset", "netTimeout", "dnsNotFound", "netOffline", "proxyConnectFailure"];
const PLAIN = ["deniedPortAccess", "malformedURI", "redirectLoop", "contentEncodingError", "corruptedContentErrorv2", "networkProtocolError", "serverError", "proxyResolveFailure"];
const ROUND = 2 * Math.PI * 28;

export class VelmWaitChild extends JSWindowActorChild {
  handleEvent({ type }) {
    if (type == "DOMContentLoaded") this.show().catch((e) => { if (this.contentWindow) console.error("velm: error page", String(e)); });
  }
  didDestroy() { this.stop?.(); }

  async show() {
    const { document, contentWindow: win } = this, asked = new URLSearchParams(document.documentURI.split("?")[1]), code = asked.get("e");
    if (win.top != win || !(WAITING.includes(code) || PLAIN.includes(code))) return;
    win.windowUtils.loadSheetUsingURIString("chrome://browser/content/velm/wait.css", win.windowUtils.AUTHOR_SHEET);
    document.documentElement.classList.add("velm-wait"); // what the engine draws is not seen even for a moment
    const about = await this.sendQuery("about", code).catch(() => null);
    if (!about || !this.contentWindow) return document.documentElement?.classList.remove("velm-wait");
    let host = asked.get("u") || "";
    try { host = new URL(host).host.replace(/^www\./, "") || host; } catch {}
    const { words, engine } = about, waits = WAITING.includes(code);
    const say = (key, values = {}) => (words[key] || key).replace(/\{(\w+)\}/g, (_, k) => values[k]);
    const make = (name, className, text, up) => { const el = document.createElement(name); if (className) el.className = className; if (text) el.textContent = text; up?.append(el); return el; };
    const SVG = "http://www.w3.org/2000/svg";

    const box = make("main", "velm-box"), sign = make("div", "velm-sign", "", box), ring = document.createElementNS(SVG, "svg"), number = make("b", "", "", sign);
    ring.setAttribute("viewBox", "0 0 64 64");
    ring.setAttribute("aria-hidden", "true");
    for (const kind of ["back", "way"]) {
      const c = document.createElementNS(SVG, "circle");
      for (const [k, v] of Object.entries({ cx: 32, cy: 32, r: 28, class: kind })) c.setAttribute(k, v);
      ring.append(c);
    }
    sign.prepend(ring);
    const title = make("h1", "", "", box), text = make("p", "", "", box), row = make("div", "velm-row", "", box);
    const now = make("button", "main", say("Попробовать сейчас"), row);
    if (/^https?:/.test(asked.get("u") || "")) make("button", "", say("Найти в {name}", { name: engine }), row).onclick = () => this.sendAsyncMessage("find");
    const more = make("button", "velm-more", say("Подробности"), box);
    more.setAttribute("aria-expanded", "false");
    more.onclick = () => { const open = document.documentElement.classList.toggle("velm-open"); more.setAttribute("aria-expanded", String(open)); };
    text.setAttribute("aria-live", "off");

    const total = about.left;
    let left = total, timer = 0;
    const offline = () => waits && (code == "netOffline" || !win.navigator.onLine);
    const draw = () => {
      const quiet = !waits || !left || offline();
      box.classList.toggle("quiet", quiet);
      number.textContent = quiet ? "" : left;
      ring.lastChild.style.strokeDashoffset = String(quiet ? 0 : ROUND * (1 - left / total));
      const [a, b] = !waits ? ["Страница не открылась", "Проверьте, нет ли в адресе ошибки"] : offline() ? ["Нет интернета", about.sends ? "" : "Velm откроет сайт сам, как только связь появится"]
        : code == "dnsNotFound" ? ["Сайт {name} не нашёлся", left ? "Velm попробует ещё раз через {n} с и откроет сайт сам" : "Проверьте, нет ли в адресе ошибки"]
          : left ? ["Ждём ответа от {name}", "Velm попробует ещё раз через {n} с и откроет сайт сам"] : ["Сайт {name} не отвечает", "Возможно, он сейчас не работает. Попробуйте позже."];
      const values = { name: host, n: left }, head = say(a, values), line = b && say(b, values);
      if (title.textContent != head) title.textContent = head;
      if (text.textContent != line) text.textContent = line;
    };
    const go = (how) => {
      this.stop();
      box.classList.add("busy");
      now.disabled = true;
      text.textContent = say("Пробуем ещё раз…");
      this.sendAsyncMessage(how);
    };
    // Only for the eyes of a person: a tab behind the others waits without knocking.
    const tick = () => {
      if (document.hidden || offline()) return draw();
      if (--left > 0) return draw();
      go("again");
    };
    const back = () => { if (waits && !about.sends) go("again"); };
    this.stop = () => { this.stop = null; try { win.clearInterval(timer); win.removeEventListener("online", back); } catch { /* the window belongs to the next page already */ } };
    if (waits && left) timer = win.setInterval(tick, 1000);
    if (waits) win.addEventListener("online", back);
    win.addEventListener("offline", draw);
    now.onclick = () => go("now");
    draw();
    document.body.prepend(box);
  }
}
