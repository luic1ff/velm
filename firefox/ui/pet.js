/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Rostok, who lives on the search field of the new tab. Every part of him hangs on a spring: a scene only says where things
// should be. Between scenes nothing is drawn at all, and while the window is in the background no scene begins.
(() => {
  const { still } = window.VelmMotion;
  const NS = 'http://www.w3.org/2000/svg', CHANGE = 60e3, TIRED = 4 * 60e3, DEEP = 12 * 60e3, PEEK = .32, STOP = {};
  let root = null, parts = {}, bits = null;
  let mood = 'sit', before = 'sit', sound = false, secret = false, ducked = false, covered = false, waiting = false, calm = null, swift = false;
  let festive = false, forced = null, fresh = false; // New Year: see dress()
  let pull = 0, turn = 0, pace = 16, beat = 0, odd = false; // how fast the body goes, softened: a push must not throw the legs and petals over in one frame
  let scene = 0, timer = 0, frame = 0, last = 0, drive = null, since = 0, moved = Date.now(), was = false, did = '';
  const met = new Set();

  // ---- springs
  const P = {};
  const spring = (k, c, ...names) => names.forEach((n) => { P[n] = { x: 0, v: 0, to: 0, k, c, fine: /^(sq|lid|joy|oh|smile|duck|book|mug|phones|rod|spark|sip|warm|page|fish)$/.test(n) ? .002 : .02 }; });
  spring(190, 17, 'y', 'rot', 'sq'); spring(150, 9, 'la', 'lb'); spring(160, 24, 'l1', 'l2'); spring(230, 26, 'ex', 'ey');
  spring(1500, 72, 'lid'); spring(420, 38, 'joy', 'oh', 'smile'); spring(210, 21, 'ax', 'ay', 'bx', 'by'); spring(170, 20, 'duck');
  spring(240, 22, 'book', 'mug', 'phones', 'rod', 'spark'); spring(110, 17, 'sip', 'warm', 'page'); spring(130, 12, 'cast'); spring(120, 9, 'bob', 'swing'); spring(200, 24, 'fish');
  const HOME = { y: 0, rot: 0, sq: 0, la: 0, lb: 0, l1: 0, l2: 0, ex: 0, ey: 0, lid: 1, joy: 0, oh: 0, smile: 1, ax: 17, ay: 42, bx: 55, by: 42, book: 0, mug: 0, phones: 0, rod: 0, spark: 0, sip: 0, warm: 0, page: 0, cast: 0, bob: 0, swing: 0, fish: 0 };
  const POSE = {
    sit: {}, read: { ax: 21.5, ay: 49, bx: 50.5, by: 49, book: 1, ey: 1.8, smile: .8 }, tea: { mug: 1, bx: 58, by: 43.5 },
    fish: { rod: 1, ax: 19, ay: 42, ex: -1.8, ey: 1 }, music: { phones: 1, smile: 1.3 }, sleep: { lid: 0, la: -30, lb: 32, rot: 4, sq: -.05, ay: 44, by: 44, smile: .6 },
  };
  const TOOL = { read: 'book', tea: 'mug', fish: 'rod', music: 'phones' };
  const go = (t) => { for (const k in t) P[k].to = t[k]; wake(); };
  const kick = (t) => { for (const k in t) P[k].v += t[k]; wake(); };
  const set = (t) => { for (const k in t) { P[k].x = P[k].to = t[k]; P[k].v = 0; } wake(); };
  const pose = (more) => go({ ...HOME, ...POSE[mood], ...more });

  // ---- drawing
  const cap = (v, most) => Math.max(-most, Math.min(most, v)), unit = (v) => Math.max(0, Math.min(1, v)), f = (n) => n.toFixed(2);
  const tilt = (n) => (Math.abs(n) < .02 ? '.02' : f(n)); // never quite straight: a shape that stands straight is moved to whole pixels by the engine, and at the end of every movement he jumped aside by one
  const put = (name, key, value) => { const it = parts[name]; value = String(value); if (it[key] !== value) { it[key] = value; it.el.setAttribute(key, value); } };
  // The legs and the eyes are plain boxes and not a drawing: the engine draws a picture in steps of a quarter of a pixel, and their slow last swing showed it.
  const style = (name, key, value) => { const it = parts[name]; value = String(value); if (it[key] !== value) { it[key] = value; it.el.style[key] = value; } };
  const at = (name, x, y, r = 0, sx = 1, sy = sx) => put(name, 'transform', `translate(${f(x)} ${f(y)}) rotate(${tilt(r)}) scale(${f(sx)} ${f(sy)})`);
  const around = (name, x, y, r, s = 1, first = '', then = '') => put(name, 'transform', `${first}translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${f(s)}) translate(${-x} ${-y})${then}`);

  function draw() {
    const v = (k) => P[k].x, up = v('duck') * 17 - v('y'), sq = v('sq') + cap(pull * .0007, .07);
    const lying = tilt(v('rot')), wide = f(1 - sq * .8), tall = f(1 + sq), all = `translate(0 ${f(up)}) translate(36 52) rotate(${lying}) scale(${wide} ${tall}) translate(-36 -52)`;
    put('body', 'transform', all);
    put('things', 'transform', all);
    style('face', 'transform', `translateY(${(up * 1.5).toFixed(3)}px) rotate(${lying}deg) scale(${wide},${tall})`);
    const lag = cap(pull * .11, 24), lean = cap(-turn * .16, 16); // the petals come after the body
    around('la', 34, 25, v('la') - lag + lean);
    around('lb', 36.7, 24.4, v('lb') + lag + lean);

    const lid = Math.max(.1, v('lid')), shut = mood === 'sleep' && v('lid') < .25, joy = v('joy') > .5, o = Math.max(0, v('oh'));
    style('open', 'opacity', secret || shut || joy ? 0 : 1);
    put('arcs', 'opacity', !secret && (shut || joy) ? 1 : 0);
    put('arcs', 'd', joy ? 'M26.5 38.5q3-4 6 0M39.5 38.5q3-4 6 0' : 'M26.5 37.5q3 2.4 6 0M39.5 37.5q3 2.4 6 0');
    put('shades', 'opacity', secret ? 1 : 0);
    for (const [name, x] of [['e1', 44.25], ['e2', 63.75]]) style(name, 'transform', `translate(${(x + v('ex') * 1.5).toFixed(3)}px,${((37 + v('ey')) * 1.5).toFixed(3)}px) scaleY(${f(lid)})`);
    put('mouth', 'd', `M33.8 42.5q2.2 ${f(2.2 * v('smile'))} 4.4 0`);
    put('mouth', 'opacity', o > .25 ? 0 : 1);
    put('oh', 'rx', f(2.3 * o));
    put('oh', 'ry', f(2.9 * o));

    const sip = v('sip'), page = unit(v('page')), grown = (n) => Math.max(.01, .4 + .6 * n);
    at('a1', v('ax'), v('ay'));
    // The mug hangs on its handle in his right paw: paw and mug go and turn as one. Warming himself he has it before him in both.
    const warm = v('warm'), mx = -4 - sip * 8 - warm * 13, my = 2 - sip * 1.5, tip = -20 * sip, turned = tip * Math.PI / 180;
    at('a2', v('bx') - sip * 8 - warm * 13 + 9 * (Math.cos(turned) - 1), v('by') - sip * 1.5 + 9 * Math.sin(turned), tip);
    if (festive) { // the cap comes after the head, its pompom after the cap
      at('hat', 44.5, 25.2, 19 + lean * .7 - lag * .35);
      at('pom', 11.6 - lean * .12, -3.6 + lag * .16);
      put('spark', 'opacity', f(unit(v('spark') * 1.6 - .2)));
      at('spark', v('bx'), v('by'), 0, grown(v('spark')));
    } else put('spark', 'opacity', 0);
    put('book', 'opacity', f(unit(v('book') * 1.6 - .2)));
    around('book', 36, 52, 0, grown(v('book')), `translate(0 ${f((1 - v('book')) * 5)}) `);
    put('mug', 'opacity', f(unit(v('mug') * 1.6 - .2)));
    around('mug', 53, 41.5, tip, grown(v('mug')), `translate(${f(mx)} ${f(my)}) `);
    put('phones', 'opacity', f(unit(v('phones') * 1.5)));
    at('phones', 0, -16 * (1 - v('phones')));
    put('page', 'fill', `color-mix(in srgb,#efe4d0,#fffaf0 ${f(100 * page)}%)`);
    at('page', 36, 45, 0, Math.cos(Math.PI * page), 1);

    const a = (v('cast') + v('rot') * .5) * Math.PI / 180, long = v('rod');
    const tx = 22 + (26 * Math.sin(a) - 36 * Math.cos(a)) * long, ty = 44 + up - (36 * Math.sin(a) + 26 * Math.cos(a)) * long;
    const fx = tx + v('swing'), fy = ty + Math.max(4, 48 * long - Math.max(0, v('cast')) * 1.05) + v('bob');
    put('rod', 'opacity', f(unit(long * 2)));
    put('tackle', 'opacity', f(unit(long * 2 - .6)));
    if (long > .01) {
      put('rod', 'd', `M22 ${f(44 + up)}L${f(tx)} ${f(ty)}`);
      put('line', 'd', `M${f(tx)} ${f(ty)}Q${f(tx)} ${f((ty + fy) / 2)} ${f(fx)} ${f(fy)}`);
      at('float', fx, fy);
      put('catch', 'opacity', f(unit(v('fish'))));
      at('catch', fx, fy + 2, cap(P.swing.v * .5, 30) - v('swing') * 3);
    }

    // The legs hang on the body: wherever it leans or stretches, the hips go along. Only behind the field they stay at its edge.
    const hid = unit(v('duck') * 3.4), fling = cap(pull * .1, 16), short = 1 - hid, slope = v('rot') * Math.PI / 180;
    style('legs', 'opacity', hid < 1 ? 1 : 0);
    for (const [name, x, turned] of [['g1', 30, v('l1') + fling], ['g2', 42, v('l2') - fling]]) {
      const dx = (x - 36) * (1 - sq * .8), dy = -3 * (1 + sq);
      const px = 36 + dx * Math.cos(slope) - dy * Math.sin(slope), py = Math.min(49.6, 52 + up + dx * Math.sin(slope) + dy * Math.cos(slope)) - 50;
      style(name, 'transform', `translate(${(px * 1.5).toFixed(3)}px,${(py * 1.5).toFixed(3)}px) rotate(${tilt(turned)}deg) scaleY(${f(short)})`);
    }
  }
  let weak = false;
  function tick(now) {
    if (!root.isConnected) { frame = 0; return; }
    // Jumps go at the full rate of the screen; small quiet movements on a fast one take every second frame, which looks the same and costs half.
    pace += (Math.min(30, now - beat) - pace) * .1;
    beat = now;
    // Where the processor draws instead of a video card, they take thirty frames a second.
    if (!swift && (weak ? now - last < 30 : pace < 7.5 && (odd = !odd))) { frame = requestAnimationFrame(tick); return; }
    const dt = Math.max(.001, Math.min(.034, (now - last) / 1000)), n = Math.ceil(dt / .004), step = dt / n;
    let live = false;
    last = now;
    if (drive && drive(now) === false) drive = null;
    for (const k in P) {
      const p = P[k];
      if (p.x === p.to && !p.v) continue;
      for (let i = 0; i < n; i++) { p.v += ((p.to - p.x) * p.k - p.v * p.c) * step; p.x += p.v * step; }
      if (Math.abs(p.to - p.x) > p.fine || Math.abs(p.v) > p.fine * 12) live = true; else { p.x = p.to; p.v = 0; }
    }
    if (P.y.x < 0) P.y.x = P.y.v = 0; // he lands on the field and stays there, no sinking and floating up
    const soft = 1 - Math.exp(-dt / .05);
    pull += (P.y.v - pull) * soft;
    turn += (P.rot.v - turn) * soft;
    if (Math.abs(pull) + Math.abs(turn) > .5) live = true; else pull = turn = 0;
    draw();
    frame = live || drive ? requestAnimationFrame(tick) : 0;
  }
  function wake() {
    if (frame || !root?.isConnected) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  // Something that goes to and fro for a while: `run` gets the share of the time and how strong it is.
  const wave = (ms, run) => {
    const from = performance.now();
    drive = (now) => { const k = Math.max(0, (now - from) / ms); if (k >= 1) return false; run(k, Math.sin(Math.PI * k)); };
    wake();
  };

  // Small things that fly off: a heart, a note, steam, drops, z.
  const BITS = {
    heart: { d: 'M0 4C-3 1.6-4.6 0-4.6-2A2.5 2.5 0 0 1 0-3.3 2.5 2.5 0 0 1 4.6-2C4.6 0 3 1.6 0 4Z', fill: '#e8806a' },
    note: { d: 'M0 0v-8l4-1v2l-3 .8V.4A2 1.7 0 1 1 0-1Z', class: 'pet-ink' },
    steam: { d: 'M0 0q-2-2.5 0-5t0-5', class: 'pet-steam' },
    drop: { d: 'M-1.1 0a1.1 1.1 0 0 1 2.2 0 1.1 1.1 0 0 1-2.2 0Z', fill: '#6f9fd8' },
    z: { d: 'M0-4.4h4.2L0 0h4.4', class: 'pet-z' },
    flake: { d: 'M0-2.6v5.2M-2.250-1.3l4.5 2.6M-2.250 1.3l4.5-2.6', class: 'pet-flake' },
    glint: { d: 'M-.8 0h1.6M0-.8v1.6', class: 'pet-star' },
  };
  function bit(kind, x, y, dx, dy, ms = 1300) {
    if (still.matches || !root.isConnected) return;
    const g = document.createElementNS(NS, 'g'), el = document.createElementNS(NS, 'path'), drop = kind === 'drop', mid = drop ? dy - 5 : dy * .3;
    for (const [k, v] of Object.entries(BITS[kind])) el.setAttribute(k, v);
    g.setAttribute('transform', `translate(${x} ${y})`);
    g.append(el);
    bits.append(g);
    el.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: .95, offset: .3, transform: `translate(${dx * .4}px,${mid}px)` }, { opacity: 0, transform: `translate(${dx}px,${dy}px) scale(${drop ? .7 : 1.15})` }],
      { duration: ms, easing: 'ease-out', fill: 'both' }).onfinish = () => g.remove();
  }
  const splash = (n) => { for (let i = 0; i < n; i++) bit('drop', P.swing.x - 14 + (i - n / 2) * 1.5, 64, (i - (n - 1) / 2) * 5, 2, 520); };

  // ---- scenes. A new one breaks off the one before; the springs carry over, so nothing jumps.
  async function act(run, fast = false) {
    const me = ++scene;
    swift = fast;
    clearTimeout(timer);
    drive = null;
    const wait = (ms) => new Promise((ok, no) => setTimeout(() => (me === scene && root.isConnected ? ok() : no(STOP)), ms));
    try { await run(wait); } catch (e) { if (e !== STOP) throw e; return; }
    if (me === scene) later();
  }
  // Without animations he simply is where he should be.
  function settle() {
    scene++;
    clearTimeout(timer);
    drive = null;
    set({ ...HOME, ...POSE[mood], duck: ducked ? PEEK : 0 });
    later();
  }
  const any = (list, not) => { const rest = list.filter((x) => x !== not); return rest[Math.floor(Math.random() * rest.length)] || list[0]; };
  function blink() {
    if (P.lid.to !== 1 || P.joy.to > .5) return;
    go({ lid: 0 });
    setTimeout(() => { if (mood !== 'sleep') go({ lid: 1 }); }, 95);
  }
  // The lights under the field take turns while something goes on; at rest all of them simply shine.
  async function twinkle(wait, times) {
    const row = root.querySelector('.pet-lights').classList;
    try { for (let i = 0; i < times; i++) { row.toggle('one', !(i % 2)); row.toggle('two', !!(i % 2)); await wait(480); } } finally { row.remove('one', 'two'); }
  }
  const rays = () => { let d = ''; for (let i = 0; i < 9; i++) { const a = (i + Math.random()) * Math.PI * 2 / 9, r = 3.5 + Math.random() * 4.5; d += `M${f(4 + Math.cos(a) * 2)} ${f(-15 + Math.sin(a) * 2)}L${f(4 + Math.cos(a) * r)} ${f(-15 + Math.sin(a) * r)}`; } return d; };
  // Only for New Year, while he sits with empty paws.
  const FEAST = {
    snow: async (wait) => {
      go({ ey: -2.4, la: -10, lb: 10 });
      for (let i = 0; i < 12; i++) bit('flake', -26 + ((i * 37) % 108), 2 + (i * 7) % 13, (i % 2 ? 5 : -5), 34 + (i * 5) % 12, 2300 + (i * 370) % 1500);
      const lights = twinkle(wait, 6);
      await wait(900); go({ ex: -2.4 }); await wait(700); go({ ex: 2.2 }); await wait(600); go({ ex: 0, ey: 0, joy: 1 }); kick({ y: 60 }); await lights; pose();
    },
    sparkler: async (wait) => {
      go({ ex: 2.2, ey: 1.6, rot: 4 }); await wait(300); go({ spark: 1, bx: 58, by: 39, rot: 0, ex: 2.2, ey: -1.2 }); await wait(420);
      let lit = 0;
      wave(3600, (k) => { const now = performance.now(); if (now - lit < 50) return; lit = now; put('star', 'd', k < .95 ? rays() : ''); go({ bx: 58 + Math.sin(k * 25) * 1.6, by: 38 + Math.cos(k * 25) * 1.4 }); });
      const lights = twinkle(wait, 7);
      for (let i = 0; i < 9; i++) { if (i === 3) go({ joy: 1 }); bit('glint', 62, 23, Math.cos(i * 2.4) * 12, Math.sin(i * 2.4) * 9 + 4, 700); await wait(380); }
      await lights; put('star', 'd', ''); go({ spark: 0, joy: 0 }); await wait(300); pose();
    },
  };
  const ACTS = {
    sit: {
      swing: async (wait) => { wave(2600, (k, e) => { const s = Math.sin(k * Math.PI * 6) * 21 * e; go({ l1: s, l2: -s, rot: s * .09 }); }); await wait(2650); pose(); },
      look: async (wait) => { go({ ex: -2.5, rot: -3 }); await wait(850); blink(); go({ ex: 2.5, rot: 3 }); await wait(950); pose(); },
      leaves: async (wait) => { kick({ la: -190 }); await wait(140); kick({ lb: 190 }); go({ ey: -1.8 }); await wait(600); pose(); },
      stretch: async (wait) => { go({ sq: -.07, lid: 0 }); await wait(280); go({ sq: .13, la: -20, lb: 20, ax: 14, ay: 35, bx: 58, by: 35, l1: 14, l2: -14, oh: .5 }); await wait(900); pose(); kick({ sq: -1 }); },
    },
    read: {
      lines: async (wait) => { for (let i = 0; i < 3; i++) { go({ ex: -1.9, ey: 1.5 + i * .3 }); await wait(190); go({ ex: 1.9 }); await wait(620); } pose(); },
      turn: async (wait) => { go({ ex: 1.8 }); await wait(240); go({ bx: 49, by: 46 }); await wait(130); go({ page: 1, bx: 30, by: 46.5, ex: -1.8 }); await wait(520); set({ page: 0 }); pose({ ex: -1.8 }); await wait(300); pose(); },
      laugh: async (wait) => { go({ joy: 1 }); for (let i = 0; i < 3; i++) { kick({ y: 34, sq: -.5 }); await wait(170); } await wait(420); pose(); },
    },
    tea: {
      steam: async (wait) => { for (let i = 0; i < 3; i++) { bit('steam', 48 + (i % 2) * 5, 35, 0, -8, 1900); await wait(520); } },
      sip: async (wait) => {
        go({ ex: 1.8, ey: 1.6 }); await wait(300); go({ sip: 1, rot: -3, ex: 0, ey: 0 }); await wait(520); go({ lid: 0 }); kick({ sq: .4 }); await wait(850);
        go({ sip: 0, rot: 0 }); await wait(330); go({ lid: 1, joy: 1, la: -12, lb: 12 }); bit('steam', 50, 35, 0, -8, 1900); await wait(1000); pose();
      },
      warm: async (wait) => { go({ warm: 1, ax: 29.5, ay: 43.5, ey: 1.8 }); await wait(620); go({ lid: 0, sq: -.03 }); bit('steam', 34, 32, 0, -8, 1900); await wait(420); bit('steam', 39, 32, 0, -8, 1900); await wait(900); go({ lid: 1 }); await wait(260); pose(); },
    },
    fish: {
      bobbing: async (wait) => { for (let i = 0; i < 2; i++) { go({ bob: 2.2 }); await wait(620); go({ bob: -.8 }); await wait(620); } go({ bob: 0 }); },
      empty: async (wait) => { go({ cast: 17 }); await wait(620); go({ smile: -.6, ey: .4 }); kick({ swing: 20 }); await wait(900); go({ cast: 0 }); await wait(300); splash(2); pose(); },
      bite: async (wait) => {
        kick({ bob: 90 }); go({ ey: 1.8, ex: -2.6 }); await wait(420); kick({ bob: 120, la: -150, lb: 150 }); go({ oh: .45 }); await wait(420);
        splash(4); go({ fish: 1, oh: 0, cast: 26, rot: 7, sq: .05, lid: 1 }); kick({ swing: 70 }); await wait(620); go({ joy: 1 }); kick({ y: 70 }); await wait(300); kick({ swing: -60 }); await wait(750);
        go({ joy: 0, rot: 0, cast: 0, ex: -2.4 }); await wait(330); go({ fish: 0 }); splash(4); await wait(400); go({ ey: 1.8 }); bit('heart', 14, 30, -3, -12); await wait(650); pose(); // he lets it go
      },
    },
    music: {
      nod: async (wait) => {
        wave(3200, (k, e) => { const s = Math.sin(k * Math.PI * 10) * Math.min(1, e * 3); go({ rot: s * 4.5, l1: Math.max(0, s) * 18, l2: Math.min(0, s) * 18, sq: -Math.abs(s) * .03 }); });
        for (let i = 0; i < 3; i++) { bit('note', i % 2 ? 6 : 64, 18, i % 2 ? -5 : 6, -13, 1500); await wait(1050); }
        await wait(80); pose();
      },
      feel: async (wait) => { go({ joy: 1 }); wave(2600, (k, e) => { const s = Math.sin(k * Math.PI * 4) * e; go({ rot: s * 7, la: s * 9, lb: s * 9 }); }); bit('note', 64, 18, 6, -13, 1500); await wait(2650); pose(); },
    },
    sleep: {
      breathe: async (wait) => { go({ sq: .035 }); bit('z', 52, 18, 7, -13, 2300); await wait(1300); go({ sq: -.05 }); bit('z', 57, 14, 8, -15, 2300); await wait(1300); },
      dream: async (wait) => { kick({ l1: 120 }); await wait(260); kick({ l1: 90, la: 60 }); go({ smile: 1.3 }); await wait(800); pose(); },
    },
  };
  const rest = () => (weak || navigator.hardwareConcurrency <= 4 ? 2.2 : 1); // on a small computer, or without a video card, he is lazier
  // What next. No timer at all while nobody could see it.
  const seen = () => root?.isConnected && !still.matches && !ducked && !covered && root.offsetWidth > 330 && window.parent.document.hasFocus(); // narrower than that ui.css hides him
  function later() {
    clearTimeout(timer);
    if (!seen() || Date.now() - moved > DEEP) return;
    weak = /software/i.test(window.parent.windowUtils.layerManagerType);
    timer = setTimeout(() => {
      if (!seen()) return;
      const now = Date.now();
      if (mood !== 'music' && mood !== 'sleep') {
        if (now - moved > TIRED) return change('sleep');
        if (now - since > CHANGE) return change(any(['sit', 'read', 'tea', 'fish'], mood));
      }
      if (Math.random() < .45) blink();
      const list = festive && mood === 'sit' ? { ...ACTS.sit, ...FEAST } : ACTS[mood];
      did = festive && fresh && mood === 'sit' ? 'snow' : any(Object.keys(list), did);
      if (mood === 'sit') fresh = false;
      act(list[did]);
    }, (4000 + Math.random() * 6000) * rest());
  }

  const yawn = async (wait) => { go({ oh: 1, lid: .35, sq: .07, la: -12, lb: 12 }); await wait(900); go({ oh: 0, lid: 0, sq: -.04 }); await wait(350); go({ lid: .6 }); await wait(400); };
  const getUp = async (wait) => { mood = 'sit'; pose({ oh: .4 }); kick({ y: 120, la: -200, lb: 200 }); await wait(420); go({ oh: 0 }); blink(); await wait(260); go({ ex: -2.4 }); await wait(280); go({ ex: 2.4 }); await wait(300); go({ ex: 0 }); };
  function change(next) {
    const from = mood;
    since = Date.now();
    if (next === from) return;
    if (still.matches || !root?.isConnected || ducked) { mood = next; if (!ducked && root?.isConnected) settle(); return; }
    act(async (wait) => {
      if (from === 'sleep') await getUp(wait);
      if (TOOL[from]) { go({ [TOOL[from]]: 0, ax: 19, ay: 46, bx: 53, by: 46, ex: 0, ey: 1.5, fish: 0, cast: 0, sip: 0, warm: 0, joy: 0, page: 0 }); await wait(300); }
      mood = next;
      if (next === 'sleep') { await yawn(wait); pose(); return wait(700); }
      if (next === 'music') { go({ ey: -2, la: -20, lb: 20 }); await wait(260); }
      else if (TOOL[next]) { const side = next === 'fish' ? -1 : 1; go({ rot: 5 * side, ex: 2.3 * side, ey: 1.8 }); await wait(330); } // he takes it from beside him
      pose();
      kick({ sq: -.8 });
      if (next === 'fish') { set({ cast: 30 }); go({ cast: 0 }); await wait(420); splash(4); }
      await wait(500);
    });
  }
  function enter() {
    const then = sound ? 'music' : 'sit';
    mood = 'sit';
    since = Date.now();
    if (still.matches || ducked) { mood = then; return settle(); }
    act(async (wait) => {
      set({ ...HOME, duck: 2.9 });
      await wait(300); go({ duck: 1.75 }); await wait(420); kick({ la: -120, lb: 120 });
      go({ duck: PEEK, ex: -2.5, ey: -.5 }); await wait(480); blink(); go({ ex: 2.5 }); await wait(480); go({ ex: 0 }); await wait(160);
      go({ duck: .8, sq: -.06 }); await wait(130); go({ duck: 0, sq: 0, ey: 0 }); kick({ y: 165 }); await wait(430); kick({ sq: -1.6 }); await wait(500);
      if (then !== 'sit') setTimeout(() => { if (mood === 'sit' && sound) change(then); });
    }, true);
  }

  // ---- the search: he hides behind the field and reads along
  let letters = 0;
  function read(length) {
    if (!ducked || still.matches) return;
    go({ ex: -2.7 + Math.min(1, length / 34) * 2.4, ey: 1.6 });
    const side = letters++ % 2 ? -38 : 38;
    kick({ la: side, lb: -side });
  }
  function hide() {
    if (mood === 'sleep') mood = 'sit';
    if (still.matches) return settle();
    act(async (wait) => { go({ ...HOME, sq: -.05, duck: PEEK }); await wait(300); go({ sq: 0 }); }, true);
  }
  function rise(glad) {
    since = Date.now();
    mood = sound ? 'music' : mood === 'music' ? before : mood;
    if (still.matches) return settle();
    act(async (wait) => {
      go({ sq: -.08 }); await wait(90);
      pose({ duck: 0, joy: glad ? 1 : 0, ...(glad ? { la: -20, lb: 20 } : {}) }); kick({ y: glad ? 190 : 90 }); await wait(420);
      if (glad) { bit('heart', 55, 18, 4, -13); await wait(700); }
      pose(); await wait(400);
    }, true);
  }

  // ---- the mouse
  let pats = 0, patted = 0, strokes = 0, stroked = 0, back = 0;
  function pat() {
    if (ducked || still.matches) return;
    if (mood === 'sleep') return change('sit');
    pats = Date.now() - patted < 1100 ? pats + 1 : 1;
    patted = Date.now();
    if (pats === 4) {
      pats = 0;
      return act(async (wait) => {
        go({ joy: 1, la: -26, lb: 26 });
        wave(1500, (k, e) => go({ rot: Math.sin(k * Math.PI * 12) * 8 * e }));
        for (let i = 0; i < 5; i++) { bit('heart', 20 + i * 8, 18, (i - 2) * 4, -14); await wait(150); }
        await wait(900); pose();
      });
    }
    act(async (wait) => { go({ joy: 1, la: -17, lb: 17, sq: -.13 }); bit('heart', 55, 18, 4, -13); await wait(110); go({ sq: .05 }); kick({ y: 172 }); await wait(330); go({ sq: 0 }); kick({ sq: -1.2 }); await wait(650); pose(); }, true);
  }
  function stroke(event) {
    if (ducked || mood === 'sleep' || still.matches) return;
    const now = Date.now(), side = event.movementX > 0 ? 4 : -4;
    strokes = now - stroked < 260 ? strokes + Math.abs(event.movementX) : 0;
    stroked = now;
    if (strokes < 130) return;
    strokes = -400;
    act(async (wait) => { go({ joy: 1, sq: -.05, la: -20, lb: 20, rot: side }); bit('heart', 52, 18, 5, -13); await wait(1300); pose(); });
  }
  document.addEventListener('mousemove', (event) => {
    const rested = Date.now() - moved > DEEP;
    moved = Date.now();
    if (!root?.isConnected || ducked || covered || mood === 'sleep' || still.matches) return rested && later();
    const r = root.getBoundingClientRect(), x = event.clientX - (r.right - 100), y = event.clientY - (r.bottom - 20), far = Math.hypot(x, y) || 1;
    if (far > (mood === 'sit' || mood === 'music' ? 420 : 150)) return;
    const k = Math.min(1, far / 60);
    go({ ex: x / far * k * 2.6, ey: y / far * k * 2 });
    clearTimeout(back);
    back = setTimeout(() => { if (!ducked && mood !== 'sleep') go({ ex: POSE[mood].ex || 0, ey: POSE[mood].ey || 0 }); }, 1400);
  }, { passive: true });
  window.parent.addEventListener('activate', () => { moved = Date.now(); later(); });
  window.velm.on('typed', read);

  // ---- colour. He goes with the window, whatever colour the site beside him has given it. For known hues it was chosen by eye: [hue of the window, his hue, strength, lighter by, cheeks and things]; between two of them he takes the middle.
  const SHADES = [[20, 47, .11, .07, 'peach'], [42, 83, .1, .1, 'sand'], [156, 163, .085, 0, 'mint'], [192, 212, .075, 0, 'sea'], [214, 250, .095, 0, 'sky'], [262, 297, .105, 0, 'lavender'], [342, 363, .115, .04, 'rose'], [380, 407, .11, .07, 'peach']];
  let look = null;
  function shadeOf(h, s) {
    h = ((h % 360) + 360) % 360;
    if (h < 20) h += 360;
    const i = SHADES.findIndex((it) => it[0] >= h) || 1, a = SHADES[i - 1], b = SHADES[i], k = (h - a[0]) / (b[0] - a[0]), mix = (n) => a[n] + (b[n] - a[n]) * k;
    return { hue: mix(1) % 360, k: mix(2) * Math.min(1, s / .3), up: mix(3), shade: s < .12 ? 'graphite' : (k < .5 ? a : b)[4] };
  }
  function color(h, s) { look = shadeOf(h, s); paint(); }
  function paint() {
    if (!root || !look) return;
    root.dataset.shade = look.shade;
    root.style.setProperty('--hue', look.hue.toFixed(1));
    root.style.setProperty('--k', look.k.toFixed(4));
    root.style.setProperty('--up', look.up.toFixed(3));
  }

  // New Year: from 15 December to 14 January he is dressed for it, by the clock of the computer. For checks: VelmPet.dress(true | false | null).
  function dress(on = forced) {
    forced = on;
    const now = new Date(), day = (now.getMonth() + 1) * 100 + now.getDate(), next = forced ?? (day >= 1215 || day <= 114);
    if (root) root.classList.toggle('festive', next);
    if (next === festive) return;
    festive = fresh = next;
    wake();
  }

  function make() {
    root = document.getElementById('t-pet').content.firstElementChild.cloneNode(true);
    for (const el of root.querySelectorAll('[data-p]')) parts[el.dataset.p] = { el };
    bits = root.querySelector('.pet-bits');
    for (const who of root.querySelectorAll('.pet-who')) { who.addEventListener('click', pat); who.addEventListener('mousemove', stroke); }
    paint();
  }

  let glance = false;
  // Told about every change of the window. `field` is the field he sits on, none when there is no new tab in sight.
  function tell(state, field, id) {
    if (!state.pet || !field) { root?.remove(); was = false; return; }
    if (!root) make();
    // On two screens a search in the other one is none of his business: he stays where he sits and only looks there.
    const search = state.popup === 'palette', asking = search && id === state.active, beside = search && !asking && state.panes.includes(state.active), hush = state.passing || state.popup === 'welcome', loud = state.tabs.some((t) => t.sound);
    const shut = covered;
    if (beside !== glance) { glance = beside; if (!still.matches && mood !== 'sleep') go({ ex: beside ? (state.panes.indexOf(state.active) > state.panes.indexOf(id) ? 2.7 : -2.7) : POSE[mood].ex || 0, ey: beside ? .6 : POSE[mood].ey || 0 }); }
    covered = !!state.popup && !asking;
    if (secret !== state.private) { secret = state.private; wake(); }
    if (root.nextElementSibling !== field) field.before(root);
    dress();

    if (!was) { // from a site to a new tab: on a fresh one he climbs up, on a known one he already sits
      ducked = asking;
      sound = loud;
      if (loud) { if (mood !== 'music') before = mood; mood = 'music'; } else if (mood === 'music') mood = before;
      was = true;
      waiting = hush;
      if (hush) { set({ ...HOME, duck: 2.9 }); return; }
      if (met.has(id)) settle(); else enter();
      met.add(id);
      return;
    }
    if (waiting) {
      if (hush) return;
      waiting = false;
      ducked = asking;
      met.add(id);
      return enter();
    }
    met.add(id);
    if (calm !== still.matches) { calm = still.matches; settle(); }
    if (sound !== loud) {
      sound = loud;
      if (loud) before = mood === 'sleep' ? 'sit' : mood;
      if (loud || mood === 'music') change(loud ? 'music' : before);
    }
    if (ducked !== asking) {
      ducked = asking;
      moved = Date.now();
      if (asking) hide(); else rise(!!state.tabs.find((t) => t.id === state.active)?.loading);
    } else if (shut && !covered) later();
  }

  window.VelmPet = { tell, color, shadeOf, get mood() { return mood; }, get ducked() { return ducked; }, get busy() { return !!frame; }, change, dress, get festive() { return festive; }, act: (name) => act(ACTS[mood][name] || FEAST[name]), enter };
})();
