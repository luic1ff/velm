/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page of a site which did not open, in the words and the look of Velm. What the engine says stays under "Details".
const WAITING = ["connectionFailure", "netInterrupt", "netReset", "netTimeout", "dnsNotFound", "netOffline", "proxyConnectFailure"];
const PLAIN = ["deniedPortAccess", "malformedURI", "redirectLoop", "contentEncodingError", "corruptedContentErrorv2", "networkProtocolError", "serverError", "proxyResolveFailure"];
// Rostok on the button, mending the wire: [what, attributes, what is inside]. The halves of the plug carry their ends of the wire along.
const ROSTOK = [
  ["g", { class: "r-all" }, [
    ["path", { class: "r-l1", d: "M24.8 8.9c5.75 1.15 8.05 6.9 9.2 16.1C28.25 22.7 24.8 16.95 24.8 8.9Z" }], ["path", { class: "r-l2", d: "M46.2 8.9c-1.15 6.9-3.45 11.5-9.5 15.5C36.7 16.95 40.45 11.2 46.2 8.9Z" }],
    ["path", { class: "r-b", d: "M17 40c0-12 7-18 19-18s19 6 19 18c0 9-4 12-19 12s-19-3-19-12Z" }],
    ["g", { class: "r-eyes" }, [["rect", { x: 27, y: 31.5, width: 5, height: 9, rx: 2.5 }], ["rect", { x: 40, y: 31.5, width: 5, height: 9, rx: 2.5 }]]],
    ["path", { class: "r-glad", d: "M26.5 37.5q3-4 6 0M39.5 37.5q3-4 6 0" }],
    ["g", { class: "r-shades" }, [["path", { d: "M23.5 32.6h11.5c0 5.6-1.9 8-5.8 8s-5.7-2.4-5.7-8ZM37 32.6h11.5c0 5.6-1.8 8-5.7 8s-5.8-2.4-5.8-8Z" }], ["path", { class: "r-bar", d: "M18.5 32.2q17.5 1.2 35 0" }]]],
  ]],
  ["g", { class: "r-left" }, [["path", { class: "r-wire", d: "M16 45C4 45 6 53-6 60" }], ["path", { class: "r-toy", d: "M15 40.5H21A3 3 0 0 1 24 43.5V46.5A3 3 0 0 1 21 49.5H15Z" }], ["path", { class: "r-pin", d: "M24 43H28M24 47H28" }], ["path", { class: "r-d", d: "M14.5 43.5a3.5 3.5 0 0 1 7 0v3a3.5 3.5 0 0 1-7 0Z" }]]],
  ["g", { class: "r-right" }, [["path", { class: "r-wire", d: "M56 45C68 45 66 53 78 60" }], ["path", { class: "r-socket", d: "M57 40H49A2 2 0 0 0 47 42V48A2 2 0 0 0 49 50H57Z" }], ["path", { class: "r-d", d: "M50.5 43.5a3.5 3.5 0 0 1 7 0v3a3.5 3.5 0 0 1-7 0Z" }]]],
  ["path", { class: "r-spark", d: "M36 33v-4M30.5 35l-2.5-3M41.5 35l2.5-3" }],
];
const ROUND = 2 * Math.PI * 28;

export class VelmWaitChild extends JSWindowActorChild {
  handleEvent({ type }) {
    if (type == "DOMContentLoaded") this.show().catch((e) => { if (this.contentWindow) console.error("velm: error page", String(e)); });
  }
  didDestroy() { this.stop?.(); }

  // A site which has no https: it is told before it is opened.
  async warn() {
    const { document, contentWindow: win } = this, root = document.documentElement;
    if (win.top != win) return;
    win.windowUtils.loadSheetUsingURIString("chrome://browser/content/velm/wait.css", win.windowUtils.AUTHOR_SHEET);
    root.classList.add("velm-wait");
    const about = await this.sendQuery("about", "").catch(() => null);
    if (!about || !this.contentWindow) return void document.documentElement?.classList.remove("velm-wait");
    let host = win.location.host;
    try { host = new URL(new URLSearchParams(document.documentURI.split("?")[1]).get("u")).host || host; } catch { /* the address of the page is enough */ }
    const say = (key, name = "") => (about.words[key] || key).replace("{name}", name), box = document.createElement("main"), row = document.createElement("div");
    const make = (name, text, up) => { const el = document.createElement(name); el.textContent = text; up.append(el); return el; }, NS = "http://www.w3.org/2000/svg", sign = document.createElementNS(NS, "svg");
    box.className = "velm-box";
    row.className = "velm-row";
    sign.setAttribute("viewBox", "0 0 18 18");
    sign.setAttribute("class", "velm-open-lock");
    sign.setAttribute("aria-hidden", "true");
    const lock = document.createElementNS(NS, "path");
    lock.setAttribute("d", "M4 8.5h10v6.5H4zM6.2 8.500V5.800a2.800 2.800 0 0 1 5.400-1");
    sign.append(lock);
    box.append(sign);
    make("h1", say("Сайт {name} без защиты", host.replace(/^www\./, "")), box);
    make("p", say("Всё, что вы на нём прочитаете и введёте, могут увидеть другие. Не вводите там пароли и номера карт."), box);
    box.append(row);
    const back = make("button", say("Назад"), row), open = make("button", say("Всё равно открыть"), row);
    back.className = "main";
    back.onclick = () => this.sendAsyncMessage("leave");
    // As in the engine: a press meant for something else must not open it.
    const shown = win.performance.now();
    open.onclick = () => { if (win.performance.now() - shown < 1000) return; open.disabled = true; document.reloadWithHttpsOnlyException(); };
    document.body.prepend(box);
    document.querySelector("title")?.removeAttribute("data-l10n-id"); // else the engine writes its own words there again
    document.title = host;
    back.focus();
  }

  async show() {
    if (this.document.documentURI.startsWith("about:httpsonlyerror")) return this.warn();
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
    const seat = make("div", "velm-seat", "", row), now = make("button", "main", say("Попробовать сейчас"), seat), pet = waits && about.pet;
    if (pet) {
      const draw = (list, up) => { for (const [name, values, inside] of list) { const el = document.createElementNS(SVG, name); for (const k in values) el.setAttribute(k, values[k]); if (inside) draw(inside, el); up.append(el); } return up; };
      const svg = document.createElementNS(SVG, "svg");
      for (const [k, v] of Object.entries({ viewBox: "0 0 72 50", class: "rostok" + (pet.secret ? " secret" : ""), "aria-hidden": "true" })) svg.setAttribute(k, v);
      for (const k of ["hue", "k", "up"]) if (Number.isFinite(pet[k])) svg.style.setProperty("--" + k, String(pet[k]));
      seat.prepend(draw(ROSTOK, svg));
      seat.classList.add("taken");
    }
    // He tries for a moment, then sits still: an animation without an end would keep the page drawing.
    const mend = () => { if (!pet?.moves || document.hidden) return; box.classList.remove("trying"); void box.offsetWidth; box.classList.add("trying"); };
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
      box.classList.remove("trying");
      box.classList.add("busy");
      now.disabled = true;
      text.textContent = say("Пробуем ещё раз…");
      this.sendAsyncMessage(how);
    };
    // Only for the eyes of a person: a tab behind the others waits without knocking.
    let ticks = 0;
    const tick = () => {
      if (++ticks % 7 == 1) mend();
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
