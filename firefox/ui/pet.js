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
  let wear = '', place = null, held = null, dropped = 0, playing = false, greeted = 0, flew = 0, caught = -1, woke = '', clock = null, below = false, hid = 0, threw = 0, cheered = 0, cheerDay = '', bell = 0, date = null; // what he wears, where he sits, who holds him, and what he has done already
  const moth = { x: 0, y: 0, r: 0, beat: 48 }, snow = { x: 0, y: 0, s: 1 }, cord = { x: 52, y: 50, tx: 52, ty: 60, bend: 0 }, today = () => (date ? new Date(date) : new Date()), hour = () => clock ?? today().getHours(), isNight = () => hour() >= 22 || hour() < 6;
  let festive = false, forced = null, fresh = false; // New Year: see dress()
  let pull = 0, turn = 0, pace = 16, beat = 0, odd = false; // how fast the body goes, softened: a push must not throw the petals over in one frame
  let scene = 0, timer = 0, frame = 0, last = 0, drive = null, since = 0, moved = Date.now(), was = false, did = '';
  const met = new Set();

  // ---- springs
  const P = {};
  const spring = (k, c, ...names) => names.forEach((n) => { P[n] = { x: 0, v: 0, to: 0, k, c, fine: /^(sq|lid|joy|oh|duck|book|mug|phones|rod|spark|sip|warm|page|fish|pad|file|wing|wear|night|leaf|rope|dizzy|ball|splat)$/.test(n) ? .002 : .02 }; });
  spring(190, 17, 'y', 'rot', 'sq'); spring(150, 9, 'la', 'lb'); spring(230, 26, 'ex', 'ey');
  spring(1500, 72, 'lid'); spring(420, 38, 'joy', 'oh'); spring(210, 21, 'ax', 'ay', 'bx', 'by'); spring(170, 20, 'duck');
  spring(240, 22, 'book', 'mug', 'phones', 'rod', 'spark'); spring(110, 17, 'sip', 'warm', 'page'); spring(130, 12, 'cast'); spring(120, 9, 'bob', 'swing'); spring(200, 24, 'fish');
  spring(220, 22, 'pad'); spring(150, 19, 'file', 'fall'); spring(130, 23, 'wing'); spring(240, 13, 'wear'); spring(210, 17, 'night'); spring(190, 21, 'px');
  spring(240, 17, 'leaf'); spring(200, 26, 'rope', 'dizzy', 'ball', 'splat');
  const HOME = { y: 0, rot: 0, sq: 0, la: 0, lb: 0, ex: 0, ey: 0, lid: 1, joy: 0, oh: 0, ax: 17, ay: 42, bx: 55, by: 42, book: 0, mug: 0, phones: 0, rod: 0, spark: 0, sip: 0, warm: 0, page: 0, cast: 0, bob: 0, swing: 0, fish: 0, pad: 0, file: 0, fall: 0, wing: 0, night: 0, leaf: 0, rope: 0, dizzy: 0, ball: 0, splat: 0 };
  const POSE = {
    sit: {}, read: { ax: 21.5, ay: 49, bx: 50.5, by: 49, book: 1, ey: 1.8 }, tea: { mug: 1, bx: 58, by: 43.5 },
    fish: { rod: 1, ax: 19, ay: 42, ex: -1.8, ey: 1 }, music: { phones: 1 }, play: { pad: 1, ax: 24, ay: 46, bx: 48, by: 46, ey: 1.8 }, sleep: { lid: 0, la: -30, lb: 32, rot: 4, sq: -.05, ay: 44, by: 44 },
  };
  const TOOL = { read: 'book', tea: 'mug', fish: 'rod', music: 'phones', play: 'pad' };
  const REST = [17, 42, 55, 42]; // where the paws are while they do nothing, and then nobody sees them
  const go = (t) => { for (const k in t) P[k].to = t[k]; wake(); };
  const kick = (t) => { for (const k in t) P[k].v += t[k]; wake(); };
  const set = (t) => { for (const k in t) { P[k].x = P[k].to = t[k]; P[k].v = 0; } wake(); };
  // The rod is cast to his left. At the left end of the field there is no field to cast into, so there he does it all the other way round.
  let way = 1;
  const turned = (t) => {
    if (way > 0) return t;
    const { ax, ay, bx, by, ...r } = t;
    for (const k of ['ex', 'rot', 'swing']) if (k in r) r[k] = -r[k];
    if (ax !== undefined) Object.assign(r, { bx: 72 - ax, by: ay });
    if (bx !== undefined) Object.assign(r, { ax: 72 - bx, ay: by });
    return r;
  };
  const aim = () => { if (P.rod.x < .3) { const left = 50 + room() + spot(), right = 80 + 20 - spot(); way = left < 95 && right > left ? -1 : 1; } };
  const stand = () => (mood === 'fish' ? turned(POSE.fish) : POSE[mood]);
  const pose = (more) => { if (mood === 'fish') aim(); go({ ...HOME, ...stand(), night: +(mood === 'sleep' && isNight()), ...more }); };

  // ---- drawing
  const cap = (v, most) => Math.max(-most, Math.min(most, v)), unit = (v) => Math.max(0, Math.min(1, v)), f = (n) => n.toFixed(2);
  const tilt = (n) => (Math.abs(n) < .02 ? '.02' : f(n)); // never quite straight: a shape that stands straight is moved to whole pixels by the engine, and at the end of every movement he jumped aside by one
  const put = (name, key, value) => { const it = parts[name]; value = String(value); if (it[key] !== value) { it[key] = value; it.el.setAttribute(key, value); } };
  // The eyes are plain boxes and not a drawing: the engine draws a picture in steps of a quarter of a pixel, and their slow last move showed it.
  const style = (name, key, value) => { const it = parts[name]; value = String(value); if (it[key] !== value) { it[key] = value; it.el.style[key] = value; } };
  const at = (name, x, y, r = 0, sx = 1, sy = sx) => put(name, 'transform', `translate(${f(x)} ${f(y)}) rotate(${tilt(r)}) scale(${f(sx)} ${f(sy)})`);
  const around = (name, x, y, r, s = 1, first = '', then = '') => put(name, 'transform', `${first}translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${f(s)}) translate(${-x} ${-y})${then}`);

  function draw() {
    style('self', 'transform', `translateX(${P.px.x.toFixed(2)}px)`);
    const v = (k) => P[k].x, up = v('duck') * 17 - v('y'), sq = v('sq') + cap(pull * .0007, .07);
    const lying = tilt(v('rot')), wide = f(1 - sq * .8), tall = f(1 + sq), all = `translate(0 ${f(up)}) translate(36 52) rotate(${lying}) scale(${wide} ${tall}) translate(-36 -52)`;
    put('body', 'transform', all);
    put('things', 'transform', all);
    style('face', 'transform', `translateY(${(up * 1.5).toFixed(3)}px) rotate(${lying}deg) scale(${wide},${tall})`);
    const lag = cap(pull * .11, 24), lean = cap(-turn * .16, 16); // the petals come after the body
    const leaf = 1 + .95 * v('leaf'), hinge = `translate(0 ${f(-1.9 * v('leaf'))}) `; // in the air they open wide and carry him
    around('la', 34, 25, v('la') - lag + lean, leaf, hinge);
    around('lb', 36.7, 24.4, v('lb') + lag + lean, leaf, hinge);

    const lid = Math.max(.1, v('lid')), shut = mood === 'sleep' && v('lid') < .25, joy = v('joy') > .5, o = Math.max(0, v('oh'));
    style('open', 'opacity', secret || shut || joy ? 0 : 1);
    put('arcs', 'opacity', !secret && (shut || joy) ? 1 : 0);
    put('arcs', 'd', joy ? 'M26.5 38.5q3-4 6 0M39.5 38.5q3-4 6 0' : 'M26.5 37.5q3 2.4 6 0M39.5 37.5q3 2.4 6 0');
    put('shades', 'opacity', secret ? 1 : 0);
    // He has no mouth: what surprises him is seen in his eyes. Over a book or a mug they look out a little higher.
    const open = 1 + .22 * o, high = 37 + v('ey') - Math.max(v('book'), v('pad')) * .8;
    const apart = -2 * v('ey') * v('dizzy'); // dizzy, his eyes go round each its own way
    for (const [name, x, off] of [['e1', 44.25, 0], ['e2', 63.75, apart]]) style(name, 'transform', `translate(${(x + v('ex') * 1.5).toFixed(3)}px,${((high + off) * 1.5).toFixed(3)}px) scale(${f(open)},${f(lid * open)})`);
    const sip = v('sip'), page = unit(v('page')), grown = (n) => Math.max(.01, .4 + .6 * n);
    at('a1', v('ax'), v('ay'));
    const busy = Math.max(v('book'), v('mug'), v('rod'), v('spark'), v('pad')), paw = (x, y, at) => f(unit(Math.max(busy, (Math.hypot(v(x) - REST[at], v(y) - REST[at + 1]) - 3) / 3)));
    put('a1', 'opacity', paw('ax', 'ay', 0));
    put('a2', 'opacity', paw('bx', 'by', 2));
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

    const a = (v('cast') + v('rot') * way * .5) * Math.PI / 180, long = v('rod'), hand = way > 0 ? 22 : 50;
    const tx = hand + (26 * Math.sin(a) - 36 * Math.cos(a)) * long * way, ty = 44 + up - (36 * Math.sin(a) + 26 * Math.cos(a)) * long;
    const fx = tx + v('swing'), fy = ty + Math.max(4, 48 * long - Math.max(0, v('cast')) * 1.05) + v('bob');
    put('rod', 'opacity', f(unit(long * 2)));
    put('tackle', 'opacity', f(unit(long * 2 - .6)));
    if (long > .01) {
      put('rod', 'd', `M${hand} ${f(44 + up)}L${f(tx)} ${f(ty)}`);
      put('line', 'd', `M${f(tx)} ${f(ty)}Q${f(tx)} ${f((ty + fy) / 2)} ${f(fx)} ${f(fy)}`);
      at('float', fx, fy);
      put('catch', 'opacity', f(unit(v('fish'))));
      at('catch', fx, fy + 2, cap(P.swing.v * .5, 30) - v('swing') * 3);
    }

    // What he wears stands behind his things. For the night it makes room for the night cap, and under the headphones there is no room on his head.
    const w = v('wear'), night = unit(v('night') * 1.6 - .2), head = (1 - night) * (wear === 'cap' ? 1 - unit(v('phones') * 1.5) : 1) * (secret && wear === 'glasses' ? 0 : 1);
    put('worn', 'opacity', f(unit(w * 2) * head));
    around('worn', 36, 38, 0, Math.max(.01, .55 + .45 * w));
    put('hat', 'opacity', f(1 - night));
    put('nightcap', 'opacity', f(night));
    at('nightcap', 38 + lean * .1, 25.5 - (1 - v('night')) * 14, 6 + lean * .4, Math.max(.01, .6 + .4 * v('night')));
    // The gamepad and the butterfly are in front of him and do not lie down with him.
    put('pad', 'opacity', f(unit(v('pad') * 1.6 - .2)));
    if (v('pad') > .01) at('pad', (v('ax') + v('bx')) / 2, (v('ay') + v('by')) / 2 + 3.5 + up, (v('by') - v('ay')) * 1.6, Math.max(.01, .4 + .48 * v('pad')));
    put('file', 'opacity', f(unit(v('file') * 1.5)));
    if (v('file') > .01) at('file', (v('ax') + v('bx')) / 2, (v('ay') + v('by')) / 2 + v('fall') + .5, (v('by') - v('ay')) * 1.5, .7 + .3 * v('file'));
    // Below the field he is before it, not behind: nothing is cut off him there.
    if (parts.self.below !== below) root.classList.toggle('fallen', parts.self.below = below);
    put('rope', 'opacity', f(unit(v('rope'))));
    if (v('rope') > .01) {
      put('cord', 'd', `M${f(cord.x + 3)} ${f(cord.y - 1)}Q${f(cord.x + 3 + cord.bend)} ${f((cord.y + cord.ty) / 2)} ${f(cord.tx)} ${f(cord.ty)}`);
      at('hook', cord.x, cord.y);
    }
    put('stars', 'opacity', f(unit(v('dizzy'))));
    if (v('dizzy') > .01) ['s1', 's2', 's3'].forEach((name, i) => { const a = performance.now() / 200 + i * Math.PI * 2 / 3; at(name, 36 + Math.cos(a) * 21, 10 + up + Math.sin(a) * 5, 0, .8 + .3 * Math.sin(a)); });
    put('ball', 'opacity', f(unit(v('ball'))));
    if (v('ball') > .01) at('ball', snow.x, snow.y, 0, snow.s);
    put('splat', 'opacity', f(unit(v('splat'))));
    if (v('splat') > .01) at('splat', snow.x, snow.y, 0, snow.s);
    put('moth', 'opacity', f(unit(v('wing'))));
    if (v('wing') > .01) {
      at('moth', moth.x, moth.y, moth.r);
      for (const name of ['w1', 'w2']) put(name, 'transform', `scale(${f(.3 + .7 * Math.abs(Math.sin(performance.now() / moth.beat)))} 1)`);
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
    if (P.y.x >= 0 && !held) below = false;
    if (P.y.x < 0 && !below) P.y.x = P.y.v = 0; // he lands on the field and stays there, no sinking and floating up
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
  const SPARKS = ['#f2604c', '#f0a92c', '#3d9fe6', '#4fb85f'];
  function burst(x, y) {
    const sky = root.querySelector('.pet-sky svg'), n = weak ? 9 : 16;
    for (let i = 0; i < n * 1.5; i++) {
      const el = document.createElementNS(NS, 'circle'), inner = i >= n, a = (i % n + (inner ? .5 : 0)) * Math.PI * (inner ? 4 : 2) / n, r = inner ? 38 : 72, dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      el.setAttribute('r', inner ? 2.6 : 3.8);
      el.setAttribute('fill', SPARKS[(i + (x > 0)) % 4]);
      sky.append(el);
      el.animate([{ transform: `translate(${x}px,${y}px)`, opacity: 1 }, { transform: `translate(${x + dx * .9}px,${y + dy * .9}px)`, opacity: 1, offset: .45, easing: 'ease-in' }, { transform: `translate(${x + dx}px,${y + dy + 16}px) scale(.4)`, opacity: 0 }], { duration: 1700, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }).onfinish = () => el.remove();
    }
  }
  // Taken into the hand or thrown, he is all that moves: what flew around him (snow, notes, hearts, fireworks) and what came to visit goes out at once instead of travelling after him.
  function hush() {
    for (const el of [...bits.children, ...root.querySelector('.pet-sky svg').children]) {
      if (el.going) continue;
      el.going = true;
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'both' }).onfinish = () => el.remove();
    }
    put('star', 'd', '');
    for (const k of ['wing', 'file', 'ball', 'splat', 'spark']) if (P[k].x > 0) { P[k].to = 0; P[k].v = Math.min(P[k].v, -14 * P[k].x); }
  }
  const splash = (n) => { for (let i = 0; i < n; i++) bit('drop', P.swing.x + (way > 0 ? -14 : 86) + (i - n / 2) * 1.5, 64, (i - (n - 1) / 2) * 5, 2, 520); };

  // ---- scenes. A new one breaks off the one before; the springs carry over, so nothing jumps.
  // `air`: a flight, which brings him home itself. Any other scene which finds him away from his place brings him there first: else he stays hanging where the flight was broken off.
  let flying = false, late = false;
  // Asked to hide while he is on his way (a search was opened): the way comes first. Home, he hides if the search is still there.
  const away = () => held?.on || flying || P.y.x > 24 || P.y.x < -8;
  function arrived() {
    flying = false;
    if (!late) return false;
    late = false;
    ducked = true;
    hide();
    return true;
  }
  async function land(wait) {
    const x = spot(), dx = Math.abs(P.px.x - x), y = P.y.x;
    if (dx < 2 && Math.abs(y) < 24) return;
    if (y < -8) await VISIT.climb(wait);
    else if (y > 24 || dx > 160) await VISIT.float(wait);
    else { go({ px: x, y: 0, rot: 0 }); return wait(350); }
    below = false;
    await wait(260);
  }
  async function act(run, fast = false, air = false) {
    const me = ++scene, lost = !air && (flying || Math.abs(P.px.to - spot()) > 2);
    flying = air || lost;
    playing = true;
    swift = fast;
    clearTimeout(timer);
    drive = null;
    for (const k of ['wing', 'file', 'leaf', 'rope', 'dizzy', 'ball', 'splat']) if (P[k].to) go({ [k]: 0 }); // these belong to the scene before
    const wait = (ms) => new Promise((ok, no) => setTimeout(() => (me === scene && root.isConnected ? ok() : no(STOP)), ms));
    try { if (lost) { await land(wait); if (arrived()) return; } await run(wait); } catch (e) { if (e !== STOP) throw e; return; }
    if (me !== scene) return;
    playing = false;
    if (!arrived()) later();
  }
  // Without animations he simply is where he should be.
  function settle() {
    if (late) { late = false; ducked = true; }
    scene++;
    playing = below = flying = false;
    clearTimeout(timer);
    drive = null;
    if (mood === 'fish') aim();
    set({ ...HOME, ...stand(), px: spot(), night: +(mood === 'sleep' && isNight()), duck: ducked ? PEEK : 0 });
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
      sway: async (wait) => { wave(2600, (k, e) => { const s = Math.sin(k * Math.PI * 6) * e; go({ rot: s * 5, la: -s * 10, lb: -s * 10 }); }); await wait(2650); pose(); },
      hello: async (wait) => { kick({ y: 60 }); go({ rot: 0, la: 0, lb: 0, joy: 1 }); for (let i = 0; i < 3; i++) { go({ bx: 61, by: 27 }); await wait(150); go({ bx: 56, by: 29 }); await wait(150); } pose(); await wait(300); },
      look: async (wait) => { go({ ex: -2.5, rot: -3 }); await wait(850); blink(); go({ ex: 2.5, rot: 3 }); await wait(950); pose(); },
      leaves: async (wait) => { kick({ la: -190 }); await wait(140); kick({ lb: 190 }); go({ ey: -1.8 }); await wait(600); pose(); },
      stretch: async (wait) => { go({ sq: -.07, lid: 0 }); await wait(280); go({ sq: .13, la: -20, lb: 20, ax: 14, ay: 35, bx: 58, by: 35, oh: .5 }); await wait(900); pose(); kick({ sq: -1 }); },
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
      empty: async (wait) => { go({ cast: 17 }); await wait(620); go({ ey: .4 }); kick(turned({ swing: 20 })); await wait(900); go({ cast: 0 }); await wait(300); splash(2); pose(); },
      bite: async (wait) => {
        kick({ bob: 90 }); go(turned({ ey: 1.8, ex: -2.6 })); await wait(420); kick({ bob: 120, la: -150, lb: 150 }); go({ oh: .45 }); await wait(420);
        splash(4); go(turned({ fish: 1, oh: 0, cast: 26, rot: 7, sq: .05, lid: 1 })); kick(turned({ swing: 70 })); await wait(620); go({ joy: 1 }); kick({ y: 70 }); await wait(300); kick(turned({ swing: -60 })); await wait(750);
        go(turned({ joy: 0, rot: 0, cast: 0, ex: -2.4 })); await wait(330); go({ fish: 0 }); splash(4); await wait(400); go({ ey: 1.8 }); bit('heart', way > 0 ? 14 : 58, 30, -3 * way, -12); await wait(650); pose(); // he lets it go
      },
    },
    music: {
      nod: async (wait) => {
        wave(3200, (k, e) => { const s = Math.sin(k * Math.PI * 10) * Math.min(1, e * 3); go({ rot: s * 4.5, sq: -Math.abs(s) * .03 }); });
        for (let i = 0; i < 3; i++) { bit('note', i % 2 ? 6 : 64, 18, i % 2 ? -5 : 6, -13, 1500); await wait(1050); }
        await wait(80); pose();
      },
      feel: async (wait) => { go({ joy: 1 }); wave(2600, (k, e) => { const s = Math.sin(k * Math.PI * 4) * e; go({ rot: s * 7, la: s * 9, lb: s * 9 }); }); bit('note', 64, 18, 6, -13, 1500); await wait(2650); pose(); },
    },
    play: {
      press: async (wait) => { for (let i = 0; i < 9; i++) { kick(i % 2 ? { ay: 34 } : { by: 34 }); go({ ex: [-1.8, 1.4, 0][i % 3], rot: [-4, 4, 0][i % 3] }); await wait(190); } pose(); },
      bend: async (wait) => { go({ rot: 9, ex: 2.2, oh: .5 }); await wait(620); go({ rot: -8, ex: -2 }); kick({ ay: 34 }); await wait(560); pose(); },
      win: async (wait) => {
        for (let i = 0; i < 6; i++) { kick(i % 2 ? { ay: 40 } : { by: 40 }); await wait(130); }
        go({ rot: 0, joy: 1, ax: 14, ay: 31, bx: 58, by: 31, pad: 0 }); kick({ y: 185 }); for (let i = 0; i < 5; i++) bit('glint', 14 + i * 11, 14, (i - 2) * 6, -13, 900);
        await wait(480); kick({ y: 130, sq: -1.5 }); await wait(900); pose();
      },
    },
    sleep: {
      breathe: async (wait) => { go({ sq: .035 }); bit('z', 52, 18, 7, -13, 2300); await wait(1300); go({ sq: -.05 }); bit('z', 57, 14, 8, -15, 2300); await wait(1300); },
      dream: async (wait) => { kick({ la: 60 }); await wait(260); kick({ la: 90, lb: -50 }); await wait(800); pose(); },
    },
  };
  // The rare ones. A butterfly comes on a warm day, lands on his petal and goes; he waves after it.
  const mix = (a, b, k) => { k = unit(k); return a + (b - a) * k * k * (3 - 2 * k); };
  const ease = (t, a, b) => mix(0, 1, (t - a) / (b - a)), glide = (u) => .45 * u + .55 * mix(0, 1, u);
  const path = (s, run) => wave(s * 1000, (k) => run(k * s));
  const VISIT = {
    // Thrown, he flies on as fast as the hand was and bounces off the edges of the page. vx in pixels, vy in his own units, a second.
    fly: async (wait, vx, vy) => {
      const { left, right, top, bottom } = space();
      let last = performance.now(), done = null;
      const over = new Promise((ok) => { done = ok; });
      go({ ...HOME, y: P.y.x, phones: POSE[mood].phones || 0, oh: 1 });
      drive = (now) => {
        const dt = Math.min(.034, (now - last) / 1000);
        last = now;
        const under = P.y.x < 0 && vy <= 0, thick = Math.exp(-(under ? 7 : .9) * dt); // below the field the air holds him
        vx *= thick; vy = under ? vy * thick : vy - 1100 * dt;
        let px = P.px.x + vx * dt, y = P.y.x + vy * dt;
        if (px < left || px > right) { px = Math.max(left, Math.min(right, px)); vx *= -.62; kick({ sq: 2.2, rot: vx * .25 }); }
        if (y > top) { y = top; vy *= -.35; kick({ sq: -2 }); }
        if (y < bottom) { y = bottom; vy *= -.3; kick({ sq: -2 }); }
        if (P.y.x >= 0 && y < 0) { y = 0; vy *= -.36; vx *= .6; kick({ sq: Math.max(-3, -vy / 60) }); if (vy < 90) { vy = 0; } } // down onto the field
        below = y < 0;
        set({ px, y });
        const lean = cap(vx * .012, 20);
        go({ rot: lean, la: -lean * 1.3, lb: -lean * 1.3 });
        if (y > 0 ? vy > -110 || y < 24 : y < 0 && (vy > 0 || Math.hypot(vx, vy) > 110)) return true;
        done();
        return false;
      };
      wake();
      await Promise.race([over, wait(3500)]); await wait(0);
      drive = null;
      return vx;
    },
    // Let go high up, he opens his petals and floats down like a seed.
    float: async (wait, vx = 0) => {
      const x0 = P.px.x, y0 = P.y.x, x1 = spot(), edges = space(), D = Math.max(1, Math.min(4.6, y0 / 42)), T = .35 + D;
      swift = !weak;
      go({ ...HOME, y: y0, phones: POSE[mood].phones || 0, oh: .9, leaf: 1 });
      path(T, (t) => {
        const u = unit((t - .35) / D), left = 1 - ease(u, .7, 1), w = Math.sin(t * 2.9), o = ease(t, .1, .5);
        set({ y: y0 * (1 - .94 * glide(u) - .06 * ease(t, 0, .35)), px: mix(Math.max(edges.left, Math.min(edges.right, x0 + vx * .22 * (1 - Math.exp(-t / .22)))), x1, u / .9) + Math.cos(t * 2.9) * 13 * left * ease(t, .2, .9) });
        go({ rot: w * 9 * left, la: -30 * o + w * 6 * left, lb: 30 * o + w * 6 * left, ex: -w * 2 * left, ey: 1.5 * left, oh: t < .55 ? .9 : 0 });
      });
      await wait(T * 1000); swift = true; set({ y: 0, px: x1 }); go({ leaf: 0, la: 0, lb: 0, rot: 0, ex: 0, ey: 0 }); kick({ sq: -1.7 });
    },
    // Let go below the field, he throws a rope over its edge and climbs, one paw after the other.
    climb: async (wait) => {
      const x0 = P.px.x, y0 = P.y.x, x1 = spot(), wide = (x1 - x0) / 1.5, side = wide < -20 ? -1 : 1, n = Math.max(3, Math.min(12, Math.round(Math.hypot(y0, wide) / 16))), T = .7 + n * .34;
      swift = !weak;
      go({ ...HOME, y: y0, phones: POSE[mood].phones || 0 });
      // The rope goes straight from the hook to his paws, from wherever he hangs: the paws stay with him.
      const hold = (t) => {
        const k = Math.max(0, (t - .7) / .34), i = Math.min(n - 1, Math.floor(k)), part = k - i, right = i % 2, thrown = ease(t, .1, .5), up = -P.y.x;
        const gx = 36 + side * 15, gy = Math.max(26 + up, 46), hx = 36 + side * 16 + (x1 - P.px.x) / 1.5, hy = 50;
        const far = Math.hypot(hx - gx, hy - gy), near = unit((far - 6) / 14), dx = (hx - gx) / (far || 1) * near, dy = mix(-1, (hy - gy) / (far || 1), near);
        cord.x = gx + (hx - gx) * thrown - 3; cord.y = gy + (hy - gy) * thrown;
        cord.tx = gx - dx * 12; cord.ty = gy - dy * 12; cord.bend = Math.sin(t * 5) * 7 * (1 - ease(t, .4, .8));
        const lean = cap(Math.atan2(dx, -dy) * 57 * .3, 20), a = -P.rot.x * Math.PI / 180;
        const paw = (s) => { const x = gx + dx * s - 36, y = gy + dy * s - up - 52; return [36 + x * Math.cos(a) - y * Math.sin(a), 52 + x * Math.sin(a) + y * Math.cos(a)]; };
        const pull = 9 * (1 - ease(part, 0, .5)), [ax, ay] = paw(right ? 0 : k ? pull : 0), [bx, by] = paw(right ? pull : 5);
        go({ ...(side > 0 ? { ax, ay, bx, by } : { ax: bx, ay: by, bx: ax, by: ay }), ...(t < .5 ? { [side > 0 ? 'ax' : 'bx']: side > 0 ? 17 : 55, [side > 0 ? 'ay' : 'by']: 42 } : {}), rot: lean * thrown + (k ? (right ? 4 : -4) * Math.sin(unit(part) * Math.PI) : 0), ex: dx * 2.5, ey: dy * 2.5 });
        return (i + ease(part, .1, .7)) / n;
      };
      hold(0); set({ rope: 1 });
      path(T, (t) => { const done = hold(t); set({ y: y0 * (1 - done), px: x0 + (x1 - x0) * done }); });
      await wait(T * 1000); swift = true; set({ y: 0, px: x1 }); go({ rope: 0, rot: 0, ax: 17, ay: 42, bx: 55, by: 42, ex: 0, ey: 0 }); kick({ y: 110 }); await wait(260); kick({ sq: -1.4 });
    },
    // Shaken, he sees stars.
    dizzy: async (wait) => {
      go({ dizzy: 1, ax: 17, ay: 42, bx: 55, by: 42, joy: 0, oh: 0 });
      wave(2500, (k) => { const d = 1 - ease(k, .72, 1), a = k * 10.5; go({ rot: Math.sin(a) * 9 * d, la: Math.cos(a) * 12 * d, lb: Math.cos(a) * 12 * d, ex: Math.cos(k * 22) * 2.5 * d, ey: Math.sin(k * 22) * 2.2 * d }); });
      await wait(1850); go({ dizzy: 0 }); await wait(650); go({ rot: 0, la: 0, lb: 0, ex: 0, ey: 0 }); blink(); await wait(420); pose();
    },
    // In winter he makes a snowball and throws it into the glass of the screen. It slides down and melts.
    snowball: async (wait) => {
      threw = Date.now();
      const to = P.px.x < -room() / 2 ? 1 : -1;
      Object.assign(snow, { x: 36, y: 44, s: .3 }); go({ ball: 1, ey: 3, ax: 30, ay: 46, bx: 42, by: 46 });
      path(1.4, (t) => { const r = Math.sin(t * 17) * 3; snow.s = .3 + .75 * ease(t, .1, 1.3); go({ ax: 28 + r, bx: 44 - r }); }); await wait(1420);
      const hand = to > 0 ? { bx: 62, by: 24, ax: 24, ay: 40 } : { ax: 10, ay: 24, bx: 48, by: 40 }, hx = 36 + to * 25;
      go({ ...hand, rot: to * 11, ey: -1, ex: to * 2 }); path(.4, (t) => Object.assign(snow, { x: mix(36, hx, t / .4), y: mix(44, 21, t / .4), s: 1.05 })); await wait(420);
      go({ rot: -to * 7, ax: 17, ay: 42, bx: 55, by: 42 });
      const ex = 36 + to * 43;
      path(.42, (t) => { const u = t / .42; Object.assign(snow, { x: hx + (ex - hx) * u, y: 21 - Math.sin(u * Math.PI) * 22 - 16 * u, s: 1.05 + 3.2 * u * u }); }); await wait(420);
      set({ ball: 0, splat: 1 }); Object.assign(snow, { x: ex, y: 5, s: 2 }); go({ rot: 0, joy: 1, ex: 0, ey: 0 }); kick({ y: 60 });
      path(1.9, (t) => { snow.y = 5 + 16 * ease(t, .25, 1.9); snow.s = 2 + .2 * ease(t, 0, .15); if (t > .7 && P.splat.to) set({ splat: 1 - ease(t, .7, 1.85) }); });
      for (let i = 0; i < 4; i++) { kick({ sq: i % 2 ? .5 : -.5 }); await wait(230); }
      await wait(1000); set({ splat: 0 }); pose();
    },
    // He hides behind the field and looks out at one end of it, then at the other.
    peek: async (wait) => {
      hid = Date.now();
      const down = async () => { go({ duck: 2.9, ax: 17, ay: 42, bx: 55, by: 42 }); await wait(420); };
      go({ sq: -.08, ey: 1.5 }); await wait(130); go({ sq: 0 }); await down(); await wait(350);
      for (const [px, side] of [[20 - room(), 1], [20, -1]]) {
        set({ px }); go({ duck: .75, ex: side * 2.5, ey: -.4, ...(side > 0 ? { bx: 51, by: 35 } : { ax: 21, ay: 35 }) }); await wait(520); blink(); go({ ex: 0 }); await wait(420); go({ ex: side * 2.5 }); await wait(420); await down(); await wait(260);
      }
      set({ px: spot() }); go({ duck: 0, ex: 0, ey: 0, joy: 1 }); kick({ y: 150 }); await wait(430); kick({ sq: -1.6 }); await wait(750); pose();
    },
    // The new year has come: at midnight, and now and then until the fourth of January.
    cheer: async (wait) => {
      cheered = Date.now(); cheerDay = today().toDateString();
      go({ ...HOME, phones: POSE[mood].phones || 0, ey: -3 }); await wait(250);
      const lights = twinkle(wait, 10), year = parts.year.el, w = root.offsetWidth;
      year.textContent = today().getFullYear() + (today().getMonth() === 11 ? 1 : 0);
      burst(-w * .32, -150); await wait(500); go({ joy: 1, ey: 0 });
      year.animate([{ opacity: 0, transform: 'translateY(14px) scale(.9)' }, { opacity: 1, transform: 'none', offset: .12, easing: 'linear' }, { opacity: 1, transform: 'none', offset: .85, easing: 'ease-in' }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 5000, easing: 'cubic-bezier(.2,.9,.3,1)' });
      wave(3600, (k) => { const s = Math.sin(k * 50) * 2; go({ ax: 13, ay: 29 + s, bx: 59, by: 29 - s }); });
      kick({ y: 150 }); await wait(400); burst(w * .32, -175); await wait(500); kick({ y: 150 }); await wait(500); burst(-w * .24, -205); await wait(400); kick({ y: 150 }); await wait(500); burst(w * .22, -130); await wait(1300);
      pose({ joy: 1 }); await lights; pose();
    },
    butterfly: async (wait) => {
      const tip = () => 6.5 - P.y.x;
      flew = Date.now();
      Object.assign(moth, { x: -150, y: -14, r: 14, beat: 48 }); go({ wing: 1 });
      wave(2600, (k) => { Object.assign(moth, { x: mix(-150, 25, k), y: -14 + Math.sin(k * 11) * 9 * (1 - k) + (tip() + 14) * mix(0, 1, k), r: Math.cos(k * 9) * 14 * (1 - k) }); go({ ex: Math.max(-2.7, Math.min(0, (moth.x - 36) / 22)), ey: -1.8 }); });
      await wait(2620); go({ la: -10, ex: -1.6, ey: -2.2 }); kick({ la: -60 });
      wave(2200, () => Object.assign(moth, { x: 24, y: tip() + 1, r: -12, beat: 330 })); await wait(700); go({ joy: 1 }); await wait(1500); go({ joy: 0, la: 0 }); kick({ la: 60 });
      wave(2000, (k) => { Object.assign(moth, { x: mix(24, 105, k), y: mix(tip(), -62, k) + Math.sin(k * 10) * 6, r: 16, beat: 48 }); go({ ex: mix(-1.6, 2.7, k), ey: -2 }); });
      await wait(1100); for (let i = 0; i < 3; i++) { go({ bx: 62, by: 27 }); await wait(170); go({ bx: 57 }); await wait(170); }
      go({ wing: 0 }); await wait(250); pose();
    },
    // A file has come: he catches it over his head.
    file: async (wait) => {
      go({ ...HOME, phones: POSE[mood].phones || 0, ey: -2.5, oh: .4 }); set({ fall: -30 }); await wait(320); go({ ax: 25, ay: 20, bx: 47, by: 20, la: -46, lb: 46, file: 1, oh: .6 }); await wait(230);
      go({ fall: 0 }); await wait(260); kick({ sq: -3.2 }); go({ oh: 0 }); await wait(260); go({ joy: 1 }); kick({ y: 105 }); await wait(420); kick({ y: 80 }); await wait(1100);
      go({ joy: 0, file: 0, rot: 6, ex: 2.4, ey: 1.5 }); await wait(420); pose();
    },
  };
  const rest = () => (weak || navigator.hardwareConcurrency <= 4 ? 2.2 : 1); // on a small computer, or without a video card, he is lazier
  const isNew = () => today().getMonth() === 0 && today().getDate() < 5;
  // Midnight of New Year is worth a timer of its own: he may be asleep by then.
  function awaitYear() {
    const now = today();
    if (bell || now.getMonth() !== 11 || now.getDate() !== 31) return;
    bell = setTimeout(() => { bell = 0; if (!isNew()) return awaitYear(); if (seen() && !held && !flying) act(async (wait) => { if (mood === 'sleep') await getUp(wait); await VISIT.cheer(wait); }, true); }, new Date(now.getFullYear() + 1, 0, 1) - now + 60);
  }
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
        if (state.thrifty || now - moved > (isNight() ? TIRED / 3 : TIRED)) return change('sleep');
        // The first one who comes in the morning finds him stretching, and then he has his tea.
        const day = today().toDateString(), month = today().getMonth();
        if (isNew() && (cheerDay !== day || now - cheered > 20 * 60e3)) return act(VISIT.cheer);
        if (mood === 'sit' && hour() >= 6 && hour() < 11 && woke !== day) { woke = day; return act(async (wait) => { await ACTS.sit.stretch(wait); change('tea'); }); }
        if (now - since > CHANGE) return change(any(['sit', 'read', 'tea', ...(isNight() ? [] : ['fish']), ...(Math.random() < .5 ? ['play'] : [])], mood));
        if (mood === 'sit' && now - hid > 6 * 60e3 && Math.random() < .2) return act(VISIT.peek, true);
        if (mood === 'sit' && (month === 11 || month < 2) && now - threw > 6 * 60e3 && Math.random() < .2) return act(VISIT.snowball, true);
        if (mood === 'sit' && !festive && month > 2 && month < 10 && !isNight() && now - flew > 10 * 60e3 && Math.random() < .3) return act(VISIT.butterfly);
      }
      if (Math.random() < .45) blink();
      const list = { ...ACTS[mood], ...(festive && mood === 'sit' ? FEAST : {}) };
      delete list.hello; // only for the mouse
      did = festive && fresh && mood === 'sit' ? 'snow' : any(Object.keys(list), did);
      if (mood === 'sit') fresh = false;
      act(list[did]);
    }, (4000 + Math.random() * 6000) * rest());
  }

  const yawn = async (wait) => { go({ oh: 1, lid: .35, sq: .07, la: -12, lb: 12 }); await wait(900); go({ oh: 0, lid: 0, sq: -.04 }); await wait(350); go({ lid: .6 }); await wait(400); };
  const getUp = async (wait) => { mood = 'sit'; pose({ oh: .4 }); kick({ y: 120, la: -200, lb: 200 }); await wait(420); go({ oh: 0 }); blink(); await wait(260); go({ ex: -2.4 }); await wait(280); go({ ex: 2.4 }); await wait(300); go({ ex: 0 }); };
  let after = 0;
  function change(next) {
    clearTimeout(after);
    if (held || flying) { after = setTimeout(change, 500, next); return; } // a song or tiredness waits until he is home
    const from = mood;
    since = Date.now();
    if (next === from) return;
    if (still.matches || !root?.isConnected || ducked) { mood = next; if (!ducked && root?.isConnected) settle(); return; }
    act(async (wait) => {
      if (from === 'sleep') await getUp(wait);
      if (TOOL[from]) { go({ [TOOL[from]]: 0, ax: 19, ay: 46, bx: 53, by: 46, ex: 0, ey: 1.5, fish: 0, cast: 0, sip: 0, warm: 0, joy: 0, page: 0 }); await wait(300); }
      if (from === 'sleep') go({ night: 0 });
      mood = next;
      if (next === 'sleep') { await yawn(wait); if (isNight()) { go({ lid: 1, ey: -2, ax: 24, ay: 26, bx: 50, by: 26 }); await wait(250); go({ night: 1 }); await wait(420); } pose(); return wait(700); }
      if (next === 'music') { go({ ey: -2, la: -20, lb: 20 }); await wait(260); }
      else if (TOOL[next]) { if (next === 'fish') aim(); const side = next === 'fish' ? -way : 1; go({ rot: 5 * side, ex: 2.3 * side, ey: 1.8 }); await wait(330); } // he takes it from beside him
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
    if (held) { held = null; root.classList.remove('held'); }
    flying = below = false;
    if (still.matches) return settle();
    go({ px: spot() });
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
  // Taken by the mouse he hangs from it one to one, and lets himself fall where it lets go. Where he sits is kept as a share of the field, for windows of any width.
  const room = () => Math.max(0, root.offsetWidth - 150), spot = () => {
    if (place === null || place < 0) return 0;
    const px = 20 - place / 100 * room(), name = root.parentNode?.querySelector('h1');
    if (!name) return px;
    // Not in front of the name of Velm: he sits down beside it, on the nearer side.
    const all = document.createRange();
    all.selectNodeContents(name);
    const { left, right } = all.getBoundingClientRect(), zero = root.getBoundingClientRect().right - 100, near = [left - 38 - zero, right + 38 - zero].filter((v) => v <= 20 && v >= 20 - room());
    return zero + px < left - 38 || zero + px > right + 38 || !near.length ? px : near.sort((a, b) => Math.abs(a - px) - Math.abs(b - px))[0];
  };
  // How far he can go in his page: px to the left and to the right, y up and down.
  const space = () => {
    const page = (root.closest('.pane') || document.body).getBoundingClientRect(), r = root.getBoundingClientRect(), middle = r.right - 100;
    return { left: page.left + 32 - middle, right: page.right - 32 - middle, top: (r.bottom - page.top) / 1.5 - 46, bottom: 4 - (page.bottom - r.bottom) / 1.5 };
  };
  function grab(event) {
    if (event.button || ducked || covered) return;
    held = { x: event.clientX, y: event.clientY, px: P.px.x, h: P.y.x, at: event.timeStamp, was: event.clientX, speed: 0, on: false, side: 0, turned: 0, shakes: 0, up: 0, wasY: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (Math.abs(P.y.x) > 12 && !still.matches) lift(); // caught in the air he stops at once
  }
  function lift() {
    held.on = playing = swift = true;
    flying = false;
    scene++;
    clearTimeout(timer);
    drive = null;
    hush();
    if (mood === 'sleep') mood = 'sit';
    root.classList.add('held');
    go({ ...HOME, y: P.y.x, phones: POSE[mood].phones || 0, oh: .7, ax: 14, ay: 36, bx: 58, by: 36 });
    set({ y: P.y.x, px: P.px.x });
  }
  function drag(event) {
    if (!held) return;
    const dx = event.clientX - held.x, dy = held.y - event.clientY;
    if (!held.on) {
      if (Math.hypot(dx, dy) < 5) return;
      lift();
    }
    const ms = Math.max(1, event.timeStamp - held.at);
    held.speed += ((event.clientX - held.was) / ms - held.speed) * Math.min(1, ms / 60);
    held.up += ((held.wasY - event.clientY) / ms - held.up) * Math.min(1, ms / 60);
    held.at = event.timeStamp;
    held.was = event.clientX;
    held.wasY = event.clientY;
    // Swung to and fro quickly, he gets dizzy.
    const side = Math.abs(held.speed) > .35 ? Math.sign(held.speed) : 0;
    if (side && side !== held.side) { held.shakes = event.timeStamp - held.turned < 420 ? held.shakes + 1 : 1; held.side = side; held.turned = event.timeStamp; if (held.shakes > 5) held.dizzy = true; }
    // He goes anywhere in his page, but not out of it.
    const { left, right, top, bottom } = space(), y = Math.max(bottom, Math.min(top, held.h + dy / 1.5));
    below = y < 0;
    set({ px: Math.max(left, Math.min(right, held.px + dx)), y });
    const lean = still.matches ? 0 : cap(held.speed * 16, 24);
    go({ rot: lean, la: -14 - lean, lb: 14 - lean });
    clearTimeout(back);
    back = setTimeout(() => { if (held?.on) { held.speed = held.up = 0; go({ rot: 0, la: -14, lb: 14 }); } }, 90);
  }
  const keep = () => {
    place = Math.round(Math.max(0, Math.min(100, (20 - P.px.x) / (room() || 1) * 100)));
    window.velm.send('set', { key: 'petAt', value: place });
  };
  function letGo(event) {
    const it = held;
    held = null;
    if (!it?.on) return;
    clearTimeout(back);
    root.classList.remove('held');
    dropped = Date.now();
    keep();
    if (still.matches) { set({ px: spot() }); return settle(); }
    const after = async (wait) => { if (it.dizzy) return VISIT.dizzy(wait); go({ joy: 1 }); await wait(800); pose(); await wait(300); };
    if (event.timeStamp - it.at > 45) it.speed = it.up = 0; // he was held still before that
    const fast = Math.hypot(it.speed, it.up);
    if (fast > .7) {
      const most = Math.min(1, 2 / fast);
      return act(async (wait) => {
        const vx = await VISIT.fly(wait, it.speed * most * 1000, it.up * most * 1000 / 1.5);
        keep(); // he comes down where he flew to
        await (P.y.x > 24 ? VISIT.float(wait, vx) : P.y.x < 0 ? VISIT.climb(wait) : go({ px: spot(), y: 0, rot: 0, la: 0, lb: 0, oh: 0 }));
        await wait(300); if (!arrived()) await after(wait);
      }, true, true);
    }
    if (P.y.x > 24) return act(async (wait) => { await VISIT.float(wait); await wait(260); if (!arrived()) await after(wait); }, true, true);
    if (P.y.x < -8) return act(async (wait) => { await VISIT.climb(wait); await wait(260); if (!arrived()) await after(wait); }, true, true);
    P.px.v = it.speed * 500;
    act(async (wait) => { go({ px: spot(), y: 0, rot: 0, oh: 0, la: 0, lb: 0, ax: 17, ay: 42, bx: 55, by: 42 }); await wait(190); kick({ sq: -2.4, la: -140, lb: 140 }); await wait(420); if (it.dizzy) return VISIT.dizzy(wait); blink(); await wait(250); pose(); await wait(300); }, true, true);
  }
  let pats = 0, patted = 0, strokes = 0, stroked = 0, back = 0;
  function pat() {
    if (ducked || still.matches || Date.now() - dropped < 300) return;
    if (mood === 'sleep') return change('sit');
    if (flying) return; // on his way nothing but the way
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
    if (ducked || held || flying || mood === 'sleep' || still.matches) return;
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
    if (held || flying) return;
    if (!root?.isConnected || ducked || covered || mood === 'sleep' || still.matches) return rested && later();
    const r = root.getBoundingClientRect(), x = event.clientX - (r.right - 100 + P.px.x), y = event.clientY - (r.bottom - 20), far = Math.hypot(x, y) || 1;
    if (far > (mood === 'sit' || mood === 'music' ? 420 : 150)) return;
    const k = Math.min(1, far / 60);
    go({ ex: x / far * k * 2.6, ey: y / far * k * 2 });
    if (mood === 'sit' && !playing) {
      // With empty paws he turns to the mouse as a whole, and greets it when it comes close: once in a while, not every time.
      if (far < 95 && Date.now() - greeted > 4 * 60e3 && window.parent.document.hasFocus()) { greeted = Date.now(); clearTimeout(back); return act(ACTS.sit.hello); }
      if (!weak) go({ rot: x / far * k * 6, la: x / far * k * 9, lb: x / far * k * 9 });
    }
    clearTimeout(back);
    back = setTimeout(() => { if (!ducked && mood !== 'sleep') go({ ex: stand().ex || 0, ey: POSE[mood].ey || 0, ...(mood === 'sit' && !playing ? { rot: 0, la: 0, lb: 0 } : {}) }); }, 1400);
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

  // What he wears is chosen in the settings. A new thing jumps onto him.
  function putOn(next) {
    if (next === wear) return;
    const first = !wear;
    wear = root.dataset.wear = next;
    if (first || still.matches) return set({ wear: 1 });
    set({ wear: 0 }); go({ wear: 1 }); kick({ y: 95 });
  }
  addEventListener('resize', () => { if (root?.isConnected && !held) set({ px: spot() }); });

  function make() {
    root = document.getElementById('t-pet').content.firstElementChild.cloneNode(true);
    for (const el of root.querySelectorAll('[data-p]')) parts[el.dataset.p] = { el };
    bits = root.querySelector('.pet-bits');
    for (const who of root.querySelectorAll('.pet-who')) { who.addEventListener('click', pat); who.addEventListener('mousemove', stroke); who.addEventListener('pointerdown', grab); who.addEventListener('pointermove', drag); who.addEventListener('pointerup', letGo); who.addEventListener('pointercancel', letGo); }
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
    if (beside !== glance) { glance = beside; if (!still.matches && mood !== 'sleep') go({ ex: beside ? (state.panes.indexOf(state.active) > state.panes.indexOf(id) ? 2.7 : -2.7) : stand().ex || 0, ey: beside ? .6 : POSE[mood].ey || 0 }); }
    covered = !!state.popup && !asking;
    if (secret !== state.private) { secret = state.private; wake(); }
    if (root.nextElementSibling !== field) field.before(root);
    dress();
    awaitYear();
    putOn(state.petWear);
    if (!held && place !== state.petAt) { const from = place; place = state.petAt; if (from === null) set({ px: spot() }); else if (from !== place) go({ px: spot() }); }
    const came = caught >= 0 && state.downloads.done > caught;
    caught = state.downloads.done;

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
    if (!asking) late = false;
    if (asking && !ducked && away()) late = true;
    else if (ducked !== asking) {
      ducked = asking;
      moved = Date.now();
      if (asking) hide(); else rise(!!state.tabs.find((t) => t.id === state.active)?.loading);
    } else if (came && seen() && !late && !held && Math.abs(P.y.x) < 1 && mood !== 'sleep') act(VISIT.file, true);
    else if (shut && !covered) later();
  }

  window.VelmPet = { tell, color, shadeOf, get mood() { return mood; }, get ducked() { return ducked; }, get busy() { return !!frame; }, change, dress, get festive() { return festive; }, act: (name) => act(ACTS[mood][name] || FEAST[name] || VISIT[name]), enter, at: (name) => P[name].x, get tone() { return look; }, set clock(hours) { clock = hours; }, set date(day) { date = day; clearTimeout(bell); bell = 0; awaitYear(); } };
})();
