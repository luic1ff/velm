/* This Source Code Form is subject to the terms of the Mozilla Public
License, v. 2.0. If a copy of the MPL was not distributed with this
file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// One script, four parts: the window itself, the overlay with popups, and for "Without panels" the island and the window buttons.
const part = ['overlay', 'island', 'corner', 'side'].find((p) => location.hash === '#' + p) || 'main';
document.body.append(document.getElementById('t-' + part).content.cloneNode(true));
document.body.classList.add('part-' + part);

const $ = (selector, root = document) => root.querySelector(selector);
const send = window.velm.send;
const { grow, squeeze, move, spring, enable, still } = window.VelmMotion;

// Lists: what stays slides to its new place. As in motion.js of the first version, but from where a thing is seen, also in the middle of the last movement:
// from its place in the list the tabs jumped when several were closed one after another.
const slid = (el) => { const [x, y = '0'] = el.sliding?.playState === 'running' ? getComputedStyle(el).translate.split(' ') : ['0']; return [parseFloat(x) || 0, parseFloat(y) || 0]; };
const places = (list) => new Map([...list].map((el) => { const [x, y] = slid(el), at = [el.offsetLeft, el.offsetTop]; return [el, [at[0] + x, at[1] + y, ...at]]; }));
function shift(before, list) {
  if (still.matches || !before.size) return;
  for (const el of list) {
    const old = before.get(el);
    if (!old) { move(el, [{ opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1 }], { duration: 420, easing: spring() }); continue; }
    if (old[2] === el.offsetLeft && old[3] === el.offsetTop) continue; // its place is the same: it goes on as it was
    const x = old[0] - el.offsetLeft, y = old[1] - el.offsetTop;
    el.sliding?.cancel();
    if (x || y) el.sliding = move(el, [{ translate: x + 'px ' + y + 'px' }, { translate: '0px 0px' }], { duration: 420, easing: spring() });
  }
}
const burst = (el, at) => { el.sliding?.cancel(); window.VelmMotion.burst(el, at); };

// The highlight is a drop on a spring, and the longer its way, the farther it swings past its item. At the first and the last item the edge of the list cut it off.
// Here the edge is a wall: the drop comes up against it, is pressed a little and springs back. On the way it stretches backwards, like a tail.
let swing;
// A push which fades on the same spring: what was still moving when a new goal came keeps its speed.
const kick = (ms) => { const t = ms / 460, u = Math.max(0, (t - 0.6) / 0.4); return (1 - u * u * (3 - 2 * u)) * Math.exp(-4.965 * t) * Math.sin(6.283 * t) / 6.283 * 460; };
function flow(box, target) {
  const run = box.drop?.run, late = run ? (performance.now() - run.at) / 460 * (run.path.length - 1) : -1, step = Math.floor(late);
  const speed = run && step >= 0 && step < run.path.length - 1 ? [0, 1].map((n) => Math.max(-2.5, Math.min(2.5, (run.path[step + 1][n] - run.path[step][n]) * (run.path.length - 1) / 460))) : [0, 0]; // px in a millisecond
  const was = box.drop?.at, before = was && getComputedStyle(box.drop).scale.split(' ').map(Number);
  window.VelmMotion.flow(box, target);
  const { drop } = box, to = drop.at;
  if (!was || !to || to === was || still.matches) return;
  const old = drop.getAnimations().find((a) => a.effect.getKeyframes()[0].translate); if (!old) return;
  const start = old.effect.getKeyframes()[0], [x, y = 0] = start.translate.split(' ').map(parseFloat);
  const flat = Math.abs(to.x - was.x) > Math.abs(to.y - was.y), way = flat ? to.x - x : to.y - y, far = Math.abs(way), size = flat ? to.w : to.h;
  if (far < 1) return;
  swing ||= spring().match(/[\d.]+/g).map(Number);
  // Upright lists are already scrolled to the item, those that lie are still on their way: for them the end is where the items end.
  const room = Math.max(0, (flat ? (way > 0 ? box.scrollWidth - to.x - to.w : to.x) : way > 0 ? box.scrollTop + box.clientHeight - to.y - to.h : to.y - box.scrollTop) - 2);
  const pull = Math.min(0.22, Math.hypot(to.x - was.x, to.y - was.y) / 500) + 0.04, last = swing.length - 1, path = [], shape = [], seen = [];
  const least = flat ? Math.min(x, 0) : Math.min(y, box.scrollTop), most = flat ? Math.max(x, box.scrollWidth - to.w) : Math.max(y, box.scrollTop + box.clientHeight - to.h);
  const [sx, sy = sx] = before[0] ? before : [1, 1], ease = (k) => k * k * (3 - 2 * k);
  swing.forEach((v, i) => {
    const ms = i / last * 460, u = ms / 170, push = kick(ms), over = (v - 1) * far + speed[flat ? 0 : 1] * push * Math.sign(way), at = way > 0 ? Math.min(over, room) : -Math.min(over, room);
    const along_ = Math.max(least, Math.min(most, (flat ? to.x : to.y) + at)), across = flat ? y + (to.y - y) * v + speed[1] * push : x + (to.x - x) * v + speed[0] * push;
    const long = u < 1 ? ease(u) : u < 2 ? ease(2 - u) : 0, press = Math.min(Math.max(0, over - room) * 0.6 / size, 0.2), stay = Math.max(0, 1 - ms / 120);
    const along = 1 + pull * (flat ? 0.5 : 1) * long - press, thick = 1 - pull * 0.5 * long + press * 0.15;
    seen.push(flat ? [along_, across] : [across, along_]);
    path.push({ translate: seen[i][0] + 'px ' + seen[i][1] + 'px' });
    shape.push({ scale: flat ? along + (sx - 1) * stay + ' ' + (thick + (sy - 1) * stay) : thick + (sx - 1) * stay + ' ' + (along + (sy - 1) * stay) });
  });
  drop.getAnimations().forEach((a) => a.cancel());
  drop.style.transformOrigin = flat ? (way > 0 ? '100% 50%' : '0 50%') : way > 0 ? '50% 100%' : '50% 0';
  drop.run = { at: performance.now(), path: seen };
  move(drop, path, { duration: 460 }); // where it is and its shape only: these two the video card moves itself
  move(drop, shape, { duration: 460 });
  if (parseFloat(start.width) !== to.w || parseFloat(start.height) !== to.h) move(drop, [{ width: start.width, height: start.height }, { width: to.w + 'px', height: to.h + 'px' }], { duration: 460, easing: spring() });
}
const settling = () => getComputedStyle(document.documentElement).getPropertyValue('--settle').trim() || 'ease-out';
const { say } = window.VelmLang;
let state = null;
// Markup of our own only: a privileged page strips what innerHTML gets.
const html = (el, text) => el.replaceChildren(...new DOMParser().parseFromString(text, 'text/html').body.childNodes);

// Texts of the page itself: kept in Russian next to their places, shown in the current language.
function textsOf(root) {
  const found = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) { const text = n.data.trim(); if (window.VelmLang.words.has(text)) found.push(() => { n.data = say(text); }); }
    else for (const name of ['title', 'aria-label', 'placeholder']) { const text = n.getAttribute(name); if (window.VelmLang.words.has(text)) found.push(() => n.setAttribute(name, say(text))); }
  }
  return found;
}
const localized = (root) => { textsOf(root).forEach((show) => show()); return root; };
const fixed = textsOf(document.body);
document.documentElement.classList.add('in-' + part);
// The words under the cursor are shown by velm.js (sign). With "title" left in place the engine puts a second sign of its own beside them.
const takeTips = (root) => { for (const el of root.querySelectorAll('[title]')) takeTip(el); };
function takeTip(el) { if (el.hasAttribute('title')) { el.dataset.tip = el.title; el.removeAttribute('title'); } }
takeTips(document);
new MutationObserver((list) => list.forEach((m) => { if (m.type === 'attributes') takeTip(m.target); else m.addedNodes.forEach((n) => { if (n.nodeType === Node.ELEMENT_NODE) { takeTip(n); takeTips(n); } }); })).observe(document.body, { subtree: true, childList: true, attributeFilter: ['title'] });

document.addEventListener('pointerover', (event) => { if (event.target.closest('.mic')) send('voiceSoon'); });
document.addEventListener('click', (event) => {
  const hour = event.target.closest('[data-hour]');
  if (hour) send('set', { key: hour.dataset.hour, value: (state[hour.dataset.hour] + Number(hour.dataset.by) + 24) % 24 });
  const button = event.target.closest('[data-cmd]');
  if (button) send(button.dataset.cmd, button.dataset.value);
  const option = event.target.closest('[data-set]');
  if (option) send('set', { key: option.dataset.set, value: option.dataset.value ?? option.getAttribute('aria-checked') !== 'true' });
});

// The right button on a part of the window opens its own settings.
document.addEventListener('contextmenu', (event) => {
  if (event.defaultPrevented || event.target.closest('input, textarea, .tab, .group, .card')) return;
  const chapter = event.target.closest('.island, .quick') ? 'isle' : event.target.closest('aside, .tabs-top') ? 'tabs' : event.target.closest('.pane.start') ? 'home' : '';
  if (!chapter) return;
  event.preventDefault();
  send('popup', 'library:settings/' + chapter);
});

window.velm.on('state', (next) => {
  // A card on its way out keeps what was on it: emptied at once, it lost its height in one frame.
  if ($('.guard')?.classList.contains('leaving')) next.site ||= state.site;
  if ($('.translate')?.classList.contains('leaving')) next.phrase ||= state.phrase;
  state = next;
  enable(state.motion);
  document.body.classList.toggle('passing', state.passing || state.popup === 'welcome'); // the greeting stands alone, the start page comes out of the blur after it
  if (window.VelmLang.use(state.lang)) {
    document.documentElement.lang = state.lang;
    fixed.forEach((show) => show());
  }
  document.body.classList.remove('layout-side', 'layout-top', 'layout-none');
  document.body.classList.add('layout-' + state.layout);
  const { isle: at } = state;
  for (const [name, on] of [['isle-up', at.up], ['isle-left', at.x < 0], ['isle-right', at.x > 0], ['isle-lift', at.lift > 0]]) document.body.classList.toggle(name, state.layout === 'none' && on);
  if (part === 'overlay') document.body.style.setProperty('--lift', at.lift + 'px');
  document.body.classList.toggle('private', state.private);
  document.body.classList.toggle('renew', state.update?.state === 'ready');
  for (const group of ['google', 'ai', 'voice']) document.body.classList.toggle('no-' + group, !state[group]);
  document.body.classList.toggle('no-apps', !state.google && !state.ai && !state.ownApps);
  const current = state.tabs.find((t) => t.id === state.active);
  document.body.classList.toggle('mark-dots', state.mark === 'dots');
  tint(current && colorOf(current));
  if (part === 'overlay') drawOverlay(current);
  else if (part === 'island') drawIsland(current);
  else if (part === 'corner') {
    $('.max-icon').setAttribute('href', state.maximized ? '#unmax' : '#max');
    document.body.classList.toggle('out', !state.corner);
  }
  else if (part === 'main') drawChrome(current); // the layer beside the strip has only its card
});

const nameOf = (t) => t.title || t.host || say('Новая вкладка');

// Back is always there. Forward comes out beside it only when there is somewhere to go.
function drawWays() {
  $('[data-cmd=back]').disabled = !state.canBack;
  const on = $('[data-cmd=forward]');
  on.disabled = !state.canForward;
  on.classList.toggle('none', !state.canForward);
}

// Reload, and while the page is loading, stop.
function drawReload(current) {
  const el = $('#reload'), going = !!current?.loading;
  el.disabled = !current?.url;
  el.classList.toggle('going', going);
  el.dataset.cmd = going ? 'stop' : 'reload';
  icon(el, going ? 'x' : 'reload-sign', going ? say('Остановить загрузку') : say('Обновить страницу (Ctrl + R)'));
}

// A shortcut as it is kept ("Ctrl+Shift+KeyS") in the words on the keys.
const SIGNS = { Backquote: '`', Minus: '−', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Insert: 'Ins', Pause: 'Pause', ScrollLock: 'ScrLk', Space: 'Пробел' };
const keysOf = (chord) => chord.split('+').map((k) => SIGNS[k] || k.replace(/^(Key|Digit)/, ''));

// The usual keys in the words under the cursor give way to one's own (asked by velm.js when the words are shown).
window.velmTip = (text) => text.replace(/\(([^()]+)\)$/, (all, name) => {
  const words = (chord) => keysOf(chord).map((k) => say(k)).join(' + '), id = Object.keys(state?.usual || {}).find((k) => words(state.usual[k]) === name);
  return id ? '(' + words(state.keys[id]) + ')' : all;
});

// Buttons of one's own choice under the tabs.
const QUICK = {
  bookmarks: ['ribbon', 'Закладки', 'popup', 'library:bookmarks'], history: ['clock', 'История', 'popup', 'library:history'], downloads: ['down', 'Загрузки', 'popup', 'library:downloads'], settings: ['gear', 'Настройки', 'popup', 'library:settings'], equal: ['waves', 'Эквалайзер', 'popup', 'equal'],
  private: ['veil', 'Приватное окно', 'private'], extensions: ['puzzle', 'Расширения', 'extensions'], reopen: ['bring', 'Вернуть закрытую вкладку', 'reopen'], dark: ['moon', 'Затемнять сайты', 'dark']
};
function quickButton(name) {
  const [sign, text] = QUICK[name], el = document.createElement('button');
  el.className = 'ic';
  el.dataset.quick = name;
  html(el, '<svg><use href="#' + sign + '"/></svg><i></i>');
  label(el, say(text));
  return el;
}
// The button shows that the sound is being changed.
const lightEqual = (box) => $('[data-quick=equal]', box)?.classList.toggle('lit', state.equal.some(Boolean));
function drawQuick() {
  const key = state.quick.join() + state.lang;
  for (const box of document.querySelectorAll('.quick')) {
    if (box.key === key) { lightEqual(box); continue; }
    const was = box.key && box.classList.contains('quick-isle') ? box.offsetWidth : null;
    box.key = key;
    box.replaceChildren(...state.quick.map((name) => {
      const el = quickButton(name), [, , cmd, value] = QUICK[name];
      el.dataset.cmd = cmd;
      if (value) el.dataset.value = value;
      return el;
    }));
    lightEqual(box);
    // In the island a button makes room for itself: the drop grows or shrinks around it.
    if (was !== null && was !== box.offsetWidth) move(box, [{ width: was + 'px' }, { width: box.offsetWidth + 'px' }], { duration: 420, easing: spring() });
  }
}
function drawPicks() {
  const box = $('.picks');
  if (box.key !== state.lang) {
    box.key = state.lang;
    box.replaceChildren(...Object.keys(QUICK).map((name) => {
      const el = quickButton(name);
      el.setAttribute('role', 'switch');
      el.onclick = () => send('quick', name);
      return el;
    }));
  }
  for (const el of box.children) el.setAttribute('aria-checked', String(state.quick.includes(el.dataset.quick)));
}

function drawLoads() {
  const { progress } = state.downloads, button = $('.loads'), own = state.layout !== 'none' && state.quick.includes('downloads') && !document.body.classList.contains('crowd'), shown = state.downloads.shown && !own; // one button for them is enough
  document.querySelectorAll('.quick [data-quick=downloads]').forEach((el) => {
    el.classList.toggle('going', progress !== null);
    el.style.setProperty('--done', Math.round((progress || 0) * 100) + '%');
  });
  if (!button) return;
  if (shown && button.hidden) {
    button.hidden = false;
    move($('svg', button), [{ translate: '0 -22px', scale: '.7 1.3', opacity: 0 }, { translate: '0 0', scale: '1 1', opacity: 1 }], { duration: 560, easing: spring() });
  }
  button.hidden = !shown;
  button.classList.toggle('going', progress !== null);
  button.style.setProperty('--done', Math.round((progress || 0) * 100) + '%');
}

// ---- island

let islandKey = null, islandHost = null, settle = null;

// One star for the page, wherever the address stands: in its field, in the chosen tab at the top, in the island.
// It jumps when it is given and sinks when it is taken; another page with a star of its own only shows it.
function drawStar(current) {
  const none = !current?.url || !!current.error || state.private, turned = state.starred !== document.body.classList.contains('starred') && drawStar.url === current?.url;
  for (const star of document.querySelectorAll('.url .mark,.tabs-top .tab.on .mark,.island .mark')) {
    star.hidden = none;
    label(star, state.starred ? say('Убрать из закладок') : say('Добавить в закладки'));
    if (turned) move($('svg', star), state.starred ? [{ scale: .7, rotate: '-24deg' }, { scale: 1, rotate: '0deg' }] : [{ scale: .8, rotate: '.03deg' }, { scale: 1, rotate: '.03deg' }], { duration: state.starred ? 560 : 360, easing: spring() });
  }
  drawStar.url = current?.url;
  document.body.classList.toggle('starred', state.starred);
}

// A new number comes from above when there is one more and from below when there is one less.
function drawCount() {
  const el = $('#count'), was = Number(el.textContent), now = Math.min(99, state.tabs.length);
  if (was === now) return;
  el.textContent = now;
  el.classList.toggle('two', now > 9);
  if (was && !still.matches && !state.compact) el.animate([{ opacity: 0, transform: `translateY(${now > was ? -6 : 6}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1)' });
}

function drawIsland(current) {
  const island = $('.island'), isle = $('.isle'), host = current?.host || say('Поиск или адрес');
  document.body.classList.toggle('open-lock', state.trust === 'open');
  $('#address span').textContent = host;
  $('.dot').style.setProperty('--dot', (current && colorOf(current)) || '#5b7a86');
  $('.dot').hidden = !current?.url;
  drawWays();
  drawReload(current);
  drawStar(current);
  $('.quick-isle').hidden = state.tight;
  drawQuick();
  drawCount();
  if (island.classList.contains('compact') !== state.compact) {
    // The buttons come out of the name one after another, and go back into it the same way.
    const all = [...island.querySelectorAll('.ic, .address')].filter((b) => !b.matches('.none') && !b.closest('[hidden]')), mid = all.findIndex((b) => b.matches('.address')), far = Math.max(mid, all.length - 1 - mid);
    all.forEach((b, i) => { const n = Math.abs(i - mid); if (n) b.style.setProperty('--late', Math.round(state.compact ? (far - n) * Math.min(14, 84 / far) : (n - 1) * Math.min(24, 144 / far)) + 'ms'); });
    island.classList.toggle('compact', state.compact);
    squeeze(island, state.compact ? 0.96 : 1.05, state.compact ? 1.08 : 0.9);
  }
  island.classList.toggle('loading', !!current?.loading);
  isle.classList.add('small'); // each drop grows under the cursor by itself, not together with the island
  drawFind();
  drawLive();
  const id = state.active + host;
  if (islandHost && islandHost !== id && !still.matches) {
    $('#address').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' });
  }
  islandHost = id;
  if (islandKey === state.islandKey) return;
  islandKey = state.islandKey;
  follow(900);
  fit(820); // after the springs have settled
}

// Tells the size, so that the view does not take clicks meant for the page.
function fit(after, room = 0) {
  clearTimeout(settle);
  // A drop made small by scrolling grows to its full height under the cursor: without room above, its top is cut off.
  settle = setTimeout(() => send('island', { key: islandKey, width: $('.isle').offsetWidth + room, height: Math.max(room ? 46 : 28, $('.isle').offsetHeight) }), after);
}

// The bodies of the drops are drawn under them and follow while anything moves: one shape for all, its shadow under it.
// (A blur filter would do the running together by itself, but its first frame stops everything for half a second.)
const BREAKS = 9; // px between two drops when the neck tears

const capsule = ({ x, y, width: w, height: h }) => { const r = Math.min(w, h) / 2; return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`; };

function neck(a, b) {
  const ra = a.height / 2, rb = b.height / 2, r = Math.min(ra, rb), gap = b.x - a.x - a.width;
  if (gap >= BREAKS || gap <= -r) return '';
  const far = (gap + r) / (BREAKS + r), turn = (75 - 45 * far) * Math.PI / 180, thick = 0.95 * r * (1 - far) ** 0.55;
  const ax = a.x + a.width - ra + ra * Math.cos(turn), bx = b.x + rb - rb * Math.cos(turn), y = a.y + ra;
  const ha = ra * Math.sin(turn), hb = rb * Math.sin(turn), mid = (ax + bx) / 2, bend = 2 * thick - (ha + hb) / 2;
  return `M${ax} ${y - ha}Q${mid} ${y - bend} ${bx} ${y - hb}V${y + hb}Q${mid} ${y + bend} ${ax} ${y + ha}Z`;
}

let following = 0, followUntil = 0;
function follow(ms = 750) {
  followUntil = Math.max(followUntil, performance.now() + ms);
  following ||= requestAnimationFrame(bodies);
}
function bodies(now) {
  const shapes = [...$('.isle').children].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0).sort((a, b) => a.x - b.x);
  const fluid = $('.fluid'), look = shapes.map(capsule).join('') + shapes.slice(1).map((b, i) => neck(shapes[i], b)).join('');
  if (fluid.look !== look) {
    fluid.look = look;
    fluid.querySelectorAll('path').forEach((path) => path.setAttribute('d', look));
  }
  following = now < followUntil ? requestAnimationFrame(bodies) : 0;
}

// Words get narrower and wider smoothly. (The engine cannot animate a width which depends on the text by itself.)
function stretch(change) {
  // The space around a word moves together with its width: measured while it was still on its way, the drop jumped by 19 px at the end.
  const size = (el) => { const s = getComputedStyle(el); return { width: s.width, paddingLeft: s.paddingLeft, paddingRight: s.paddingRight }; };
  const words = [...document.querySelectorAll('.drip .text')], was = words.map(size);
  words.forEach((el) => el.stretching?.cancel());
  change();
  words.forEach((el, i) => {
    const now = size(el);
    if (was[i].width !== now.width) el.stretching = move(el, [was[i], now], { duration: 420, easing: getComputedStyle(document.documentElement).getPropertyValue('--settle') });
  });
}

let rising = null;
function rise() {
  rising?.cancel();
  rising = move($('.island'), [{ opacity: 0, translate: state?.isle.up ? '0 -24px' : '0 24px', scale: '.8 .7' }, { opacity: 1, translate: '0 0', scale: '1 1' }], { duration: 460, easing: spring() });
  follow(900);
}

// Where it is seen this moment, also in the middle of coming or going.
const seenNow = (el) => { const s = getComputedStyle(el); return { translate: s.translate === 'none' ? '0 0' : s.translate, scale: s.scale === 'none' ? '1 1' : s.scale }; };
// Leaves downwards: a small breath up first, like a drop which lets go. Until it is down it can be called back (lift).
function sink(el, frames, after) {
  const away = () => { after(); if ([...$('.isle').children].every((x) => x.hidden || x.sinking)) send('sunk'); };
  if (still.matches) { away(); return follow(100); }
  const end = { duration: 420, easing: 'linear', fill: 'forwards' };
  const body = move(el, frames || [
    { ...seenNow(el), easing: 'cubic-bezier(.3,0,.4,1)' }, { offset: 0.28, translate: state.isle.up ? '0 5px' : '0 -5px', scale: '1.03 .96', easing: 'cubic-bezier(.5,0,.8,.45)' }, { translate: state.isle.up ? '0 -78px' : '0 78px', scale: '.72 .92' }], end);
  const all = [body, ...[...el.children].map((c) => move(c, { opacity: 0 }, { duration: frames ? 130 : 330, easing: 'ease-in', fill: 'forwards' }))];
  el.inert = true;
  el.sinking = all;
  body.onfinish = () => { el.sinking = null; el.inert = false; away(); all.forEach((a) => a.cancel()); follow(200); };
  follow(800);
}
function lift(el) {
  const all = el.sinking;
  if (!all) return false;
  el.sinking = null;
  el.inert = false;
  // From where it is seen to its place. Played backwards, it would come to where its leaving began, and that may have been half way.
  const { width, marginLeft } = getComputedStyle(el), from = { ...seenNow(el), width, marginLeft }, kids = [...el.children].map((c) => [c, getComputedStyle(c).opacity]);
  all[0].onfinish = null;
  all.forEach((a) => a.cancel());
  el.style.width = '';
  move(el, [from, { translate: '0 0', scale: '1 1', width: el.offsetWidth + 'px', marginLeft: '0px' }], { duration: 420, easing: settling() });
  kids.forEach(([c, o]) => move(c, [{ opacity: o }, { opacity: getComputedStyle(c).opacity }], { duration: 200, easing: 'ease-out' }));
  follow(900);
  return true;
}

let found = 0;
function drawFind() {
  const box = $('.find'), field = $('#seek'), island = $('.island'), { finding } = state;
  const wide = island.hidden ? 0 : island.offsetWidth, was = box.hidden || box.sinking ? 0 : box.offsetWidth, none = state.layout === 'none';
  // The island and the field are one drop: one turns into the other in its place.
  if (none && !finding) {
    if (!lift(island) && island.hidden) {
      island.hidden = false;
      if (was) { box.hidden = true; move(island, [{ width: was + 'px' }, { width: island.offsetWidth + 'px' }], { duration: 460, easing: settling() }); follow(900); } else rise();
    }
  } else if (!island.hidden && !island.sinking) { if (finding) island.hidden = true; else sink(island, null, () => { island.hidden = true; }); }
  if (finding) { if (!lift(box)) box.hidden = false; } else if (!box.hidden && !box.sinking) sink(box, null, () => { box.hidden = true; });
  if (!finding) { found = 0; return; }
  const total = finding.total;
  $('#hits').textContent = !finding.text ? '' : total ? say('{got} из {total}', { got: finding.at, total }) : '0';
  document.querySelectorAll('[data-by]').forEach((b) => { b.disabled = !total; });
  $('.find .exact').setAttribute('aria-pressed', String(!!finding.exact));
  if (found === finding.n) return;
  const first = !found;
  found = finding.n;
  field.value = finding.text;
  field.focus();
  field.select();
  if (first && wide) move(box, [{ width: wide + 'px' }, { width: box.offsetWidth + 'px' }], { duration: 520, easing: spring() });
  else if (first) bud(box);
}

// ---- drops: what goes on besides the page

const button = (act, icon, extra) => `<button class="ic${extra ? ' extra' : ''}" data-act="${act}"><svg><use href="#${icon}"/></svg></button>`;
const DRIPS = {
  update: { html: '<span class="sign"><svg><use/></svg></span><span class="text"></span><button class="go" data-act="install"></button>' + button('hide', 'x'), draw: (el, item) => {
    const ready = item.state === 'ready';
    $('.sign use', el).setAttribute('href', ready ? '#down' : '#done');
    $('.text', el).textContent = say(ready ? 'Новая версия готова: {n}' : 'Velm обновлён: {n}', { n: item.title });
    $('.text', el).hidden = ready && item.brief; // a narrow window has room for the button only
    $('.go', el).dataset.act = ready ? 'install' : 'open';
    $('.go', el).textContent = say(ready ? 'Установить сейчас' : 'Что нового');
    label($('.go', el), say(ready ? 'Обновить и перезапустить' : 'Новое в Velm'));
    label($('[data-act=hide]', el), say('Скрыть'));
  } },
  shot: { html: '<i class="pic"></i><button class="text" data-act="save"></button>' + button('save', 'down') + button('folder', 'folder') + button('hide', 'x', true), draw: (el, item) => {
    const { state: how } = item, words = { busy: 'Снимаю…', done: 'Снимок скопирован', saved: 'Снимок сохранён', failed: 'Не получилось сделать снимок' };
    if (item.pic && el.pic !== item.pic) { el.pic = item.pic; $('.pic', el).style.backgroundImage = 'url(' + item.pic + ')'; }
    $('.pic', el).classList.toggle('wait', how === 'busy');
    $('.text', el).textContent = say(words[how]);
    $('.text', el).dataset.act = how === 'saved' ? 'folder' : 'save';
    label($('.text', el), say(how === 'saved' ? 'Показать в папке' : how === 'done' ? 'Сохранить снимок' : words[how]));
    $('[data-act=save].ic', el).hidden = how !== 'done';
    $('[data-act=folder].ic', el).hidden = how !== 'saved';
    $('[data-act=hide]', el).hidden = how === 'busy';
    label($('[data-act=save].ic', el), say('Сохранить снимок'));
    label($('[data-act=folder].ic', el), say('Показать в папке'));
    label($('[data-act=hide]', el), say('Скрыть'));
  } },
  said: { html: '<span class="sign"><svg><use href="#done"/></svg></span><span class="text"></span>', draw: (el, item) => { $('.text', el).textContent = say(item.title) + (item.more ? ': ' + item.more : ''); } },
  later: { html: '<span class="sign"><svg><use href="#later"/></svg></span><button class="text" data-act="open"></button><button class="go" data-act="back"></button>', draw: (el, item) => {
    const name = item.group ? item.title || say('Группа') : item.title;
    $('.text', el).textContent = item.many ? say('Отложено вкладок: {n}', { n: item.title }) : item.group ? say('Группа на полке') : item.when ? say('Напомню: {when}', { when: item.when }) : say('Отложено на потом');
    label($('.text', el), name);
    $('.go', el).textContent = say(item.group ? 'Открыть' : 'Вернуть');
    label($('.go', el), say('Вернуть') + ': ' + item.title);
  } },
  undo: { html: '<span class="sign"><svg><use href="#done"/></svg></span><span class="text"></span><button class="go" data-act="back"></button>', draw: (el, item) => {
    $('.text', el).textContent = say(item.title, item.more);
    $('.go', el).textContent = say('Вернуть');
    label($('.go', el), say('Вернуть как было'));
  } },
  due: { html: '<span class="sign"><svg><use href="#later"/></svg></span><button class="text" data-act="open"></button><button class="go" data-act="open"></button>' + button('hide', 'x'), draw: (el, item) => {
    const many = item.count > 1;
    $('.text', el).textContent = many ? say('Пора открыть: {n}', { n: item.count }) : say('Пора: {name}', { name: item.title || say('Группа') });
    label($('.text', el), $('.text', el).textContent);
    $('.go', el).textContent = say(many ? 'Показать' : 'Открыть');
    label($('[data-act=hide]', el), say('Скрыть'));
  } },
  tidy: { html: '<span class="sign"><svg><use href="#later"/></svg></span><span class="text"></span><button class="go" data-act="yes"></button>' + button('hide', 'x'), draw: (el, item) => {
    $('.text', el).textContent = say('Две недели не открывали вкладок: {n}', { n: item.title });
    $('.go', el).textContent = say('На полку');
    label($('.go', el), say('Убрать на полку «Потом»'));
    label($('[data-act=hide]', el), say('Скрыть'));
  } },
  float: { html: '<span class="sign"><svg><use href="#pip"/></svg></span><span class="text"></span><button class="go" data-act="yes"></button>' + button('hide', 'x'), draw: (el) => {
    $('.text', el).textContent = say('Видео поверх окон?');
    $('.go', el).textContent = say('Да');
    label($('.go', el), say('Да, на этом сайте всегда'));
    label($('[data-act=hide]', el), say('Нет, больше не спрашивать'));
  } },
  mark: { html: '<span class="sign"><svg><use href="#star"/></svg></span><button class="text" data-act="open"></button><button class="go" data-act="undo"></button>', draw: (el, item) => {
    $('.text', el).textContent = say(item.on ? 'В закладках' : 'Убрано из закладок');
    label($('.text', el), item.title);
    $('.sign', el).classList.toggle('full', item.on);
    $('.go', el).textContent = say(item.on ? 'Убрать' : 'Вернуть');
    label($('.go', el), say(item.on ? 'Убрать' : 'Вернуть') + ': ' + item.title);
  } },
  zoom: { html: button('reduce', 'minus') + '<button class="text" data-act="reset"></button>' + button('enlarge', 'plus'), draw: (el, item) => {
    $('.text', el).textContent = item.percent + '%';
    label($('.text', el), say('Обычный размер') + ' (Ctrl + 0)');
    label($('[data-act=reduce]', el), say('Мельче') + ' (Ctrl + −)');
    label($('[data-act=enlarge]', el), say('Крупнее') + ' (Ctrl + +)');
    $('[data-act=reduce]', el).disabled = item.least;
    $('[data-act=enlarge]', el).disabled = item.most;
  } },
  capture: { html: '<span class="sign"><i class="lamp"></i></span><button class="text" data-act="open"></button>' + button('stop', 'x'), draw: (el, item) => {
    $('.lamp', el).classList.toggle('sees', item.video);
    $('.text', el).textContent = item.title;
    label($('.text', el), (item.video ? item.audio ? say('Доступ к камере и микрофону') : say('Доступ к камере') : say('Доступ к микрофону')) + ': ' + item.title);
    label($('[data-act=stop]', el), say('Закрыть доступ'));
  } },
  timer: { html: '<span class="sign"><svg class="ring" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><circle cx="10" cy="10" r="8" pathLength="1"/></svg></span><span class="text"></span>' + button('toggle', 'pause') + button('stop', 'x', true), draw: (el, item) => {
    el.classList.toggle('ringing', item.ringing);
    $('[data-act=toggle]', el).hidden = item.ringing;
    $('[data-act=stop]', el).classList.toggle('extra', !item.ringing);
    icon($('[data-act=toggle]', el), item.paused ? 'play' : 'pause', item.paused ? say('Продолжить') : say('Пауза'));
    label($('[data-act=stop]', el), say('Остановить'));
    tick(el, item);
    clearInterval(el.clock);
    if (!item.paused && !item.ringing) el.clock = setInterval(() => (el.isConnected ? tick(el, item) : clearInterval(el.clock)), 250);
    if (item.ringing && el.rang !== item.id) { el.rang = item.id; chime(el); }
  } },
  media: { html: '<span class="sign eq"><i></i><i></i><i></i><i></i></span><button class="text" data-act="open"></button>' + button('prev', 'prev', true) + button('toggle', 'pause') + button('next', 'next', true) + button('pip', 'pip', true), draw: (el, item) => {
    el.classList.toggle('quiet', item.paused);
    $('.eq', el).style.setProperty('--dot', vivid(item.color) ? item.color : 'var(--accent)');
    $('.text', el).textContent = item.title;
    label($('.text', el), say('Перейти к вкладке') + ': ' + [item.title, item.more].filter(Boolean).join(', '));
    icon($('[data-act=toggle]', el), item.paused ? 'play' : 'pause', item.paused ? say('Продолжить') : say('Пауза'));
    label($('[data-act=pip]', el), say('Видео поверх окон'));
    $('[data-act=pip]', el).hidden = !item.video;
    label($('[data-act=prev]', el), say('Предыдущая песня'));
    label($('[data-act=next]', el), say('Следующая песня'));
    $('[data-act=prev]', el).hidden = !item.prev;
    $('[data-act=next]', el).hidden = !item.next;
  } },
  download: { html: '<i class="water"><svg viewBox="0 0 200 8" preserveAspectRatio="none"><path d="M0 4Q12.500 0 25 4T50 4T75 4T100 4T125 4T150 4T175 4T200 4V8H0Z"/></svg></i><span class="sign"><svg><use/></svg></span><button class="text"><span></span><small></small></button><button class="go" data-act="open"></button>' + button('pause', 'pause', true) + button('folder', 'folder') + button('hide', 'x', true), draw: (el, item) => {
    const going = item.state === 'going', done = item.state === 'done', was = el.classList.contains('ready');
    const turn = () => { el.classList.toggle('ready', done); el.classList.toggle('whole', !going); };
    if (done !== was && el.item) { fit(0, 260); stretch(turn); } else turn();
    $('.go', el).hidden = !done;
    $('.go', el).textContent = say('Открыть');
    el.classList.toggle('quiet', item.paused || !going);
    el.draggable = done;
    // The water rises by a whole pixel or not at all: otherwise it is on its way all the time.
    const level = item.progress || 0;
    if (el.level === undefined || !going || Math.abs(el.level - level) > 0.024) { el.level = level; el.style.setProperty('--p', level); }
    $('.sign use', el).setAttribute('href', done ? '#done' : going ? '#down' : '#info');
    $('.text span', el).textContent = item.title;
    $('small', el).textContent = item.state === 'failed' ? say('Не скачалось') : going ? Math.round(item.progress * 100) + '%' + (item.more ? '  +' + item.more : '') : '';
    $('.text', el).dataset.act = done ? 'open' : 'list';
    label($('.text', el), done ? item.title + '. ' + say('Открыть. Файл можно перетащить отсюда.') : say('Загрузки'));
    icon($('[data-act=pause]', el), item.paused ? 'play' : 'pause', item.paused ? say('Продолжить') : say('Пауза'));
    $('[data-act=pause]', el).hidden = !going;
    $('[data-act=folder]', el).hidden = !done;
    label($('[data-act=folder]', el), say('Показать в папке'));
    $('[data-act=hide]', el).hidden = going;
    label($('[data-act=hide]', el), say('Скрыть'));
    if (done && !was && el.item) { squeeze(el, 1.07, 0.86); follow(); }
  } }
};

function label(el, text) { if (el.dataset.tip !== text) { el.title = text; el.setAttribute('aria-label', text); } }
function icon(el, name, text) { $('use', el).setAttribute('href', '#' + name); label(el, text); }

function tick(el, item) {
  const left = item.ringing ? 0 : item.paused ? item.left : Math.max(0, item.ends - Date.now()), s = Math.ceil(left / 1000);
  const text = item.ringing ? say('Время вышло') : (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0') + ':' + String(s % 60).padStart(2, '0');
  if ($('.text', el).textContent !== text) $('.text', el).textContent = text;
  // A step too small to be seen is not drawn.
  const p = left / item.total, ring = $('.ring', el);
  if (ring.p === undefined || Math.abs(ring.p - p) > 0.002 || !p) { ring.p = p; ring.style.setProperty('--p', p); }
}

// Three soft notes, a few times over.
function chime(el) {
  const audio = new AudioContext();
  const play = () => [659, 784, 988].forEach((hz, i) => {
    const tone = audio.createOscillator(), loud = audio.createGain(), at = audio.currentTime + i * 0.16;
    tone.frequency.value = hz;
    loud.gain.setValueAtTime(0, at);
    loud.gain.linearRampToValueAtTime(0.16, at + 0.015);
    loud.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
    tone.connect(loud).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 1.2);
  });
  play();
  let times = 1;
  const again = setInterval(() => { if (el.isConnected && !el.inert && times++ < 8) play(); else { clearInterval(again); audio.close(); } }, 2400);
}

function drawLive() {
  const isle = $('.isle'), known = new Map([...isle.querySelectorAll('.drip')].filter((el) => !el.sinking).map((el) => [el.dataset.kind, el]));
  for (const item of state.live) {
    // It has not gone yet and is needed again: it turns round on its way.
    const back = !known.has(item.kind) && [...isle.querySelectorAll('.drip')].find((x) => x.dataset.kind === item.kind && x.sinking);
    if (back) { lift(back); if (!back.matches(':hover')) back.classList.remove('open'); }
    let el = back || known.get(item.kind);
    const fresh = !el;
    if (fresh) {
      el = document.createElement('div');
      el.className = 'drip';
      el.dataset.kind = item.kind;
      el.classList.toggle('whole', ['update', 'shot', 'float', 'tidy', 'later', 'undo', 'due', 'mark', 'zoom', 'said'].includes(item.kind));
      html(el, DRIPS[item.kind].html);
      el.onclick = (event) => { const act = event.target.closest('[data-act]')?.dataset.act; if (act) send('live', { kind: item.kind, id: el.item.id, act }); };
      el.ondragstart = (event) => window.velm.drag(event, el.item.id);
      // It opens under the cursor; the view makes room first.
      el.onpointerenter = () => { clearTimeout(el.away); if (el.sinking || el.matches('.open,.whole')) return; fit(0, 260); stretch(() => el.classList.add('open')); follow(); };
      const close = (ms) => { el.away = setTimeout(() => { if (el.sinking || !el.classList.contains('open')) return; stretch(() => el.classList.remove('open')); follow(); fit(600); }, ms); };
      el.onpointerleave = () => { if (!el.sinking) close(220); };
      // What has just begun says its name once; then it is small and opens under the cursor, like the island.
      if (!state.cramped && !el.matches('.whole')) { el.classList.add('open'); close(4000); }
    }
    known.delete(item.kind);
    DRIPS[item.kind].draw(el, item);
    el.item = item;
    if (fresh) { isle.append(el); bud(el); }
  }
  known.forEach(join);
}

const neighbour = (el) => { for (let n = el.previousElementSibling; n; n = n.previousElementSibling) if (n.offsetWidth && !n.sinking) return n; return null; };

// A new drop comes out of its neighbour, or up from the edge if it is alone.
function bud(el) {
  if (still.matches) return follow(100);
  const w = el.offsetWidth, h = el.offsetHeight;
  if (neighbour(el)) {
    move(el, [{ width: h + 'px', marginLeft: -(h + 10) + 'px' }, { width: w + 'px', marginLeft: '0px' }], { duration: 760, easing: spring() });
    [...el.children].forEach((c) => !c.classList.contains('water') && move(c, [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: 520 }));
  } else move(el, [{ translate: '0 64px', scale: '.6 1.2' }, { translate: '0 0', scale: '1 1' }], { duration: 620, easing: spring() });
  follow(900);
}

// And flows back into it, or sinks if it is alone.
function join(el) {
  clearInterval(el.clock);
  clearTimeout(el.away); // the cursor was over it: it must not shrink on its way
  const w = el.offsetWidth, h = el.offsetHeight, { marginLeft } = getComputedStyle(el);
  el.style.width = w + 'px';
  sink(el, neighbour(el) && [{ width: w + 'px', marginLeft, easing: 'cubic-bezier(.5,0,.25,1)' }, { width: h + 'px', marginLeft: -(h + 10) + 'px' }], () => el.remove());
}

if (part === 'island') {
  // It comes up whenever its view is shown again: a new layout, a closed search.
  window.velm.on('shown', () => {
    follow(900);
    if (state?.layout === 'none') rise();
  });
  // Only what changes the shape of a drop: the water rising in it or a button changing its colour does not, and there is no need to measure everything for each of them.
  document.addEventListener('transitionrun', (event) => { if (!/color|opacity|background|stroke/.test(event.propertyName) && !event.target.closest('.water,.eq')) follow(); });
  for (const name of ['pointerdown', 'pointerup']) document.addEventListener(name, () => follow());
  addEventListener('resize', () => follow());
  document.fonts.addEventListener('loadingdone', () => follow());
  const field = $('#seek');
  field.oninput = () => send('seek', { text: field.value });
  field.onkeydown = (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    if (field.value) send('seek', { text: field.value, by: event.shiftKey ? -1 : 1 });
  };
  document.querySelectorAll('[data-by]').forEach((b) => { b.onclick = () => { send('seek', { text: field.value, by: Number(b.dataset.by) }); field.focus(); }; });
  $('.island').onclick = (event) => {
    if (state?.compact && event.pointerType !== 'mouse') send('expand'); // a finger has no hover: its first touch opens the island
    else if (event.target.closest('#address')) send('address');
  };
  // Taken by the mouse it goes along; a press without a way stays a press on its button.
  let held = null, justCarried = false;
  const let_go = (kept) => { if (held?.on) { send('drop', kept); justCarried = true; setTimeout(() => { justCarried = false; }, 60); } held = null; document.body.classList.remove('carried'); };
  $('.island').addEventListener('pointerdown', (event) => { if (event.button === 0 && state?.layout === 'none') held = { x: event.screenX, y: event.screenY, id: event.pointerId }; });
  addEventListener('pointermove', (event) => {
    if (!held || event.pointerId !== held.id) return;
    if (!event.buttons) return let_go(true);
    if (!held.on) {
      if (Math.hypot(event.screenX - held.x, event.screenY - held.y) < 6) return;
      held.on = true;
      $('.island').setPointerCapture(held.id); // only now: earlier it would take the press from the buttons
      document.body.classList.add('carried');
      send('carry', { x: held.x, y: held.y });
    }
    send('carry', { x: event.screenX, y: event.screenY });
  });
  addEventListener('pointerup', () => let_go(true));
  addEventListener('pointercancel', () => let_go(false));
  window.velm.on('dropped', () => { held = null; document.body.classList.remove('carried'); });
  $('.island').addEventListener('click', (event) => { if (justCarried) { event.stopImmediatePropagation(); event.preventDefault(); } }, true);
  let turned = 0, last = 0;
  $('.island').onwheel = (event) => {
    const now = Date.now();
    if (now - last < 280) return;
    turned += Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (Math.abs(turned) < 40) return;
    if (state.tabs.length > 1) send('step', Math.sign(turned));
    turned = 0;
    last = now;
  };
}

// ---- window

let lastLayout = '';

function drawChrome(current) {
  const address = $('#address'), host = current?.host || '', url = $('.url'), guard = $('#guard'), star = $('.url .mark');
  // The lock says what the words said, and they are on its card. The shield stands by the site it is about; with the tabs at the top there is no field, and it is among the buttons.
  if (state.layout === 'top' ? url.contains(guard) : !url.contains(guard)) { if (state.layout === 'top') $('#extensions').before(guard); else star.before(guard); }
  url.classList.toggle('none', !host);
  const read = $('.read', url), reads = state.reading === 'on';
  if (read.hidden === !!state.reading) { read.hidden = !state.reading; if (state.reading) move($('svg', read), [{ opacity: 0, scale: .6 }, { opacity: 1, scale: 1 }], { duration: 380, easing: spring() }); }
  read.setAttribute('aria-pressed', String(reads));
  label(read, say(reads ? 'Обычная страница' : 'Режим чтения'));
  const bell = $('.bell', url);
  if (bell.hidden === !!state.bell) { bell.hidden = !state.bell; if (state.bell) move($('svg', bell), [0, 16, -13, 9, -5, 0].map((r) => ({ rotate: r + 'deg' })), { duration: 720, easing: 'ease-out' }); }
  document.body.classList.toggle('open-lock', state.trust === 'open');
  const sign = state.trust === 'open' ? '#unlock' : state.trust ? '#lock' : '#info', use = $('.lock use'), another = use.getAttribute('href') !== sign;
  if (another) { use.setAttribute('href', sign); if (address.textContent && host) move($('.lock svg'), [{ opacity: 0, scale: .6 }, { opacity: 1, scale: 1 }], { duration: 380, easing: spring() }); }
  label($('.lock'), state.trust === 'open' ? say('Соединение не защищено') : state.trust ? say('Соединение защищено') : say('Защита'));
  crowd();
  if (address.textContent !== host) {
    // The old name leaves upwards and the new one comes after it from below: short, for tabs are changed all day long.
    const was = address.textContent;
    address.words?.cancel();
    $('.was', url)?.remove();
    address.textContent = host;
    if (was && host && state.layout === 'side' && !still.matches) {
      const old = Object.assign(document.createElement('span'), { className: 'was', textContent: was, ariaHidden: 'true' });
      url.append(old);
      const goes = move(old, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -7px' }], { duration: 130, easing: 'ease-in', fill: 'forwards' });
      if (goes) goes.onfinish = goes.oncancel = () => old.remove(); else old.remove();
      address.words = move(address, [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 260, delay: 50, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
    }
  }
  drawWays();
  drawReload(current);
  drawQuick();
  $('.max-icon').setAttribute('href', state.maximized ? '#unmax' : '#max');
  drawLoads();
  $('#extensions').hidden = !state.extensions;
  drawPins();
  $('#translate').hidden = !state.translate?.foreign && !state.translate?.state;
  $('#translate').classList.toggle('on', state.translate?.state === 'done');
  document.body.classList.toggle('single', state.single);
  $('#split-button').classList.toggle('on', state.panes.length > 1);
  const guarded = state.shield && !state.shieldFailed && !state.spared, sign2 = $('#guard svg');
  if (sign2.guarded !== undefined && sign2.guarded !== guarded) move(sign2, [{ scale: guarded ? .7 : .85, rotate: '.03deg' }, { scale: 1, rotate: '.03deg' }], { duration: 460, easing: spring() });
  sign2.guarded = guarded;
  sign2.style.fill = guarded ? 'color-mix(in srgb, currentColor 22%, transparent)' : 'transparent';
  drawSide();
  if (state.layout === 'side') drawTabs($('.tabs-side'));
  if (state.layout === 'top') drawTabs($('.tabs-top'), true);
  drawStar(current);
  $('aside').checkHint();
  drawPanes();
  if (lastLayout && lastLayout !== state.layout) {
    if (state.layout === 'side') move($('aside'), [{ opacity: 0, translate: '-24px 0' }, { opacity: 1, translate: '0 0' }], { duration: 460, easing: spring() });
    if (state.layout === 'top') move($('.tabs-top'), [{ opacity: 0, translate: '0 -18px' }, { opacity: 1, translate: '0 0' }], { duration: 460, easing: spring() });
  }
  lastLayout = state.layout;
}

// At the top the tabs come first: when they get narrow, the quick buttons which are in the menu too make room for them.
function crowd() {
  document.body.classList.toggle('slim', state.layout === 'top' && innerWidth < 760);
  if (state.layout !== 'top') return document.body.classList.remove('crowd');
  const room = $('.middle').clientWidth + (document.body.classList.contains('crowd') ? 0 : $('.quick-top').offsetWidth), take = state.quick.length * 36;
  document.body.classList.toggle('crowd', state.tabs.length * 110 + 40 > room - take);
}

// The width of the tabs at the side. The edge follows the mouse, below the least width it springs into a strip of icons.
const NARROW = 40, LEAST = 180, MOST = 360;
let side = null, sideGoal = null, sideRun = 0, pull = null;
const mostNow = () => Math.max(LEAST, Math.min(MOST, innerWidth * .45));
function putSide(at) {
  side = at;
  $('aside').style.width = at + 'px';
}
// From where it is now to the goal; the goal itself may be moving under the mouse.
function glideSide(goal, ms, done) {
  const from = side - goal, start = performance.now();
  sideGoal = goal;
  cancelAnimationFrame(sideRun);
  if (still.matches || !ms || Math.abs(from) < 1) { sideRun = 0; putSide(goal); return done(); }
  const step = (now) => {
    const t = Math.min(1, Math.max(0, now - start) / ms);
    putSide(sideGoal + from * (1 - t) ** 4);
    if (t < 1) { sideRun = requestAnimationFrame(step); send('edge', { at: side }); } else { sideRun = 0; done(); }
  };
  sideRun = requestAnimationFrame(step);
}
const thinSide = (on) => document.body.classList.toggle('narrow', on);
function drawSide() {
  if (pull || state.single) return;
  const goal = state.side.narrow ? NARROW : Math.min(mostNow(), state.side.width);
  if (goal === sideGoal) return;
  const quiet = side === null || lastLayout !== 'side' || state.layout !== 'side';
  thinSide(state.side.narrow);
  if (quiet) { cancelAnimationFrame(sideRun); sideRun = 0; sideGoal = goal; putSide(goal); send('edge', { at: goal, done: true }); return; }
  glideSide(goal, 360, () => { send('edge', { at: goal, done: true }); tellField(); });
}
if (part === 'main') {
  const edge = $('.edge');
  const wanted = (event) => {
    const raw = pull.from + event.clientX - pull.x, most = mostNow();
    pull.thin = raw < (pull.thin ? 150 : 120);
    return pull.thin ? NARROW : raw < LEAST ? LEAST - (LEAST - raw) * .25 : raw > most ? most + (raw - most) * .15 : raw;
  };
  edge.onpointerdown = (event) => {
    if (event.button || state.layout !== 'side') return;
    pull = { x: event.clientX, from: sideGoal, thin: state.side.narrow, was: state.side.narrow };
    try { edge.setPointerCapture(event.pointerId); } catch { /* the button is already up */ }
  };
  edge.onpointermove = (event) => {
    if (!pull) return;
    if (!(event.buttons & 1)) return drop(event);
    if (!pull.on) {
      if (Math.abs(event.clientX - pull.x) < 4) return;
      pull.on = true;
      document.body.classList.add('edging');
    }
    const { thin } = pull, goal = wanted(event);
    if (pull.thin !== thin) { thinSide(pull.thin); glideSide(goal, 300, () => send('edge', { at: side })); return; }
    sideGoal = goal;
    if (!sideRun) { putSide(goal); send('edge', { at: goal }); }
  };
  const drop = () => {
    const p = pull;
    if (!p) return;
    pull = null;
    document.body.classList.remove('edging');
    if (!p.on) return;
    const goal = p.thin ? NARROW : Math.round(Math.max(LEAST, Math.min(mostNow(), sideGoal)));
    glideSide(goal, Math.abs(side - goal) < 1 ? 0 : 260, () => { send('edge', { at: goal, done: true, narrow: p.thin, width: p.thin ? 0 : goal }); tellField(); });
  };
  edge.onpointerup = edge.onpointercancel = drop;
  edge.ondblclick = () => send('fold');
  addEventListener('resize', () => { if (state && !pull) drawSide(); });

  const aside = $('aside'), above = $('.tabs-top');
  // The tab under the cursor tells its name on a card beside it: the first one after a moment, the next ones at once. On the strip there is no name to read, so it comes sooner.
  let hinted = null, soon = 0;
  const hint = (el) => {
    clearTimeout(soon);
    const id = el ? el.dataset.group || Number(el.dataset.id) : null;
    if (id === hinted) return;
    const tell = () => {
      const g = state.groups.find((x) => x.id === id), t = g || state.tabs.find((x) => x.id === id), r = el?.isConnected && t && el.getBoundingClientRect();
      hinted = r ? id : null;
      const top = above.contains(el), thin = document.body.classList.contains('narrow');
      send('hint', r ? { id: g ? 0 : t.id, top, x: top ? Math.max(8, Math.min(r.x, innerWidth - 306)) : (thin ? 40 : side) + 22, title: g ? g.name || say('Группа') : nameOf(t), more: g ? say('Вкладок: {n}', { n: g.count }) : [/^http/.test(t.url) && t.host, t.asleep && say('Спит')].filter(Boolean).join(' · '), y: top ? 4 : r.y + r.height / 2 - 48 } : null);
    };
    soon = setTimeout(tell, !el ? 90 : hinted === null ? (document.body.classList.contains('narrow') && !above.contains(el) ? 260 : 620) : 0);
  };
  const over = (event) => hint(!held && !pull && !event.buttons && !event.target.closest('.shut,.aside,.mark') ? event.target.closest(document.body.classList.contains('narrow') && !above.contains(event.target) ? '.tab[data-id],.group' : '.tab[data-id]:not(.start)') : null);
  for (const list of [aside, above]) { list.addEventListener('pointerover', over); list.addEventListener('pointerleave', () => hint(null)); list.addEventListener('pointerdown', () => hint(null)); }
  aside.checkHint = () => { if (hinted !== null && (![...state.tabs, ...state.groups].some((t) => t.id === hinted) || state.popup)) hint(null); };
}
if (part === 'side') {
  const hint = $('.hint');
  let at = null, leaving = null, whose = 0;
  const look = $('.look', hint), show = (src) => { const img = $('img', look), was = img.src; if (src && was !== src) { img.src = src; if (!was) move(img, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); } else if (!src) img.removeAttribute('src'); };
  window.velm.on('look', ({ id, src }) => { if (id !== whose || at === null) return; if (src) show(src); else look.hidden = true; });
  window.velm.on('hint', (what) => {
    clearTimeout(leaving);
    if (!what) {
      if (at === null) return;
      at = null;
      move(hint, { opacity: 0, scale: .94 }, { duration: 120, easing: 'ease-in', fill: 'forwards' });
      leaving = setTimeout(() => { hint.hidden = true; send('hinted'); }, 125);
      return;
    }
    const seen = at === null ? null : getComputedStyle(hint).translate;
    hint.hidden = false;
    whose = what.id;
    look.hidden = !what.pic;
    show(what.src);
    hint.classList.toggle('top', !!what.top);
    $('b', hint).textContent = what.title;
    $('span', hint).textContent = what.more;
    const y = what.top ? what.y : Math.max(4, Math.min(innerHeight - hint.offsetHeight - 12, what.y - hint.offsetHeight / 2)), place = Math.round(what.x) + 'px ' + Math.round(y) + 'px';
    hint.getAnimations().forEach((a) => a.cancel());
    at = y;
    hint.style.translate = place;
    // From tile to tile it slides, like the highlight of a list.
    if (seen) move(hint, { translate: [seen, place] }, { duration: 320, easing: spring() });
    else move(hint, [{ opacity: 0, scale: .9 }, { opacity: 1, scale: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.25,1)' });
  });
}

// ---- icons of the sites
const icons = new Map(); // number → { src, plate }
window.velm.on('icon', ({ n, data, gone }) => {
  if (gone) return gone.forEach((k) => icons.delete(k));
  const it = { src: data, plate: '' }, image = new Image();
  icons.set(n, it);
  // A black sign is lost on the dark glass, and a white one on the light: those get a plate under them.
  image.onload = () => {
    it.plate = plateOf(image);
    if (it.plate) document.querySelectorAll('.pic[data-n="' + n + '"]').forEach((el) => { el.dataset.plate = it.plate; });
  };
  image.onerror = () => { icons.set(n, null); document.querySelectorAll('.pic[data-n="' + n + '"]').forEach((el) => { el.classList.remove('has'); }); };
  image.src = data;
});
function plateOf(image) {
    try {
      const canvas = Object.assign(document.createElement('canvas'), { width: 16, height: 16 }), context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0, 16, 16);
      const { data: p } = context.getImageData(0, 0, 16, 16);
      let light = 0, count = 0;
      for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 100) { count++; light += (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255; }
      light /= count || 1;
      return count > 235 ? '' : light < .22 ? 'ink' : light > .9 ? 'chalk' : '';
    } catch { return ''; /* it cannot be read: shown as it is */ }
}
function drawPic(el, t) {
  const pic = $('.pic', el), it = t.icon && icons.get(t.icon), img = $('img', pic);
  pic.dataset.n = t.icon;
  pic.dataset.plate = it?.plate || '';
  pic.classList.toggle('has', !!it);
  if (it) { if (img.getAttribute('src') !== it.src) img.src = it.src; } else img.removeAttribute('src');
  $('b', pic).textContent = t.url ? ([...((/^http/.test(t.url) && t.host) || t.title || t.host || '').replace(/^.* · /, '')].find((c) => /[\p{L}\p{N}]/u.test(c)) || '·').toUpperCase() : '';
}

function signOf(item, data) {
  const pic = document.createElement('span');
  pic.className = 'pic';
  html(pic, '<i class="dot"></i><b aria-hidden="true"></b><img alt="">');
  pic.style.setProperty('--dot', vivid(item.color) ? item.color : '#5b7a86');
  $('b', pic).textContent = ([...(item.host || item.title || '')].find((c) => /[\p{L}\p{N}]/u.test(c)) || '·').toUpperCase();
  if (data) { const img = $('img', pic); pic.classList.add('has'); img.onload = () => { pic.dataset.plate = plateOf(img); }; img.onerror = () => pic.classList.remove('has'); img.src = data; }
  return pic;
}

// A whole group on the shelf: two sheets in the colour it had.
function signOfGroup(tone) {
  const pic = document.createElement('span');
  pic.className = 'pic sheets';
  pic.dataset.tone = tone;
  return pic;
}

// Elements are kept between updates, so a click is never lost while a page is loading.
// A tab is taken with the mouse and carried: along the list to another place, or away from it into a window of its own.
let held = null;
// Taken by the icon of its site, a tab would become a picture carried by Windows, and Velm would lose hold of it. Only files from the downloads and words in fields may be carried so.
addEventListener('dragstart', (event) => { if (!(event.target.nodeType === Node.ELEMENT_NODE ? event.target : event.target.parentElement)?.closest('input,textarea,[draggable=true]')) event.preventDefault(); }, true);
const AWAY = 70; // this far from the list it leaves the window
function carry(list, top) {
  if (list.carry) return;
  list.carry = true;
  const at = (event) => { const r = list.getBoundingClientRect(); return top ? event.clientX - r.left + list.scrollLeft : event.clientY - r.top + list.scrollTop; };
  const tabs = () => inList(list), where = (el) => el && (el.dataset.group ? { group: el.dataset.group } : { id: Number(el.dataset.id) });
  // What moves as one: a tab; for the hand that has a group, also every other group with all its tabs.
  const unitsOf = (all, whole) => {
    const units = [];
    for (const el of all) { if (whole && el.dataset.in && units.length) units.at(-1).els.push(el); else units.push({ els: [el] }); }
    for (const u of units) { const [a, z] = [u.els[0], u.els.at(-1)]; u.at = start(a); u.size = start(z) + size(z) - u.at; }
    return units;
  };
  const place = (u, by) => u.els.forEach((el) => put(el, by));
  const aim = (h, on) => {
    if (h.goal === on) return;
    h.goal?.els[0].classList.remove('target');
    h.goal = on;
    on?.els[0].classList.add('target');
    h.el.classList.toggle('joining', !!on);
  };
  const start = (el) => (top ? el.offsetLeft : el.offsetTop), size = (el) => (top ? el.offsetWidth : el.offsetHeight), put = (el, by) => { el.style.translate = by ? (top ? by + 'px 0' : '0 ' + by + 'px') : ''; };
  // Where it is seen this very moment, also in the middle of a movement.
  const seenAt = (el) => { const [x, y = '0'] = getComputedStyle(el).translate.split(' '); return [el.offsetLeft + (parseFloat(x) || 0), el.offsetTop + (parseFloat(y) || 0)]; };
  const let_go = (event, dropped) => {
    const h = held;
    if (!h) return;
    held = null;
    cancelAnimationFrame(h.scrolling);
    clearTimeout(h.waits);
    if (!h.on) return;
    const { goal } = h;
    aim(h, null);
    if (dropped && !goal) h.to = h.spot(() => .5);
    const pairs = dropped && h.aim !== undefined && h.aim !== null, gone = dropped && h.away && !pairs && !h.turn, tail = list.nextElementSibling;
    // Everything goes from where it is seen to its place with one spring, the highlight painted on the tab itself.
    const rest = () => {
      const seen = new Map([...h.all, tail].map((el) => [el, seenAt(el)]));
      list.rest = null;
      [...h.all, tail].forEach((el) => put(el, 0));
      list.classList.remove('carrying');
      list.classList.add('settling');
      h.mine.els.forEach((el) => { el.classList.remove('held', 'away', 'along'); el.classList.add('landing'); });
      clearTimeout(list.settling);
      list.settling = setTimeout(() => { list.classList.remove('settling'); h.mine.els.forEach((el) => el.classList.remove('landing')); }, 480);
      return seen;
    };
    const home = () => { if (list.rest === rest) { shift(rest(), [...h.all, tail]); pockets(list); } };
    list.rest = rest;
    list.gone = gone ? h.el : null;
    h.el.addEventListener('click', (e) => e.stopPropagation(), { capture: true, once: true });
    setTimeout(() => h.el.dispatchEvent(new Event('click')), 0); // the listener must not outlive this very click
    if (!gone) send('ghost', null);
    if (dropped && h.turn) { if (h.turn === 'swap') send('swap'); return home(); }
    if (pairs) { send('pair', { id: Number(h.el.dataset.id), first: h.aim === 0 }); return home(); }
    if (part === 'main') lureTo(null);
    if (!dropped || (h.to === h.from && !h.away && !goal && !h.out)) return home();
    const id = Number(h.el.dataset.id), others = h.units.filter((u) => u !== h.mine), next = others[h.to]?.els[0], prev = others[h.to - 1]?.els.at(-1), own = h.el.dataset.in;
    if (h.el.dataset.group) send('moveGroup', { id: h.el.dataset.group, next: where(next), prev: where(prev) });
    else if (goal && !h.away) { const on = where(goal.els[0]); if (on.group) send('joinGroup', { id, group: on.group }); else send('joinTabs', { id, mate: on.id }); }
    // Between two tabs of a group it is in the group. After its last one it stays in if it was there, and stays out if it was not.
    else send('moveTab', { id, next: where(next), prev: where(prev), group: h.out ? '' : next?.dataset.in || (own && prev && (prev.dataset.in || prev.dataset.group) === own ? own : ''), away: h.away, x: event.screenX, y: event.screenY });
    setTimeout(home, !gone ? 700 : state.tabs.length > 1 ? 4000 : 600); // nothing came of it
  };
  const follow = (event) => {
    const h = held, now = at(event), r = list.getBoundingClientRect(), step = h.mine.size + 2, tail = list.nextElementSibling;
    h.away = !h.el.dataset.group && (top ? event.clientY < -AWAY / 2 || event.clientY > r.bottom + AWAY : event.clientX < -AWAY / 2 || event.clientX > r.right + AWAY || event.clientY < -AWAY / 2 || event.clientY > innerHeight + AWAY / 2);
    h.el.classList.toggle('away', h.away);
    // The last tab of a group goes out of it past the end of the list.
    const { units, mine, from } = h, first = units[0], last = units.at(-1), own = h.el.dataset.in, end = last.at + last.size - mine.at - mine.size, room = own ? 26 : 0, mid = (u) => u.at + u.size / 2, over_ = h.el.dataset.group ? 0 : .2; // a little past the middle of the first and of the last one
    const by = Math.max(Math.min(first.at - mine.at, mid(first) - first.size * over_ - mid(mine)), Math.min(Math.max(end + room, mid(last) + last.size * over_ - mid(mine)), now - h.grip));
    h.out = !!own && !h.away && by > end + 12;
    if (!h.away) place(mine, by);
    // How much of another one is covered, 1 is middle over middle. Lying on it for a moment, a tab makes a group with it; carried a little further, it changes places with it.
    const covers = (u, i) => 1 + (mid(mine) + by - mid(u)) / u.size * (i > from ? 1 : -1);
    const joins = (u) => { const el = u.els[0]; return !h.el.dataset.group && !h.el.classList.contains('pinned') && !state.choice && !el.classList.contains('pinned') && (el.dataset.group || el.dataset.in || NaN) !== own; };
    h.spot = (part_) => { let to = from; units.forEach((u, i) => { if (i !== from && !h.away && covers(u, i) > part_(u)) to = i > from ? Math.max(to, i) : Math.min(to, i); }); return to; };
    const limit = (u) => (joins(u) ? 1.12 : .5);
    h.to = h.spot(limit);
    units.forEach((u, i) => { if (i !== from) place(u, i > from ? (h.away || i <= h.to ? -step : 0) : i >= h.to ? step : 0); }); // away from the list its place closes
    const over = h.away || h.out ? null : units.find((u, i) => { if (i === from || !joins(u)) return false; const c = covers(u, i); return c > .62 && c <= 1.12; }) || null;
    if (over !== h.over) {
      h.over = over;
      clearTimeout(h.waits);
      aim(h, null);
      if (over) h.waits = setTimeout(() => { if (held === h) aim(h, over); }, 140);
    }
    put(tail, h.away ? -step : 0);
    pockets(list, 'carry');
    // Outside the list the tab hangs on the cursor.
    if (h.away || h.ghost) send('ghost', h.away ? { title: $('.name', h.el).textContent, color: h.el.style.getPropertyValue('--dot'), x: event.screenX, y: event.screenY } : null);
    h.ghost = h.away;
    if (h.el.dataset.group) return;
    // Over the side of the page it is going to be the second screen, over the middle and outside the window a window of its own.
    if (part !== 'main') return;
    const id = Number(h.el.dataset.id), r2 = $('#panes').getBoundingClientRect(), part_ = (event.clientX - r2.x) / r2.width, inside = event.clientY > r2.y && event.clientY < r2.bottom && part_ > 0 && part_ < 1;
    h.aim = !h.away || !inside || state.panes.length > 1 || id === state.active || !state.tabs.some((t) => t.id === id) ? null : part_ < .25 ? 0 : part_ > .75 ? 1 : null;
    // One of the two screens let go over the other one: they change places. Over itself nothing happens.
    h.turn = h.away && inside && state.panes.length > 1 && state.panes.includes(id) ? (state.panes.indexOf(id) === (part_ < state.seam ? 0 : 1) ? 'stay' : 'swap') : null;
    lureTo(h.aim, state.tabs.find((t) => t.id === id));
  };
  list.addEventListener('pointerdown', (event) => {
    const el = event.target.closest('.tab,.group');
    if (event.button || !(el?.dataset.id || el?.dataset.group) || event.target.closest('.shut,.aside,.mark,.tone,input')) return; // these are pressed, not carried: the capture below would take the click from them
    held = { el, list, x: event.clientX, y: event.clientY };
    try { $('.open', el).setPointerCapture(event.pointerId); } catch { /* the button is already up */ } // even a quick jerk away is heard
  });
  list.addEventListener('pointermove', (event) => {
    const h = held;
    if (!h || h.list !== list) return;
    if (!(event.buttons & 1)) return let_go(event, false);
    if (!h.on) {
      if (Math.hypot(event.clientX - h.x, event.clientY - h.y) < 6) return;
      const all = tabs(), units = unitsOf(all, !!h.el.dataset.group), from = units.findIndex((u) => u.els[0] === h.el);
      if (from < 0) { held = null; return; }
      Object.assign(h, { on: true, all, units, from, to: from, mine: units[from], spot: () => from, goal: null, over: null, ids: list.ids, grip: at({ clientX: h.x, clientY: h.y }) });
      clearTimeout(list.settling);
      list.querySelectorAll('.landing').forEach((el) => el.classList.remove('landing'));
      list.classList.remove('settling');
      all.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
      list.classList.add('carrying');
      h.el.classList.add('held');
      const many = h.el.classList.contains('picked') ? list.querySelectorAll('.tab.picked').length : 0; // the rest of the chosen come along when it is let go
      if (many > 1) h.el.dataset.many = many; else delete h.el.dataset.many;
      h.mine.els.slice(1).forEach((el) => el.classList.add('along'));
      // A long list moves along when the tab comes to its edge.
      let rolled = 0;
      const roll = (now) => {
        if (held !== h) return;
        const step = 0.42 * Math.min(50, rolled ? now - rolled : 0); // by time, not by frames: the same speed at 60 and at 200 a second
        rolled = now;
        const r = list.getBoundingClientRect(), p = top ? h.last.clientX - r.left : h.last.clientY - r.top, end = top ? r.width : r.height, by = h.away ? 0 : p < 24 ? -step : p > end - 24 ? step : 0;
        if (by) { list.scrollBy(top ? by : 0, top ? 0 : by); follow(h.last); }
        h.scrolling = requestAnimationFrame(roll);
      };
      h.last = event;
      h.scrolling = requestAnimationFrame(roll);
    }
    h.last = event;
    follow(event);
  });
  list.addEventListener('pointerup', (event) => let_go(event, true));
  list.addEventListener('pointercancel', (event) => let_go(event, false));
  addEventListener('keydown', (event) => { if (event.key === 'Escape' && held?.on) let_go(event, false); }, true);
  list.dropCarried = () => { if (held?.list === list) let_go(held.last || {}, false); };
}

// ---- groups of tabs
const inList = (list) => [...list.children].filter((el) => el.dataset.id || el.dataset.group);
function groupHead(g) {
  const el = document.createElement('div');
  el.dataset.group = g.id;
  html(el, '<button class="tone"><i></i></button><button class="open"><span class="name"></span><span class="faces"></span><small></small><svg class="turn"><use href="#dn"/></svg></button>');
  $('.open', el).onclick = () => send('foldGroup', g.id);
  $('.tone', el).onclick = () => send(document.body.classList.contains('narrow') && part === 'main' ? 'foldGroup' : 'tintGroup', g.id);
  el.onauxclick = (event) => { if (event.button === 1) send('closeGroup', g.id); };
  el.oncontextmenu = (event) => { event.preventDefault(); send('groupMenu', { id: g.id, x: event.screenX, y: event.screenY }); };
  return el;
}
function drawHead(el, g) {
  // Folded, it shows whose tabs are inside: first the one that sounds, then the others, one of each site.
  const mine = g.folded ? state.tabs.filter((t) => t.group === g.id && !t.choosing).sort((a, b) => !!b.sound - !!a.sound) : [], hosts = new Set();
  const shown = mine.filter((t) => !hosts.has(t.host) && hosts.add(t.host)).slice(0, el.closest('aside') && state.side.width < 230 ? 2 : 4);
  const look = [g.name, g.color, g.folded, g.count, state.lang, document.body.classList.contains('narrow'), ...shown.map((t) => [t.id, t.icon, t.host, t.color, t.sound])].join('|');
  el.folded = g.folded;
  if (el.look === look) return;
  el.look = look;
  el.className = ['group', ...['held', 'landing', 'target', 'naming'].filter((c) => el.classList.contains(c)), g.folded && 'folded', shown.some((t) => t.sound) && 'loud', !g.name && 'unnamed'].filter(Boolean).join(' ');
  el.dataset.tone = g.color;
  $('.name', el).textContent = g.name || say('Группа');
  $('small', el).textContent = g.folded && !document.body.classList.contains('narrow') ? (g.count > shown.length ? '+' + (g.count - shown.length) : '') : g.count;
  $('.faces', el).replaceChildren(...shown.map((t) => {
    const face = document.createElement('i');
    html(face, '<span class="pic"><i class="dot"></i><b aria-hidden="true"></b><img alt=""></span>');
    face.className = t.sound ? 'loud' : '';
    face.style.setProperty('--dot', colorOf(t) || '#5b7a86');
    drawPic(face, t);
    return face;
  }));
  label($('.tone', el), say('Имя и цвет'));
  label($('.open', el), (g.name || say('Группа')) + ', ' + say('Вкладок: {n}', { n: g.count }) + ': ' + say(g.folded ? 'Развернуть группу' : 'Свернуть группу'));
  $('.open', el).setAttribute('aria-expanded', String(!g.folded));
}
// The common ground of a group: one piece under its head and all its tabs. It grows and moves with them.
function pockets(list, how) {
  if (!list.offsetWidth) return; // not seen: nothing to measure
  const own = (list.pockets ||= new Map()), top = list.classList.contains('tabs-top'), thin = !top && !!list.closest('aside') && document.body.classList.contains('narrow'), runs = new Map();
  for (const el of inList(list)) { const id = el.dataset.group || el.dataset.in; if (!id) continue; const run = runs.get(id) || []; run.push(el); runs.set(id, run); }
  const by = (el) => { const [x, y] = el.style.translate.split(' '); return how === 'carry' ? [parseFloat(x) || 0, parseFloat(y) || 0] : [0, 0]; };
  for (const [id, all] of runs) {
    let pocket = own.get(id);
    // A tab in the hand is not there any more, a whole group in the hand takes its ground along.
    const els = how === 'carry' && !all[0].classList.contains('held') ? all.filter((el) => !el.classList.contains('held')) : all, a = els[0], z = els.at(-1), [ax, ay] = by(a), [zx, zy] = by(z), more = a === z ? 0 : thin ? 3 : 4;
    const to = top ? { x: a.offsetLeft + ax, y: a.offsetTop - 3, w: z.offsetLeft + zx + z.offsetWidth + more - a.offsetLeft - ax, h: a.offsetHeight + 6 }
      : { x: a.offsetLeft - (thin ? 3 : 0), y: a.offsetTop + ay - (thin ? 3 : 0), w: a.offsetWidth + (thin ? 6 : 0), h: z.offsetTop + zy + z.offsetHeight + more - a.offsetTop - ay + (thin ? 3 : 0) };
    const fresh = !pocket;
    if (fresh) { pocket = Object.assign(document.createElement('i'), { className: 'pocket' }); own.set(id, pocket); }
    if (pocket.parentNode !== list) list.append(pocket);
    pocket.dataset.tone = all[0].dataset.tone;
    pocket.classList.toggle('held', all[0].classList.contains('held'));
    const { at } = pocket;
    if (at && ['x', 'y', 'w', 'h'].every((k) => Math.abs(at[k] - to[k]) < .5)) continue;
    const seen = at && !how && getComputedStyle(pocket), from = seen && { translate: seen.translate === 'none' ? '0px 0px' : seen.translate, width: seen.width, height: seen.height };
    pocket.going?.cancel();
    pocket.at = to;
    const goal = { translate: to.x + 'px ' + to.y + 'px', width: Math.max(0, to.w) + 'px', height: Math.max(0, to.h) + 'px' };
    Object.assign(pocket.style, goal);
    if (how) continue;
    if (fresh) { if (how !== 'still' && !list.newly) move(pocket, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); } else pocket.going = move(pocket, [from, goal], { duration: 420, easing: spring() });
  }
  for (const [id, pocket] of own) if (!runs.has(id)) {
    own.delete(id);
    const gone = move(pocket, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' });
    if (gone) gone.onfinish = () => pocket.remove(); else pocket.remove();
  }
}
const sortNow = () => send('sortTabs', Object.fromEntries(state.tabs.map((t) => [t.host, window.VelmSites?.find((s) => s.host === t.host.replace(/^([a-z]{2}|m)\./, ''))?.name]).filter(([, name]) => name).map(([host, name]) => [host, say(name)])));
window.velm.on('sort', () => sortNow());
window.velm.on('naming', (id) => {
  const el = [...document.querySelectorAll('.group')].find((x) => x.dataset.group === id && x.offsetWidth), g = state.groups.find((x) => x.id === id);
  if (!el || !g || el.classList.contains('naming')) return send('nameGroup', { group: id });
  const input = Object.assign(document.createElement('input'), { value: g.name, maxLength: 60, placeholder: say('Название группы'), spellcheck: false });
  input.setAttribute('aria-label', say('Название группы'));
  const done = (keep) => {
    if (!el.classList.contains('naming')) return;
    el.classList.remove('naming');
    input.remove();
    send('nameGroup', { group: id, name: keep ? input.value : undefined });
  };
  input.onkeydown = (event) => { if (event.isComposing) return; if (event.key === 'Enter') done(true); else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); done(false); } };
  input.onblur = () => done(true);
  el.classList.add('naming');
  $('.tone', el).after(input);
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  window.focus();
  input.focus();
  input.select();
});
// Under the head of its group.
function tuck(el, at, head) {
  const { offsetWidth: w, offsetHeight: h } = el, list = el.parentNode;
  if (still.matches || !w || !head) return el.remove();
  el.sliding?.cancel();
  delete el.dataset.id;
  el.inert = true;
  Object.assign(el.style, { position: 'absolute', left: at[0] + 'px', top: at[1] + 'px', width: w + 'px', height: h + 'px', margin: 0, zIndex: 0, pointerEvents: 'none' });
  list.append(el);
  move(el, [{ opacity: 1, translate: '0 0', scale: 1 }, { opacity: 0, translate: (head.offsetLeft - at[0]) + 'px ' + (head.offsetTop - at[1]) + 'px', scale: .92 }], { duration: 240, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = () => el.remove();
}
// The icon of a site on its way to the shelf, when the shelf is in sight.
function fly(el) {
  const to = part === 'main' && [...document.querySelectorAll('.pane.start .shelf')].find((x) => x.offsetWidth), pic = $('.pic', el);
  if (!to || still.matches || !pic) return;
  const a = pic.getBoundingClientRect(), b = to.getBoundingClientRect(), it = pic.cloneNode(true), x = b.x + b.width / 2 - 70 - a.x, y = b.y + 58 - a.y;
  it.classList.add('flying');
  Object.assign(it.style, { left: a.x + 'px', top: a.y + 'px' });
  it.style.setProperty('--dot', el.style.getPropertyValue('--dot'));
  document.body.append(it);
  move(it, [{ translate: '0 0', scale: 1 }, { translate: x * .5 + 'px ' + (y * .5 - 46) + 'px', scale: 1.5, offset: .5 }, { translate: x + 'px ' + y + 'px', scale: 1 }], { duration: 520, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'forwards' }).onfinish = () => it.remove();
}

window.velm.on('flies', (id) => { const el = [...document.querySelectorAll('.tab[data-id="' + id + '"]')].find((x) => x.offsetWidth); if (el) fly(el); });

function drawTabs(list, top = false) {
  // What stands in the list: the head of a group, then its tabs. Of a folded group only the head, and the tab in front if it is there.
  const strip = [], groups = new Map(state.groups.map((g) => [g.id, g]));
  let last = null;
  for (const t of state.tabs) {
    if (t.choosing) continue;
    const g = groups.get(t.group);
    if (g && g !== last) strip.push({ key: 'g' + g.id, g });
    last = g;
    if (!g?.folded || t.id === state.active) strip.push({ key: 't' + t.id, t, g });
  }
  carry(list, top);
  if (top) roll(list); else brink(list);
  const anew = !list.ids;
  if (held?.on && held.list === list && held.ids !== strip.map((i) => i.key + (i.t && i.g ? '@' + i.g.id : '')).join()) list.dropCarried(); // tabs came or went meanwhile
  const tabs = () => inList(list), keyed = (el) => (el.dataset.group ? 'g' + el.dataset.group : 't' + el.dataset.id);
  const known = new Map(tabs().map((el) => [keyed(el), el])), heads = new Map(tabs().filter((el) => el.dataset.group).map((el) => [el.dataset.group, el])), turned = new Set();
  const ids = strip.map((i) => i.key + (i.t && i.g ? '@' + i.g.id : '')).join();
  const tail = list.nextElementSibling; // "New" goes along with the tabs
  const carried = list.ids !== ids && list.rest?.(), { gone } = list;
  // At the top the chosen tab is wider than its narrow neighbours, so they move when another one is chosen.
  const chosen = top && list.ids === ids && list.dataset.on !== String(state.active), last_ = chosen && $('.tab.on', list);
  const before = carried || (list.ids && (chosen || list.ids !== ids) && list.offsetWidth ? places([...known.values(), tail]) : null);
  list.classList.toggle('lone', strip.length === 1 && !strip[0].t?.url);
  list.ids = ids;
  let front = null;
  strip.forEach(({ key, t, g }, i) => {
    let el = known.get(key);
    if (!t) {
      el ||= groupHead(g);
      known.delete(key);
      if (list.children[i] !== el) list.insertBefore(el, list.children[i] || null);
      if (el.look && el.folded !== g.folded) turned.add(g.id);
      el.dataset.tone = g.color;
      return drawHead(el, g);
    }
    if (!el) {
      el = document.createElement('div');
      el.dataset.id = t.id;
      html(el, '<button class="open"><svg class="bare"><use href="#unlock"/></svg><span class="pic"><i class="dot"></i><b aria-hidden="true"></b><img alt=""><svg class="petals" viewBox="0 0 20 20"><path d="M2 3c5 1 7 6 8 14C5 15 2 10 2 3Z"/><path d="M18 3c-1 6-3 10-6.5 13C11.5 10 13 5 18 3Z" opacity=".5"/></svg><svg class="tune"><use/></svg></span><span class="name"></span></button><svg class="pin"><use href="#pin"/></svg><svg class="moon" role="img"><use href="#moon"/></svg><button class="aside"><svg><use href="#later"/></svg></button>' + (top ? '<button class="mark"><svg><use href="#star"/></svg></button>' : '') + '<button class="shut"><svg><use href="#x"/></svg></button>');
      if (top) $('.mark', el).onclick = () => send('star');
      $('.open', el).onclick = (event) => (event.ctrlKey || event.shiftKey ? send('chooseTab', { id: t.id, range: event.shiftKey }) : top && state.active === t.id && !state.tabs.some((x) => x.picked) ? send('address') : send('pick', t.id));
      $('.shut', el).onclick = () => send('close', t.id);
      $('.aside', el).onclick = () => { const r = $('.aside', el).getBoundingClientRect(); send('laterAsk', { id: t.id, x: window.mozInnerScreenX + r.left, y: window.mozInnerScreenY + r.bottom + 4 }); };
      el.onauxclick = (event) => { if (event.button === 1) send('close', t.id); };
      el.oncontextmenu = (event) => { event.preventDefault(); send('tabMenu', { id: t.id, x: event.screenX, y: event.screenY }); };
    }
    known.delete(key);
    el.dataset.in = g?.id || '';
    const on = t.id === state.active;
    if (list.children[i] !== el) list.insertBefore(el, list.children[i] || null);
    if (on && list.dataset.on !== String(t.id)) front = el;
    const look = [on, state.panes.includes(t.id), t.asleep, t.loading, t.url, t.title, t.host, t.color, t.theme, t.icon, t.sound, t.muted, t.pinned, t.picked, t.login, g?.id, g?.color, state.lang, top && on && state.trust].join('|');
    if (el.look === look) return;
    el.look = look;
    el.className = ['tab', ...['held', 'away', 'landing', 'along', 'target'].filter((c) => el.classList.contains(c)), on && 'on', t.picked && 'picked', !on && state.panes.includes(t.id) && 'pane-on', t.asleep && 'asleep', t.loading && 'loading', t.sound && 'loud', t.muted && 'hushed', t.pinned && 'pinned', !t.url && 'start', g && 'in', top && on && state.trust === 'open' && 'unsafe', /^http/.test(t.url) && !t.pinned && !state.private && !state.single && 'puts'].filter(Boolean).join(' ');
    el.style.setProperty('--dot', colorOf(t) || '#5b7a86');
    if (g) el.dataset.tone = g.color; else delete el.dataset.tone;
    drawPic(el, t);
    $('.tune use', el).setAttribute('href', t.muted ? '#hush' : '#note');
    $('.name', el).textContent = top && on && t.host ? t.host : nameOf(t);
    $('.open', el).title = nameOf(t);
    let sign = $('.login', el);
    if (t.login && !sign) { sign = Object.assign(document.createElement('i'), { className: 'login' }); $('.name', el).after(sign); }
    if (sign) { sign.hidden = !t.login; sign.textContent = t.login || ''; label(sign, t.login ? say('Вход {n}', { n: t.login }) : ''); }
    $('.moon', el).setAttribute('aria-label', say('Спит'));
    $('.shut', el).setAttribute('aria-label', say('Закрыть вкладку'));
    label($('.aside', el), say('Отложить на потом'));
    $('.open', el).setAttribute('aria-current', on ? 'page' : 'false');
  });
  // A tab carried away is already out of the list. The tabs of a group go under its head and come out of it.
  known.forEach((el) => {
    const head = heads.get(el.dataset.in);
    if (el === gone || anew) return el.remove();
    delete el.dataset.group;
    if (turned.has(el.dataset.in) && before?.has(el)) tuck(el, before.get(el), head); else burst(el, before?.get(el));
  });
  // The ground of a group needs a little room after its last tab.
  const now = tabs();
  now.forEach((el, i) => el.classList.toggle('last-in', !!el.dataset.in && now[i + 1]?.dataset.in !== el.dataset.in));
  // Only now all the tabs have their widths.
  if (front) {
    if (top) list.show?.(front, !!list.dataset.on); else front.scrollIntoView({ block: 'nearest' });
    list.dataset.on = front.dataset.id;
    if (chosen && last_ && front.offsetWidth !== last_.offsetWidth) move($('.name', front), [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }
  if (before) {
    const fresh = tabs().filter((el) => turned.has(el.dataset.in) && !before.has(el));
    for (const el of fresh) { before.set(el, before.get(heads.get(el.dataset.in))); move(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }); }
    shift(before, [...tabs(), tail]);
  }
  flow(list, tabs().find((el) => Number(el.dataset.id) === state.active));
  list.newly = anew;
  pockets(list, anew ? 'still' : undefined);
  list.ends?.();
  const sort = list.closest('aside') && $('.sort-side', list.parentNode);
  if (sort) { sort.onclick ||= sortNow; sort.hidden = !state.sorts; }
}

// At the side: what is above and below melts at the edge, and how many are below is said beside "New".
function brink(list) {
  const button = list.closest('aside') && $('.below', list.parentNode);
  if (list.ends || !button) return;
  const near = (el) => el.offsetTop + el.offsetHeight / 2 > list.scrollTop + list.clientHeight - 20;
  list.ends = () => {
    const most = list.scrollHeight - list.clientHeight, more = list.scrollTop < most - 2, n = more ? inList(list).filter((el) => el.dataset.id && near(el)).length : 0;
    list.classList.toggle('up', list.scrollTop > 2);
    list.classList.toggle('down', more);
    button.hidden = !n;
    if (!n) return;
    $('span', button).textContent = n;
    label(button, say('Ниже ещё вкладки: {n}', { n }));
    button.style.top = list.nextElementSibling.offsetTop + 6 + 'px';
  };
  button.onclick = () => list.scrollBy({ top: list.clientHeight - 80, behavior: still.matches ? 'instant' : 'smooth' });
  list.addEventListener('scroll', list.ends, { passive: true });
  new ResizeObserver(() => { list.ends(); }).observe(list);
}

// Tabs at the top get narrower down to their icons. When even those do not fit, the rest are reached with the wheel, and the chosen one comes into view by itself.
function roll(list) {
  if (list.roll) return;
  list.roll = true;
  let goal = null, still_ = 0;
  const go = (left, smooth = true) => {
    goal = Math.max(0, Math.min(list.scrollWidth - list.clientWidth, left));
    clearTimeout(still_);
    still_ = setTimeout(() => { goal = null; }, 400);
    list.scrollTo({ left: goal, behavior: smooth && !still.matches ? 'smooth' : 'instant' });
  };
  const ends = () => {
    const most = list.scrollWidth - list.clientWidth;
    list.classList.toggle('before', list.scrollLeft > 2);
    list.classList.toggle('after', list.scrollLeft < most - 2);
  };
  list.show = (el, smooth) => {
    const room = 28, { offsetLeft: x, offsetWidth: w } = el, now = goal ?? list.scrollLeft, end = list.clientWidth;
    if (x - room < now) go(x - room, smooth); else if (x + w + room > now + end) go(x + w + room - end, smooth);
  };
  list.addEventListener('wheel', (event) => {
    if (event.ctrlKey || list.scrollWidth <= list.clientWidth) return;
    event.preventDefault();
    const by = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    go((goal ?? list.scrollLeft) + (event.deltaMode === 1 ? by * 40 : event.deltaMode === 2 ? by * list.clientWidth : by), event.deltaMode !== 0 || Math.abs(by) > 30);
  }, { passive: false });
  list.addEventListener('scroll', ends, { passive: true });
  new ResizeObserver(() => { const on = $('.tab.on', list); if (on) list.show(on, goal !== null); ends(); }).observe(list);
  list.ends = ends;
}

// ---- two screens
// The new screen is a bubble at the edge of the window: it grows, and its side pushes the page. The page is thrown a little further and comes back.
const GAP = 8, SEAM_MOST = .78;
const panesNow = () => [...$('#panes').children].filter((el) => el.matches('.pane:not(.ghost)'));
let pairing = null, finishPair = null, lure = null, cardAt = null;
window.velm.on('pairing', (how) => { pairing = how; });
const inset = (t, r, b, l, round) => 'inset(' + [t, r, b, l].map((v) => Math.max(0, v).toFixed(1) + 'px').join(' ') + ' round ' + round.toFixed(1) + 'px)';
// What is seen of a screen of size w × h which has grown to the part p from its outer side.
function bubble(p, w, h, right) {
  const seen = w * p, high = h * (1 - (1 - p) ** 2.4), round = 14 + Math.max(0, Math.min(seen, high) / 2 - 14) * (1 - p) ** 1.2, top = (h - high) / 2;
  return { seen, clip: inset(top, right ? 0 : w - seen, top, right ? w - seen : 0, round) };
}
// The page that stays: this much of it is taken away. From the left it is pushed aside whole, so its lines begin where they are going to begin.
const rest = (taken, right) => ({ clip: inset(0, taken, 0, 0, 14), shift: right ? 'none' : 'translateX(' + taken.toFixed(1) + 'px)' });
function cutPane(el, W, taken, right) { Object.assign(el.style, { flex: 'none', width: W - taken + 'px', marginLeft: right ? '' : 'auto' }); }
function standPane(el, x, w) { Object.assign(el.style, { position: 'absolute', top: 0, bottom: 0, left: x + 'px', width: w + 'px' }); }
const freePane = (el) => { for (const name of ['position', 'top', 'bottom', 'left', 'width', 'flex', 'marginLeft', 'clipPath', 'opacity']) el.style[name] = ''; };

function growPair(el, keep, id, stays, from) {
  const box = $('#panes'), { width: W, height: H } = box.getBoundingClientRect(), left = (W - GAP) * state.seam, right = panesNow().indexOf(el) === 1, w = right ? W - GAP - left : left, site = !el.classList.contains('start'), way = curve('--spring');
  let soft = false, settled = false;
  standPane(el, right ? left + GAP : 0, w);
  if (site) iconIn(el, id);
  finishPair = () => { finishPair = null; box.playing = null; iconOut(el); [el, keep].forEach(freePane); send('seam', { done: true }); tellField(); };
  play(box, 660, (k) => {
    const s = way(k), p = Math.min(1, from + (1 - from) * s), { seen, clip } = bubble(p, w, H, right), taken = seen + GAP * Math.min(1, p * 10) + Math.max(0, s - 1) * Math.min(w, 420) * .5;
    el.style.clipPath = clip;
    cutPane(keep, W, taken, right);
    // In the middle of the way the page melts, and as soon as the bubble has reached its size it is laid out anew: by the end of the movement it is usually ready.
    const melt = !soft && k > .2, settle = soft && !settled && k > .41;
    soft ||= melt;
    settled ||= settle;
    send('seam', { pages: [{ id: stays, ...rest(settled ? taken - w - GAP : taken, right) }], soft: melt || undefined, settle });
    if (site) send('seam', { pages: [{ id, clip }] });
  }, () => finishPair?.());
}
function shrinkPair(ghost, keep, stays, right) {
  const box = $('#panes'), { width: W, height: H } = box.getBoundingClientRect(), left = (W - GAP) * ghost.seam, w = right ? W - GAP - left : left, way = curve('--settle');
  standPane(ghost, right ? left + GAP : 0, w);
  finishPair = () => { finishPair = null; box.playing = null; ghost.remove(); freePane(keep); send('seam', { done: true }); tellField(); };
  play(box, 460, (k) => {
    const p = Math.max(0, 1 - way(k)), { seen, clip } = bubble(p, w, H, right), taken = seen + GAP * Math.min(1, p * 10);
    ghost.style.clipPath = clip;
    ghost.style.opacity = Math.min(1, p * 3);
    cutPane(keep, W, taken, right);
    send('seam', { pages: [{ id: stays, ...rest(taken, right) }] });
  }, () => finishPair?.());
}
// The chosen tab opens out of its card.
function openCard(el, ghost, id) {
  const r = el.getBoundingClientRect(), from = cardAt?.id === id ? cardAt : { x: r.x + r.width * .3, y: r.y + r.height * .4, width: r.width * .4, height: r.height * .2 }, way = curve('--settle'), box = $('#panes');
  cardAt = null;
  standPane(ghost, r.x - box.getBoundingClientRect().x, r.width);
  iconIn(el, id);
  finishPair = () => { finishPair = null; box.playing = null; ghost.remove(); iconOut(el); freePane(el); send('seam', { done: true }); };
  play(box, 480, (k) => {
    const left = 1 - Math.min(1, way(k)), clip = inset((from.y - r.y) * left, (r.right - from.x - from.width) * left, (r.bottom - from.y - from.height) * left, (from.x - r.x) * left, 14);
    el.style.clipPath = clip;
    ghost.style.opacity = Math.max(0, 1 - k * 2.2);
    send('seam', { pages: [{ id, clip }] });
  }, () => finishPair?.());
}
// A bubble with the icon of the site: what is coming, or what has gone.
function showIcon(el, t) {
  el.classList.add('lure');
  html(el, '<span class="pic"><i class="dot"></i><b aria-hidden="true"></b><img alt=""><svg class="petals" viewBox="0 0 20 20"><path d="M2 3c5 1 7 6 8 14C5 15 2 10 2 3Z"/><path d="M18 3c-1 6-3 10-6.5 13C11.5 10 13 5 18 3Z" opacity=".5"/></svg><svg class="tune"><use href="#note"/></svg></span>');
  el.style.setProperty('--dot', colorOf(t) || '#5b7a86');
  drawPic(el, t);
}
// Under a page which is not drawn yet.
const iconIn = (el, id) => { const t = state.tabs.find((x) => x.id === id); if (t && el.classList.contains('site')) showIcon(el, t); };
const iconOut = (el) => { if (el.classList.contains('lure')) { el.classList.remove('lure'); el.replaceChildren(); } };
// A tab carried to the side of the page: the bubble looks out and shows where it is going to be.
function lureTo(side, t) {
  const box = $('#panes'), [keep] = panesNow();
  if (side === null ? !lure : lure?.side === side) return;
  if (side !== null && lure) { lure.el.remove(); lure = null; }
  if (side !== null) {
    finishPair?.();
    const el = document.createElement('section');
    el.className = 'pane ghost';
    showIcon(el, t);
    box.append(el);
    lure = { side, el, p: 0, stays: state.active };
  }
  const it = lure, from = it.p, goal = side === null ? 0 : .2, { width: W, height: H } = box.getBoundingClientRect(), right = it.side === 1, w = (W - GAP) / 2, way = curve(side === null ? '--settle' : '--spring');
  standPane(it.el, right ? W - w : 0, w);
  it.el.style.justifyContent = 'center';
  $('.pic', it.el).style.translate = (right ? 1 : -1) * w * .4 + 'px 0';
  play(box, side === null ? 300 : 460, (k) => {
    const p = it.p = Math.max(0, from + (goal - from) * way(k)), { seen, clip } = bubble(p, w, H, right), taken = p ? seen + GAP * Math.min(1, p * 10) : 0;
    it.el.style.clipPath = clip;
    cutPane(keep, W, taken, right);
    send('seam', { pages: [{ id: it.stays, ...rest(taken, right) }] });
  }, () => { if (side === null) dropLure(true); });
}
function dropLure(done) {
  if (!lure) return 0;
  const { el, p } = lure;
  lure = null;
  el.remove();
  $('#panes').playing = null;
  panesNow().forEach(freePane);
  if (done) send('seam', { done: true });
  return p;
}
// What came and what went is known only when it was done on purpose; switching between tabs moves nothing.
function arrangePair(box) {
  const how = pairing, list = panesNow(), was = box.ids || [], ids = state.panes;
  pairing = null;
  box.ids = ids;
  if (!how) return null;
  const from = dropLure(false);
  finishPair?.();
  const make = () => { const el = document.createElement('section'); el.className = 'pane'; return el; };
  if (how.swap && list.length === 2 && ids.length === 2) {
    const at = list.map((el) => el.getBoundingClientRect().x);
    list[0].before(list[1]);
    return () => list.forEach((el, i) => move(el, [{ translate: at[i] - el.getBoundingClientRect().x + 'px 0' }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.3,.9,.3,1)' }));
  }
  if (how.open && was.length === 1 && ids.length === 2) {
    const i = ids.indexOf(how.open), el = make(), [keep] = list;
    if (i) keep.after(el); else keep.before(el);
    return () => growPair(el, keep, how.open, ids[1 - i], from);
  }
  if (how.close && was.length === 2 && ids.length === 1) {
    const i = was.indexOf(how.close), ghost = list[i], keep = list[1 - i];
    ghost.classList.add('ghost');
    ghost.seam = box.seam;
    const gone = state.tabs.find((t) => t.id === how.close);
    if (gone?.url) showIcon(ghost, gone); else if (ghost.classList.contains('site')) ghost.replaceChildren();
    box.append(ghost);
    return () => shrinkPair(ghost, keep, ids[0], i === 1);
  }
  if (how.join && ids.length === 2 && was.length === 2) {
    const i = ids.indexOf(how.join), ghost = list[i], el = make();
    ghost.before(el);
    ghost.classList.add('ghost');
    ghost.style.position = 'absolute';
    box.append(ghost);
    return () => openCard(el, ghost, how.join);
  }
  return () => send('seam', { done: true });
}
function drawChoice(el) {
  const list = $('.choice', el), tabs = state.choice.map((id) => state.tabs.find((t) => t.id === id)).filter(Boolean), known = new Map([...list.children].map((c) => [Number(c.dataset.id), c]));
  el.classList.toggle('alone', !tabs.length);
  if (list.ids !== state.choice.join()) { list.ids = state.choice.join(); [...known].forEach(([id, c]) => { if (!state.choice.includes(id)) c.remove(); }); }
  tabs.forEach((t, i) => {
    let card = known.get(t.id);
    if (!card) {
      card = document.createElement('button');
      card.dataset.id = t.id;
      html(card, '<span class="pic"><i class="dot"></i><b aria-hidden="true"></b><img alt=""><svg class="petals" viewBox="0 0 20 20"><path d="M2 3c5 1 7 6 8 14C5 15 2 10 2 3Z"/><path d="M18 3c-1 6-3 10-6.5 13C11.5 10 13 5 18 3Z" opacity=".5"/></svg><svg class="tune"><use href="#note"/></svg></span>' + '<span class="name"></span><small></small>');
      card.style.setProperty('--i', Math.min(i, 8));
      card.onclick = () => { const { x, y, width, height } = card.getBoundingClientRect(); cardAt = { id: t.id, x, y, width, height }; send('join', t.id); };
    }
    if (list.children[i] !== card) list.insertBefore(card, list.children[i] || null);
    const look = [t.title, t.host, t.icon, t.color, t.theme, t.asleep, t.sound].join('|');
    if (card.look === look) return;
    card.look = look;
    card.className = ['tab', t.asleep && 'asleep', t.sound && 'loud'].filter(Boolean).join(' ');
    card.style.setProperty('--dot', colorOf(t) || '#5b7a86');
    drawPic(card, t);
    $('.name', card).textContent = nameOf(t);
    $('small', card).textContent = /^http/.test(t.url) ? t.host : '';
  });
}

function drawPanes() {
  const box = $('#panes'), begin = arrangePair(box);
  box.classList.toggle('two', state.panes.length > 1);
  if (!box.pulled) box.style.setProperty('--seam', box.seam = state.seam);
  state.panes.forEach((id, i) => {
    const t = state.tabs.find((x) => x.id === id);
    if (!t) return;
    const kind = t.error ? 'error' : t.url ? 'site' : 'start', choice = kind === 'start' && t.choosing && !!state.choice;
    const key = [state.lang, id, kind, choice, t.error?.code, t.url, kind === 'start' && JSON.stringify(state.marks)].join('|');
    let el = panesNow()[i];
    if (!el) { el = document.createElement('section'); const last = panesNow().at(-1); el.className = 'pane'; if (last) last.after(el); else box.prepend(el); }
    if (choice && el.dataset.key === key) drawChoice(el);
    el.classList.toggle('asking', state.popup === 'palette' && id === state.active);
    if (el.dataset.key === key) return;
    const again = kind === 'start' && !choice && el.classList.contains('start') && !el.classList.contains('choosing'); // from one new tab to another the page stays as it is
    el.dataset.key = key;
    el.className = 'pane ' + kind + (choice ? ' choosing' : '') + (again ? ' again' : '') + (state.popup === 'palette' && id === state.active ? ' asking' : '');
    el.replaceChildren();
    el.onmousedown = () => { if (state.active !== id) send('pick-pane', id); };
    if (kind === 'site') return;
    el.append(localized(document.getElementById('t-' + (choice ? 'choice' : kind)).content.cloneNode(true)));
    if (choice) {
      $('.mic', el).onclick = () => { send('pick-pane', id); send('voice'); };
      $('.search', el).onclick = () => { send('pick-pane', id); send('address'); };
      drawChoice(el);
    } else if (kind === 'start') {
      $('.mic', el).onclick = () => { send('pick', id); send('voice'); };
      $('.search', el).onclick = () => { send('pick', id); send('address'); };
      $('.marks', el).append(...state.marks.map((m) => {
        const button = document.createElement('button'), dot = document.createElement('i'), name = document.createElement('span');
        dot.className = 'dot';
        dot.style.setProperty('--dot', vivid(m.color) ? m.color : '#5b7a86');
        name.textContent = m.title || m.url;
        button.title = m.url;
        button.append(dot, name);
        button.onclick = (event) => { send('pick', id); send('visit', { url: m.url, fresh: event.ctrlKey }); };
        return button;
      }));
    } else {
      $('h2', el).textContent = t.error.description === 'crashed' ? say('Страница перестала работать') : say('Сайт не открылся');
      $('p', el).textContent = explain(t);
      $('.retry', el).onclick = () => { send('pick', id); send('reload'); };
    }
  });
  panesNow().slice(state.panes.length).forEach((el) => el.remove());
  begin?.();
  drawShelf();
  const field = document.querySelector('.pane.start:not(.choosing) .ask');
  window.VelmPet.tell(state, field, field && state.panes[panesNow().indexOf(field.closest('.pane'))]);
  tellField();
}

// ---- the shelf "Later" on the new tab: what is on it comes from velm.js, with the icons, only when it has changed
let shelf = { items: [], total: 0 }, shelfAt = 0;
window.velm.on('shelf', (next) => { shelf = next; if (state) drawShelf(); });
const ago = (time) => {
  const min = Math.round((Date.now() - time) / 60000), as = (n, unit) => new Intl.RelativeTimeFormat(state.lang, { numeric: 'auto' }).format(-n, unit);
  return min < 1 ? say('только что') : min < 60 ? as(min, 'minute') : min < 1440 ? as(Math.round(min / 60), 'hour') : as(Math.round(min / 1440), 'day');
};
// One in front of another under the search; under the cursor they come out of the stack. The front one stays where it is, so that it can be pressed at once.
const SLOTS = [[0, 0], [1, 0], [-1, 0]], UNDER = { 1: [0], 2: [-.5, .5], 3: [-1, 0, 1] };
const slotOf = (i, n) => SLOTS[i] || [UNDER[n - 3][i - 3], 1];
const atTime = (time) => new Date(time).toLocaleString(state.lang, { hour: 'numeric', minute: '2-digit', ...(time - Date.now() > 12 * 36e5 && { weekday: 'short' }) });
function stack(cards) {
  if (cards.ready) return;
  cards.ready = true;
  let clock = 0, hand = null;
  const open = (on, ms) => { clearTimeout(clock); clock = setTimeout(() => cards.classList.toggle('open', on || !!hand || !!cards.querySelector(':focus-visible')), ms); };
  cards.onpointerenter = () => open(true, 40);
  cards.onpointerleave = () => open(false, 240);
  cards.addEventListener('focusin', () => { if (cards.querySelector(':focus-visible')) open(true, 0); });
  cards.addEventListener('focusout', () => open(cards.matches(':hover'), 60));
  const end = (event) => {
    const h = hand;
    hand = null;
    if (!h?.on) return;
    const { el } = h, r = el.getBoundingClientRect(), near = [...cards.children].filter((x) => x !== el && x.dataset.key !== '+' && !x.inert && x.offsetWidth).find((x) => { const b = x.getBoundingClientRect(); return Math.abs(b.x - r.x) < b.width * .5 && Math.abs(b.y - r.y) < b.height * .6; });
    const from = el.style.translate;
    el.style.translate = '';
    el.classList.remove('held');
    move(el, [{ translate: from }, { translate: '0 0' }], { duration: 420, easing: spring() });
    if (event.type === 'pointerup') {
      const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
      el.addEventListener('click', stop, { capture: true });
      setTimeout(() => el.removeEventListener('click', stop, { capture: true }), 60);
      if (near) send('swapLater', { a: el.dataset.key, b: near.dataset.key });
    }
    open(cards.matches(':hover'), 240);
  };
  cards.addEventListener('pointerdown', (event) => { const el = event.target.closest('.put'); if (!event.button && el && el.dataset.key !== '+' && cards.classList.contains('open') && !event.target.closest('.shut')) hand = { el, x: event.clientX, y: event.clientY }; });
  cards.addEventListener('pointermove', (event) => {
    const h = hand;
    if (!h) return;
    if (!(event.buttons & 1)) return end(event);
    const x = event.clientX - h.x, y = event.clientY - h.y;
    if (!h.on) { if (Math.hypot(x, y) < 6) return; h.on = true; h.el.classList.add('held'); try { h.el.setPointerCapture(event.pointerId); } catch { /* the button is already up */ } }
    h.el.style.translate = x + 'px ' + y + 'px';
  });
  cards.addEventListener('pointerup', end);
  cards.addEventListener('pointercancel', end);
  addEventListener('keydown', (event) => { if (event.key === 'Escape' && hand?.on) end(event); }, true);
}
function drawShelf() {
  const box = document.querySelector('.pane.start:not(.choosing) .shelf');
  if (!box) return;
  if (state.shelf && shelfAt !== state.shelf) { shelfAt = state.shelf; send('shelf'); }
  const shown = shelf.total > 6 ? shelf.items.slice(0, 5) : shelf.items, cards = $('.puts-on', box), key = JSON.stringify([shown, shelf.total, state.lang]);
  document.body.classList.toggle('no-shelf', !state.shelfOn);
  if (state.private || cards.key === key) return;
  stack(cards);
  const seen = cards.key !== undefined && !!cards.offsetWidth, known = new Map([...cards.children].filter((el) => !el.inert).map((el) => [el.dataset.key, el]));
  cards.key = key;
  box.hidden = !shelf.total;
  $('small', box).textContent = shelf.total;
  const face = new Map(shelf.items.filter((i) => i.face !== undefined).map((i) => [i.site, i.face]));
  const now = shown.map((item) => {
    let el = known.get(item.url);
    known.delete(item.url);
    if (!el) {
      el = document.createElement('div');
      el.className = 'put';
      el.dataset.key = item.url;
      html(el, '<button class="take"><span class="name"></span><small></small></button><button class="shut"><svg><use href="#x"/></svg></button>');
      $('.take', el).prepend(item.group ? signOfGroup(item.tone) : signOf(item, face.get(item.site)));
      if (!item.group) $('.take', el).title = item.url;
      $('.take', el).onclick = (event) => send('takeLater', { url: item.url, fresh: event.ctrlKey });
      $('.take', el).onauxclick = (event) => { if (event.button === 1) send('takeLater', { url: item.url, fresh: true }); };
      $('.shut', el).onclick = () => send('dropLater', item.url);
      el.oncontextmenu = (event) => { event.preventDefault(); send('laterMenu', { url: item.url, x: event.screenX, y: event.screenY }); };
    }
    $('.name', el).textContent = item.title || (item.group ? say('Группа') : item.host);
    $('small', el).textContent = item.told ? say('Пора') : item.due ? say('Напомню: {when}', { when: atTime(item.due) }) : item.group ? say('Вкладок: {n}', { n: item.count }) : ago(item.time);
    el.classList.toggle('due', !!item.told);
    label($('.shut', el), say('Убрать с полки'));
    return el;
  });
  if (shelf.total > shown.length) {
    const more = known.get('+') || Object.assign(document.createElement('button'), { className: 'put rest-of', onclick: () => send('popup', 'library:later') });
    known.delete('+');
    more.dataset.key = '+';
    more.textContent = say('Ещё {n}', { n: shelf.total - shown.length });
    now.push(more);
  }
  known.forEach((el) => {
    el.inert = true;
    const gone = seen && move(el, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: .8 }], { duration: 200, easing: 'ease-out', fill: 'forwards' });
    if (gone) gone.onfinish = () => el.remove(); else el.remove();
  });
  cards.classList.toggle('single', now.length === 1);
  now.forEach((el, i) => {
    const fresh = !el.parentNode, [d, row] = slotOf(i, now.length);
    if (cards.children[i] !== el) cards.insertBefore(el, cards.children[i] || null);
    for (const [name, value] of [['--n', i], ['--d', d], ['--r', row]]) el.style.setProperty(name, value);
    if (fresh && seen) move(el, [{ opacity: 0, scale: .8 }, { opacity: 1, scale: 1 }], { duration: 420, easing: spring() });
  });
}

// The search opens exactly where the field of the new tab is.
let toldField = '';
function tellField() {
  const el = state && !finishPair && panesNow()[state.panes.indexOf(state.active)]?.querySelector('.search');
  const r = el ? el.getBoundingClientRect() : null; // while the screens are moving "el" is false
  const rect = r ? { x: r.x, y: r.y, width: r.width } : null;
  if (JSON.stringify(rect) === toldField) return;
  toldField = JSON.stringify(rect);
  send('field', rect);
}
if (part === 'main') {
  // The edge between two screens. While it moves the pages are soft and only cut or stretched, as with the edge of the tabs.
  const seam = $('.seam'), box = $('#panes');
  let grip = null;
  const fit = (base, want, shift) => {
    const wide = want > base ? Math.ceil(want / base / .04) * .04 : 1; // in steps: a new scale is a new blur
    return { shift: 'translateX(' + shift.toFixed(1) + 'px) scaleX(' + wide + ')', clip: inset(0, base - want / wide, 0, 0, 14) };
  };
  const place = (x) => {
    const room = grip.W - GAP, half = room / 2;
    grip.x = Math.abs(x - half) < 10 ? half : Math.max(room * (1 - SEAM_MOST), Math.min(room * SEAM_MOST, x)); // the middle holds it a little
    box.style.setProperty('--seam', box.seam = grip.x / room);
    const [a, b] = state.panes;
    send('seam', { soft: true, pages: [{ id: a, ...fit(grip.from, grip.x, 0) }, { id: b, ...fit(room - grip.from, room - grip.x, grip.x - grip.from) }] });
  };
  seam.onpointerdown = (event) => {
    if (event.button || state.panes.length < 2 || finishPair) return;
    const W = box.getBoundingClientRect().width;
    grip = { W, from: (W - GAP) * state.seam, at: event.clientX };
    try { seam.setPointerCapture(event.pointerId); } catch { /* the button is already up */ }
  };
  const settleSeam = () => {
    const g = grip;
    grip = null;
    box.pulled = false;
    seam.classList.remove('on');
    if (g?.x !== undefined) send('seam', { done: true, share: g.x / (g.W - GAP) });
    tellField();
  };
  seam.onpointermove = (event) => {
    if (!grip) return;
    if (!(event.buttons & 1)) return settleSeam();
    if (!box.pulled && Math.abs(event.clientX - grip.at) < 3) return;
    box.pulled = true;
    seam.classList.add('on');
    place(grip.from + event.clientX - grip.at);
  };
  seam.onpointerup = seam.onpointercancel = () => { if (grip) settleSeam(); };
  seam.ondblclick = () => {
    if (state.panes.length < 2 || grip || Math.abs(state.seam - .5) < .002) return;
    const W = box.getBoundingClientRect().width, from = (W - GAP) * state.seam, way = curve('--settle');
    box.pulled = true;
    play(seam, 380, (k) => { grip = { W, from }; place(from + ((W - GAP) / 2 - from) * way(k)); }, settleSeam);
  };
  addEventListener('resize', () => finishPair?.());
  addEventListener('resize', tellField);
  // Tabs change their width with the window: the drop goes along at once, without a spring.
  addEventListener('resize', () => { if (state) crowd(); });
  addEventListener('resize', () => document.querySelectorAll('.tabs-side,.tabs-top').forEach((list) => {
    const on = $('.tab.on', list);
    if (on && !list.ends) return;
    if (on && list.matches('aside *')) on.scrollIntoView({ block: 'nearest' });
    if (list.drop) { list.drop.at = null; flow(list, on); }
    if (!list.classList.contains('carrying')) pockets(list, 'still');
  }));
  document.fonts.addEventListener('loadingdone', tellField);
}

function explain({ error, host }) {
  const { code } = error;
  if (error.description === 'crashed') return say('Обычно помогает открыть её заново.');
  if (code === -106) return say('Нет подключения к интернету.');
  if (code === -105 || code === -137) return say('Адрес {host} не найден. Проверьте, нет ли опечатки.', { host });
  if (code === -118 || code === -7) return say('{host} слишком долго не отвечает.', { host });
  if (code <= -200 && code > -300) return say('У {host} не в порядке сертификат. Соединение может быть небезопасным, поэтому Velm его не открыл.', { host });
  return say('{host} не отвечает. Код: {code}.', { host, code: error.description || code });
}

// ---- a picture of one's own instead of the usual background: sharp on the new tab, soft under the tabs

if (part === 'main') {
  let shown = [], turn = 0;
  window.velm.on('wall', async (wall) => {
    const mine = ++turn, urls = wall ? [wall.sharp, wall.soft].map((bytes) => URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }))) : [];
    try { await Promise.all(urls.map((src) => Object.assign(new Image(), { src }).decode())); } catch { wall = null; }
    if (mine !== turn) { urls.forEach((u) => URL.revokeObjectURL(u)); return; }
    const old = shown, { style, classList } = document.body;
    shown = urls;
    if (wall) { style.setProperty('--wall', 'url("' + urls[0] + '")'); style.setProperty('--wall-soft', 'url("' + urls[1] + '")'); }
    classList.toggle('wall', !!wall);
    classList.toggle('wall-dark', !!wall?.dark);
    setTimeout(() => old.forEach((u) => URL.revokeObjectURL(u)), 1000);
  });
}

// ---- colour of the glass

function rgbToHsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  if (!d) return [0, 0, l];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}

const vivid = (hex) => {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return false;
  const [, s, l] = rgbToHsl(hex);
  return s > 0.2 && l > 0.08 && l < 0.93;
};
const colorOf = (t) => [t.color, t.theme].find(vivid) || null;

// Hue and saturation. "auto" follows the site.
const ACCENTS = { mint: [156, 0.4], sea: [192, 0.42], sky: [214, 0.55], lavender: [262, 0.46], rose: [342, 0.5], peach: [20, 0.55], sand: [42, 0.48], graphite: [210, 0.05] };
const accentOf = (name) => (/^h\d+$/.test(name) ? [+name.slice(1), 0.5] : ACCENTS[name]); // "h188": any hue, from the strip in the settings
// The second colour of the gradient: a neighbour on the circle. From orange and yellow it goes back to the red, forward would be a muddy green.
const pairOf = (h) => { const at = (h % 360 + 360) % 360; return h + (at > 8 && at < 75 ? -38 : 48); };
const darkMedia = matchMedia('(prefers-color-scheme:dark)');
darkMedia.addEventListener('change', () => { if (state) tint(colorOf(state.tabs.find((t) => t.id === state.active) || {})); });

let hue = 192;

function tint(hex) {
  const own = accentOf(darkMedia.matches ? state.accentDark : state.accentLight);
  document.documentElement.classList.toggle('own', !!own);
  const [h, s] = own || (hex ? rgbToHsl(hex) : [192, 0.3]);
  hue += ((Math.round(h) - hue) % 360 + 540) % 360 - 180; // the short way round the circle
  document.documentElement.style.setProperty('--h', hue);
  if (part === 'main') window.VelmPet.color(h, s);
  else if (part === 'overlay') window.VelmSettings.colour(h, s);
  document.documentElement.style.setProperty('--s', Math.round(Math.min(s, 0.55) * 100) + '%');
  document.documentElement.classList.toggle('mixed', !!own);
  document.documentElement.style.setProperty('--h2', pairOf(hue));
  if (part === 'main') send('tint', { h: hue, s: Math.round(Math.min(s, 0.55) * 100) + '%', own: !!own });
}

if (part === 'main') {
  window.velm.on('favicon', ({ id, data }) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 24;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0, 24, 24);
      const pixels = context.getImageData(0, 0, 24, 24).data;
      const bins = new Map(); // the strongest hue wins; averaging would give mud
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] < 128) continue;
        const hex = '#' + [0, 1, 2].map((k) => pixels[i + k].toString(16).padStart(2, '0')).join('');
        if (!vivid(hex)) continue;
        const [h, s] = rgbToHsl(hex);
        const bin = bins.get(Math.round(h / 24) % 15) || [0, 0, 0, 0];
        [0, 1, 2].forEach((k) => { bin[k] += pixels[i + k] * s; });
        bin[3] += s;
        bins.set(Math.round(h / 24) % 15, bin);
      }
      const best = [...bins.values()].sort((a, b) => b[3] - a[3])[0];
      if (best) send('color', { id, color: '#' + [0, 1, 2].map((k) => Math.round(best[k] / best[3]).toString(16).padStart(2, '0')).join('') });
    };
    image.src = data;
  });
}

// ---- popups

let popup = null;
let drawServices = null, findTabs = () => {}, drawChords = () => {};

function drawOverlay(current) {
  document.querySelectorAll('[data-set]').forEach((b) => {
    const { set } = b.dataset, value = set === 'live' ? state.liveOn : set === 'narrow' ? state.side.narrow : state[set];
    b.setAttribute('aria-checked', String(b.dataset.value ? value === b.dataset.value : value));
  });
  if (state.starred && !document.body.classList.contains('starred')) move($('#star-button svg'), { scale: [1, 1.45, 1] }, { duration: 420, easing: spring() });
  document.body.classList.toggle('starred', state.starred);
  document.querySelectorAll('.seg').forEach((s) => flow(s, $('[aria-checked=true]', s)));
  drawPicks();
  $('#wall-off').hidden = !state.wall;
  $('#folder small').textContent = state.ownFolder ? state.folder.split('\\').findLast(Boolean) : say('Загрузки');
  $('#folder small').title = state.folder;
  $('#folder-off').hidden = !state.ownFolder;
  for (const el of document.querySelectorAll('kbd[data-key]')) el.textContent = keysOf(state.keys[el.dataset.key]).map((k) => say(k)).join(' ').replace('Shift', '⇧');
  for (const el of document.querySelectorAll('[data-shows]')) el.textContent = new Date(2000, 0, 1, state[el.dataset.shows]).toLocaleTimeString(state.lang, { hour: '2-digit', minute: '2-digit' });
  $('.only-time').hidden = state.theme !== 'time';
  drawChords();
  $('.only-side').hidden = state.layout !== 'side';
  window.VelmAddress.own = state.ownEngine;
  $('#engine span').textContent = window.VelmAddress.ENGINES[state.engine].name;
  $('#pick-own').firstChild.textContent = state.ownEngine?.name || say('Свой поиск');
  $('#pick-own').setAttribute('aria-checked', String(state.engine === 'own'));
  $('#short-words').textContent = window.VelmAddress.shortWords(state.lang).map((s) => s.word + ' — ' + (s.name === 'Wikipedia' ? say('Википедия') : s.name)).join(', ');
  $('#language span').textContent = state.language === 'auto' ? say('Как в системе') : window.VelmLang.LANGUAGES[state.language];
  window.VelmSettings.draw();
  drawSite();
  drawAddons();
  drawEqual();
  drawTranslate();
  document.querySelectorAll('.talk').forEach((b) => { b.hidden = !state.feedback; });
  document.body.classList.toggle('slim', state.layout === 'top' && innerWidth < 760);
  $('#star-button').hidden = $('.on-page').hidden = !current?.url || !!current.error;
  $('#star-button span').textContent = state.starred ? say('Убрать из закладок') : say('Добавить в закладки');
  $('#pip-button').hidden = !state.video;
  $('#read-button').hidden = !state.reading;
  $('#read-button span').textContent = say(state.reading === 'on' ? 'Обычная страница' : 'Режим чтения');
  $('#find-button').hidden = $('#snap-button').hidden = !current?.url || !!current.error;
  // Windows is asked only while the settings are open. Nothing is shown where Velm cannot be it (not installed).
  if (state.home !== null) for (const el of document.querySelectorAll('.home')) {
    el.classList.toggle('is', state.home);
    $('small', el).textContent = say(state.home ? 'Ссылки из других программ открываются здесь' : 'Windows откроет свои настройки, выберите в них Velm');
    el.hidden = false;
  }
  $('#split-text').textContent = state.panes.length > 1 ? say('Убрать второй экран') : say('Два экрана');
  if (popup?.kind === 'tabs') { drawTabs($('.tabs .tabs-side')); findTabs(); }
  drawServices();
  placePalette();
  const { model, ownVoice } = state;
  $('#own-voice').setAttribute('aria-checked', String(ownVoice || model.state === 'loading'));
  $('#own-voice small').textContent = ownVoice ? say('Ваш голос не уходит в интернет') : model.state === 'loading' ? say('Скачивается модель: {n}%', { n: Math.round(model.done * 100) })
    : model.state === 'asking' ? (model.size ? say('Нужно скачать {n} МБ. Нажмите ещё раз, чтобы начать.', { n: model.size }) : say('Узнаю размер модели…'))
    : model.state === 'failed' ? say('Не получилось скачать модель. Проверьте подключение к интернету.') : say('Сейчас слушает Windows. Для своего распознавания нужно скачать модель.');
  const { update } = state, step = update?.state;
  $('.news p').textContent = state.version;
  $('#version').textContent = step === 'loading' ? say('Скачивается новая версия: {n}%', { n: Math.round(update.done * 100) }) : step === 'ready' ? say('Новая версия готова: {n}', { n: update.version })
    : step === 'latest' ? say('У вас последняя версия: {n}', { n: state.version }) : step === 'failed' ? say('Не получилось обновить. Velm попробует позже.') : say('Версия {n}', { n: state.version });
  $('#renew-button').hidden = step !== 'ready';
  $('#renew-auto').hidden = !update;
  $('#renew-now').hidden = !update || step === 'loading';
  $('#renew-now').textContent = step === 'ready' ? say('Обновить и перезапустить') : say('Проверить обновления');
  const safe = state.shield && !state.spared;
  $('.guard .state').classList.toggle('off', !safe);
  $('.guard .state b').textContent = safe ? say('Вы под защитой') : state.shield ? say('Защита выключена на этом сайте') : say('Защита выключена');
  $('.guard .state small').textContent = state.site?.host || '';
  $('#switch-here').setAttribute('aria-checked', String(safe));
  $('#switch-here').onclick = () => send(state.shield ? 'shieldHere' : 'shield'); // switched off everywhere, it has to come back everywhere
  $('#guard-text').textContent = !state.shield || state.spared ? say('Реклама и трекеры разрешены.')
    : state.stopped ? say('На этой странице убрано: {n}', { n: state.stopped }) : say('Реклама и трекеры блокируются.');
}

// The extensions: a press opens the window of one, the dots and the right button its menu.
const REACH = { on: 'Работает на этой странице', click: 'Включится по нажатию', once: 'Разрешено до закрытия страницы', none: 'На этой странице не нужно', barred: 'Запрещено на этом сайте' };
// The extensions one keeps at hand.
function drawPins() {
  const box = $('.pins'), had = new Map([...box.children].map((el) => [el.dataset.id, el])), pins = state.pins || [];
  const list = pins.map((a) => {
    let el = had.get(a.id);
    if (!el) {
      el = document.createElement('button');
      html(el, '<img alt=""><svg><use href="#puzzle"/></svg><em></em>');
      el.className = 'ic pinned';
      el.dataset.id = a.id;
      $('img', el).onerror = () => el.classList.add('bare');
      el.onclick = () => { const r = el.getBoundingClientRect(); send('pinned', { id: a.id, right: innerWidth - r.right + r.width / 2 - 10 }); };
      el.oncontextmenu = (event) => { event.preventDefault(); send('addonMenu', { id: a.id, x: event.screenX, y: event.screenY }); };
      if (box.drawn) move(el, [{ opacity: 0, scale: .5 }, { opacity: 1, scale: 1 }], { duration: 380, easing: spring() });
    }
    const face = $('img', el), badge = $('em', el);
    if (face.getAttribute('src') !== a.icon) { el.classList.toggle('bare', !a.icon); if (a.icon) face.src = a.icon; }
    el.disabled = !a.able;
    badge.textContent = a.badge;
    badge.hidden = !a.badge;
    badge.style.background = a.tone;
    label(el, a.name);
    return el;
  });
  if (list.length !== box.childElementCount || list.some((el, i) => box.children[i] !== el)) box.replaceChildren(...list);
  box.drawn = true;
}

function drawAddons() {
  if (!state.addons) return; // the card keeps what was on it while it goes
  const box = $('#addon-list'), had = new Map([...box.children].map((el) => [el.dataset.id, el]));
  $('.none-yet').hidden = state.addons.length > 0;
  const rows = state.addons.map((a) => {
    let el = had.get(a.id);
    if (!el) {
      el = document.createElement('div');
      html(el, '<button class="run"><i class="face"><img alt=""><svg><use href="#puzzle"/></svg></i><span><b></b><small></small></span><em></em></button><button class="ic keep"><svg><use href="#pin"/></svg></button><button class="ic dots"><svg><use href="#more"/></svg></button>');
      el.className = 'addon';
      el.dataset.id = a.id;
      const menu = (x, y) => send('addonMenu', { id: a.id, x, y }), [run, keep, dots] = el.children, face = $('img', el);
      face.onerror = () => el.classList.add('bare');
      run.onclick = () => send('addon', a.id);
      keep.onclick = () => send('pinAddon', a.id);
      dots.onclick = () => { const r = dots.getBoundingClientRect(); menu(window.mozInnerScreenX + r.left, window.mozInnerScreenY + r.bottom + 4); };
      el.oncontextmenu = (event) => { event.preventDefault(); menu(event.screenX, event.screenY); };
    }
    const [run, keep, dots] = el.children, badge = $('em', el), face = $('img', el);
    if (face.getAttribute('src') !== a.icon) { el.classList.toggle('bare', !a.icon); if (a.icon) face.src = a.icon; }
    $('b', el).textContent = a.name;
    $('small', el).textContent = say(a.able ? REACH[a.state] : 'Сейчас выключено');
    el.dataset.state = a.asks ? 'asks' : a.able ? a.state : 'none';
    run.disabled = !a.able;
    keep.setAttribute('aria-pressed', String(a.pinned));
    keep.disabled = !a.pinned && state.pins.length > 2;
    label(keep, say(a.pinned ? 'Открепить' : keep.disabled ? 'Закрепить можно не больше трёх' : 'Закрепить рядом с «Приложениями»'));
    badge.textContent = a.badge;
    badge.hidden = !a.badge;
    badge.style.background = a.tone;
    dots.dataset.tip = dots.ariaLabel = say('Действия');
    return el;
  });
  if (rows.length !== box.childElementCount || rows.some((el, i) => box.children[i] !== el)) box.replaceChildren(...rows);
}

// The sound of all sites as one line with five points. While one is being drawn the card itself is ahead of the browser, which is told once a frame.
// Under every point lies a real slider: it takes the mouse and the keys, and tells its name to those who do not see the line.
const BANDS = [60, 250, 1000, 4000, 14000], REACH_DB = 12, equal = { now: null, told: 0, wave: 0 }, WAVE = { h: 148, mid: 74, reach: 64 };
const waveY = (v) => WAVE.mid - v / REACH_DB * WAVE.reach;
function showBand(i, v) {
  const el = $('.bands').children[i], n = Math.round(v);
  equal.now[i] = v;
  $('input', el).value = v;
  $('input', el).setAttribute('aria-valuetext', n + ' ' + say('дБ'));
  $('output', el).textContent = (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  el.style.setProperty('--y', waveY(v) + 'px');
  el.classList.toggle('set', n !== 0);
  el.classList.toggle('high', v > 8);
  if (!equal.wave) { equal.wave = 1; queueMicrotask(() => { equal.wave = 0; drawWave(); }); }
}
// Smooth, and never higher than its points: at a peak the line lies flat, so it does not swing past what was chosen.
function drawWave() {
  const box = $('.wave'), w = 284, step = w / BANDS.length, xs = [0, ...BANDS.map((_, i) => (i + .5) * step), w];
  const ys = [equal.now[0], ...equal.now, equal.now.at(-1)].map(waveY), slope = ys.slice(1).map((y, i) => (y - ys[i]) / (xs[i + 1] - xs[i]));
  const lean = xs.map((_, i) => { const a = slope[i - 1] ?? 0, b = slope[i] ?? 0; return a * b > 0 ? 2 * a * b / (a + b) : 0; }), n = (x) => x.toFixed(2);
  let d = `M${n(xs[0])} ${n(ys[0])}`;
  for (let i = 1; i < xs.length; i++) { const t = (xs[i] - xs[i - 1]) / 3; d += `C${n(xs[i - 1] + t)} ${n(ys[i - 1] + lean[i - 1] * t)} ${n(xs[i] - t)} ${n(ys[i] - lean[i] * t)} ${n(xs[i])} ${n(ys[i])}`; }
  $('.line', box).setAttribute('d', d);
  $('.fill', box).setAttribute('d', d + `V${WAVE.mid}H0Z`);
  const on = equal.now.some((x) => Math.round(x));
  $('#flat').disabled = !on;
  $('.equal').classList.toggle('on', on);
}
function tellEqual() { equal.told ||= requestAnimationFrame(() => { equal.told = 0; send('equal', equal.now.map(Math.round)); }); }
function drawEqual() {
  const box = $('.bands');
  if (box.key !== state.lang) {
    box.key = state.lang;
    equal.now ||= [0, 0, 0, 0, 0];
    box.replaceChildren(...BANDS.map((hz, i) => {
      const el = document.createElement('label'), name = hz < 1000 ? hz + ' ' + say('Гц') : hz / 1000 + ' ' + say('кГц');
      el.className = 'band';
      html(el, '<input type="range" min="-12" max="12" step="any"><i></i><output></output>');
      const input = $('input', el), set = (v) => { box.playing = null; showBand(i, Math.max(-REACH_DB, Math.min(REACH_DB, v))); tellEqual(); };
      input.ariaLabel = el.title = name;
      input.oninput = () => { const v = Number(input.value); set(Math.abs(v) < .7 ? 0 : v); }; // the middle holds it a little
      input.onchange = () => glideEqual(equal.now.map(Math.round), 160);
      input.onkeydown = (event) => {
        const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 3, PageDown: -3 }[event.key];
        if (by) { event.preventDefault(); set(Math.round(equal.now[i]) + by); }
      };
      input.ondblclick = () => glideEqual(equal.now.map((v, at) => (at === i ? 0 : v)));
      return el;
    }));
    equal.now.forEach((v, i) => showBand(i, v));
  }
  if (!equal.told && !box.playing && !$('input:active', box)) state.equal.forEach((v, i) => { if (v !== equal.now[i]) showBand(i, v); });
  $('#equal-text').hidden = !state.deaf;
}
function glideEqual(goal, ms = 420) {
  const box = $('.bands'), was = [...equal.now], way = curve(ms < 300 ? '--settle' : '--spring');
  send('equal', goal);
  play(box, ms, (k) => was.forEach((v, i) => { if (v !== goal[i]) showBand(i, k < 1 ? v + (goal[i] - v) * way(k) : goal[i]); }), () => { box.playing = null; });
}

// The page in another language.
let tongues = { from: [], to: [] }, tongueList = '';
const tongueName = (tag) => { try { const name = new Intl.DisplayNames(state.lang, { type: 'language' }).of(tag); return name[0].toLocaleUpperCase(state.lang) + name.slice(1); } catch { return tag; } };
function drawTranslate() {
  const { phrase } = state, t = phrase || state.translate, go = $('#translate-go'), result = $('#translate-result'), copied = go.dataset.cmd === 'copyPhrase' && go.classList.contains('copied');
  $('#translate-button').hidden = !state.translate;
  if (!t) return;
  $('#from small').textContent = say(phrase ? 'Язык текста' : 'Язык страницы');
  if (result.textContent !== (phrase?.result || '')) grow($('.translate'), () => { result.textContent = phrase?.result || ''; result.hidden = !phrase?.result; $('#translate-text').hidden = !!phrase?.result; });
  const going = t.state === 'busy' || t.state === 'done', same = !!t.from && t.from.split('-')[0] === t.to.split('-')[0];
  $('#from span').textContent = t.from ? tongueName(t.from) : say('Не распознан');
  $('#to span').textContent = tongueName(t.to);
  $('#translate-text').textContent = t.state === 'busy' ? say('Перевожу… В первый раз для языка скачивается словарь.')
    : t.state === 'done' ? say('Перевод включён. Текст переводится по мере прокрутки.')
    : t.state === 'failed' ? say('Не получилось перевести. Проверьте подключение к интернету.')
    : !t.from ? say(phrase ? 'Выберите язык текста.' : 'Выберите язык страницы.')
    : same ? say(phrase ? 'Текст уже на этом языке.' : 'Страница уже на этом языке.') : phrase ? say('Перевод делает этот компьютер.') : say('Перевод делает этот компьютер. Текст страницы никуда не отправляется.');
  go.textContent = t.state === 'busy' ? say('Отмена') : t.state === 'done' ? say('Показать оригинал') : say('Перевести');
  go.disabled = !going && (!t.from || same);
  go.dataset.cmd = phrase?.state === 'done' ? 'copyPhrase' : 'translate';
  if (phrase) {
    go.disabled ||= t.state === 'busy';
    go.textContent = t.state === 'done' ? say(copied ? 'Скопировано' : 'Копировать') : say('Перевести');
  }
  const always = $('#translate-always');
  always.hidden = !!phrase || !t.foreign;
  always.setAttribute('aria-checked', String(t.always));
  always.firstChild.textContent = say('Всегда переводить: {name}', { name: tongueName(t.from || 'en') });
}
function openTongues(which) {
  const box = $('#tongues'), was = tongueList;
  if (which === was) return false;
  tongueList = which;
  for (const id of ['from', 'to']) $('#' + id).setAttribute('aria-expanded', String(id === which));
  grow($('.translate'), () => {
    box.hidden = !which;
    box.replaceChildren(...(which ? tongues[which] : []).map((tag) => [tongueName(tag), tag]).sort((a, b) => a[0].localeCompare(b[0], state.lang)).map(([name, tag]) => {
      const b = document.createElement('button');
      b.textContent = name;
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', String(tag === (state.phrase || state.translate)?.[which]));
      b.onclick = () => { send('tongue', { [which]: tag }); openTongues(''); $('#' + which).focus({ focusVisible: false }); };
      return b;
    }));
  });
  const on = $('[aria-selected=true]', box) || box.firstChild;
  on?.scrollIntoView({ block: 'center' });
  on?.focus({ preventScroll: true });
  return true;
}

// Who is on the other end, and what the site has been allowed.
let sure = false;
function drawSite() {
  const { site } = state;
  $('#site').hidden = !site;
  if (!site) { sure = false; return; }
  const [icon_, words] = [$('#safe svg use'), $('#safe span')], small = document.createElement('small');
  icon_.setAttribute('href', site.secure ? '#lock' : '#unlock');
  $('#safe').classList.toggle('open', !site.secure);
  small.textContent = site.secure ? site.by && say('Подтверждено: {name}', { name: site.by }) : say('Не вводите здесь пароли');
  words.replaceChildren(site.secure ? say('Соединение защищено') : say('Соединение не защищено'), small);
  $('#rights').replaceChildren(...site.rights.map((r) => {
    const el = document.createElement('div');
    html(el, '<span><small></small></span><button class="ic"><svg><use href="#x"/></svg></button>');
    $('span', el).prepend(r.label);
    $('small', el).textContent = r.allowed ? say('Разрешено') : say('Запрещено');
    label($('button', el), say('Забыть решение'));
    $('button', el).onclick = () => send('unallow', r.id);
    return el;
  }));
  const forget = $('#forget-site');
  $('#pick').hidden = site.hidden < 0;
  $('#unpick').hidden = !(site.hidden > 0);
  $('#unpick').textContent = say('Вернуть убранное: {n}', { n: site.hidden });
  forget.classList.toggle('sure', sure);
  forget.textContent = sure ? say('Это завершит вход на сайте. Удалить?') : say('Удалить данные этого сайта');
  forget.onclick = () => { if (!sure) { sure = true; return drawSite(); } sure = false; send('forgetSite'); };
}

// On a new tab the search is the field itself, grown in place. Over a page it hangs at the top, or grows from the island.
function placePalette() {
  const field = state.field, card = $('.palette');
  if (card.classList.contains('leaving')) return; // it goes from where it is seen: the next page has another place for it
  document.body.classList.toggle('at-field', !!field);
  for (const [name, value] of [['--x', field?.x], ['--y', field?.y], ['--w', field?.width]]) card.style.setProperty(name, (value || 0) + 'px');
}
const fromBelow = () => state.layout === 'none' && !state.isle.up && !state.field;

// ---- How a card moves
// Frame by frame from here: when the engine moves scale and opacity by itself, every second popup came up without any movement (seen on film; it did so before the glass too).
const curve = (name) => { const p = (/linear\(([^)]*)\)/.exec(getComputedStyle(document.documentElement).getPropertyValue(name))?.[1] || '0,1').split(',').map(parseFloat); return (k) => { const at = k * (p.length - 1), i = Math.min(p.length - 2, Math.floor(at)); return p[i] + (p[i + 1] - p[i]) * (at - i); }; };
// `frame` gets the way from 0 to 1. A new movement of the same thing takes the place of the old one.
function play(el, ms, frame, done, delay = 0) {
  const run = (el.playing = {});
  if (still.matches) { frame(1); done?.(); return; }
  let from = 0, last = 0;
  frame(0);
  const next = (now) => {
    if (el.playing !== run) return;
    from ||= now + delay;
    // After a late frame it goes on from where it was seen, not from where it should be: a slow computer shows a slightly longer movement, not a jump.
    // Not when it leaves: the window under it is put away in time (hideTimer in velm.js), and a card cut short would stay there.
    if (last && now - last > 34 && !el.classList?.contains('leaving')) from += now - last - 34;
    last = now;
    const k = Math.min(1, Math.max(0, (now - from) / ms));
    frame(k);
    if (k < 1) requestAnimationFrame(next); else done?.();
  };
  requestAnimationFrame(next);
}
const looks = { scale: '', opacity: '', borderRadius: '' };
// How it looks on its way: from `s` in size and `o` in opacity, k from 0 to 1.
function posing(card, s, o) {
  const small = card.matches('.library, .welcome, .feedback, .flip, .news') ? 0.86 : card.classList.contains('palette') && fromBelow() ? 0.6 : 0.35, way = curve('--spring'), held = card.style.borderRadius;
  // The corners go on from where they are seen, to what the styles say: read in the middle of the way, they jumped to a bubble and stayed too round.
  card.style.borderRadius = '';
  const round = parseFloat(getComputedStyle(card).borderTopLeftRadius), bend = (s && parseFloat(held || round)) || 60;
  s ||= small;
  return { ms: small > 0.8 ? 400 : 460, pose: (k) => { const w = way(k); Object.assign(card.style, { scale: s + (1 - s) * w, opacity: Math.min(1, o + k * 4), borderRadius: small > 0.8 ? '' : Math.max(round, bend + (round - bend) * w * 1.1) + 'px' }); } };
}
function pour(card) {
  // Called back while it was leaving, it goes on from where it is seen.
  const { ms, pose } = posing(card, Number(card.style.scale) || 0, card.style.opacity === '' ? 0 : Number(card.style.opacity));
  play(card, ms, pose, () => { Object.assign(card.style, looks); card.classList.add('rested'); });
}
function drain(card, done) {
  const s = Number(card.style.scale) || 1, o = card.style.opacity === '' ? 1 : Number(card.style.opacity);
  const deep = card.matches('.library, .welcome, .feedback, .flip, .news') ? 0.1 : 0.42, round = parseFloat(getComputedStyle(card).borderTopLeftRadius);
  play(card, 190, (k) => { const w = k * k * (1.6 - 0.6 * k); card.style.scale = s * (1 - deep * w); card.style.opacity = o * (1 - k ** 1.7); if (deep > 0.2) card.style.borderRadius = round + 14 * w + 'px'; }, () => { done(); Object.assign(card.style, looks); });
}

// The height of the search is a real spring: the list grows and shrinks with every letter, and a new goal does not stop what is already moving.
const tall = { now: 0, speed: 0, goal: 0, run: 0 };
function stretchTo(card, goal, done) {
  tall.goal = goal;
  tall.done = done;
  if (still.matches || !tall.now) { tall.now = goal; tall.speed = 0; card.style.height = ''; done?.(); return; }
  if (tall.run) return;
  let last = 0;
  const next = (now) => {
    // Small equal steps: a late frame must not make it jump.
    for (let t = Math.min(50, last ? now - last : 16); t > 0; t -= 4) { const dt = Math.min(4, t) / 1000; tall.speed += ((tall.goal - tall.now) * 420 - tall.speed * 34) * dt; tall.now += tall.speed * dt; }
    last = now;
    if (Math.abs(tall.goal - tall.now) < 0.4 && Math.abs(tall.speed) < 8) { tall.run = 0; tall.now = tall.goal; tall.speed = 0; card.style.height = ''; tall.done?.(); return; }
    card.style.height = tall.now + 'px';
    tall.run = requestAnimationFrame(next);
  };
  tall.run = requestAnimationFrame(next);
}
function resize(card, change) {
  const { height } = card.style;
  card.style.height = '';
  change();
  const goal = card.offsetHeight;
  card.style.height = height;
  if (card.hidden || goal === tall.goal) return;
  if (!tall.now) tall.now = tall.goal = goal; else { if (!tall.run) card.style.height = tall.now + 'px'; stretchTo(card, goal, tall.done); }
}
// The field on the page wakes up: it gets a little bigger and the list flows out of it.
function openField(card) {
  const was = Number(card.style.getPropertyValue('--o')) || 0, way = curve('--spring');
  cancelAnimationFrame(tall.run);
  Object.assign(tall, { run: 0, now: tall.leaving ? tall.now : 58, speed: 0, goal: 0, leaving: false });
  card.style.height = tall.now + 'px';
  const seen = card.style.opacity === '' ? 0 : Number(card.style.opacity);
  play(card, 420, (k) => { card.style.setProperty('--o', was + (1 - was) * way(k)); card.style.opacity = k < 1 ? Math.min(1, seen + k * 3) : ''; });
  tall.done = () => { if (!card.classList.contains('leaving')) card.classList.add('rested'); };
}
function closeField(card, done) {
  const was = Number(card.style.getPropertyValue('--o')) || 0, from = card.offsetHeight, way = curve('--settle'), list = $('#results', card);
  cancelAnimationFrame(tall.run);
  Object.assign(tall, { run: 0, leaving: true });
  play(card, 260, (k) => { const w = Math.min(1, way(k)); tall.now = from + (58 - from) * w; card.style.height = tall.now + 'px'; card.style.setProperty('--o', was * (1 - w)); list.style.opacity = 1 - Math.min(1, k * 2.2); card.style.opacity = 1 - Math.max(0, k - 0.45) / 0.55; },
    () => { done(); tall.now = 0; tall.leaving = false; card.style.height = card.style.opacity = list.style.opacity = ''; card.style.removeProperty('--o'); });
}

if (part === 'overlay') {
  const input = $('#query'), box = $('#results');
  let typed = '';      // what the person typed, without the part Velm added
  let untouched = true; // the field shows the current address, nothing typed yet
  let rows = [], chosen = -1;
  let found = [], hints = [], closed = [], shelved = [], site = null; // answers that come a moment later
  let erasing = false, spoken = false;
  const mic = $('.palette .mic');
  mic.onmousedown = (event) => event.preventDefault(); // the cursor stays in the field
  mic.onclick = () => { input.focus(); send('voice'); };

  $('.backdrop').onmousedown = () => { if (popup?.kind !== 'welcome') send('closePopup'); }; // a click past the greeting must not lose it

  // ---- a picture of the page: a part of it is chosen with the mouse
  const cut = $('#cut'), hole = $('i', cut), measure = $('b', cut);
  let bounds = null, from = null;
  const within = (event) => [Math.max(bounds.x, Math.min(bounds.x + bounds.width, event.clientX)), Math.max(bounds.y, Math.min(bounds.y + bounds.height, event.clientY))];
  const cutter = (box) => { bounds = box; from = null; cut.classList.remove('on'); };
  const chosenPart = (event) => { const [x, y] = within(event); return { x: Math.min(x, from[0]), y: Math.min(y, from[1]), width: Math.abs(x - from[0]), height: Math.abs(y - from[1]) }; };
  cut.onpointerdown = (event) => { if (event.button || !bounds) return; from = within(event); cut.setPointerCapture(event.pointerId); };
  cut.onpointermove = (event) => {
    if (!from) return;
    const { x, y, width, height } = chosenPart(event), scale = devicePixelRatio;
    cut.classList.toggle('on', width > 4 || height > 4);
    Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px' });
    measure.textContent = Math.round(width * scale) + ' × ' + Math.round(height * scale);
    Object.assign(measure.style, { left: x + width / 2 + 'px', top: (y + height + 34 > innerHeight ? y + height - 34 : y + height + 8) + 'px' });
  };
  cut.onpointerup = (event) => {
    if (!from) return;
    const area = chosenPart(event);
    from = null;
    if (area.width > 8 && area.height > 8) send('snap', { kind: 'area', area }); else cut.classList.remove('on');
  };
  cut.onpointercancel = () => cutter(bounds);
  document.querySelectorAll('[data-snap]').forEach((b) => { b.onclick = () => send('snap', { kind: b.dataset.snap }); });

  // ---- feedback: what is written stays in the form until it is sent
  const form = $('.feedback form'), wordsOf = $('#say'), sendIt = $('#send-say');
  let going = false;
  const ready = () => { sendIt.disabled = going || !wordsOf.value.trim(); sendIt.textContent = say(going ? 'Отправляю…' : 'Отправить'); };
  wordsOf.oninput = ready;
  for (const b of form.querySelectorAll('[data-kind]')) b.onclick = () => { form.querySelectorAll('[data-kind]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); wordsOf.focus(); };
  form.onsubmit = (event) => {
    event.preventDefault();
    if (going || !wordsOf.value.trim()) return;
    going = true;
    ready();
    send('feedback', { kind: $('[data-kind][aria-checked=true]', form).dataset.kind, text: wordsOf.value, contact: $('#contact').value });
  };
  wordsOf.onkeydown = (event) => { if (event.key === 'Enter' && event.ctrlKey) form.requestSubmit(); };
  function openFeedback() {
    form.hidden = false;
    $('.thanks').hidden = true;
    $('#goes').textContent = say('Вместе с отзывом уйдёт только это: {what}', { what: state.feedback });
    ready();
    wordsOf.focus();
  }
  window.velm.on('feedback', (sent) => {
    going = false;
    ready();
    if (!sent) { $('#goes').textContent = say('Не отправилось. Проверьте интернет и попробуйте ещё раз, текст сохранён.'); return; }
    wordsOf.value = '';
    form.hidden = true;
    $('.thanks').hidden = false;
    move($('.thanks svg'), [{ scale: .3, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 560, easing: spring() });
    setTimeout(() => { if (popup?.kind === 'feedback' && form.hidden) send('closePopup'); }, 1800);
  });

  // ---- the greeting: three short steps, every choice is seen at once on the window itself
  const steps = [...document.querySelectorAll('.welcome section')], next = $('#next-step'), prev = $('#prev-step');
  for (const kind of ['.only-light', '.only-dark']) {
    const colours = $('#settings ' + kind + ' .swatches').cloneNode(true);
    colours.classList.add(kind.slice(1));
    fixed.push(...textsOf(colours));
    const about = colours.getAttribute('aria-label'); // textsOf looks only inside
    fixed.push(() => colours.setAttribute('aria-label', say(about)));
    $('.welcome .tones').append(colours);
  }
  let at = 0;
  function toStep(to, way = Math.sign(to - at)) {
    at = to;
    steps.forEach((s, i) => { s.hidden = i !== at; });
    document.querySelectorAll('.welcome .dots i').forEach((d, i) => d.classList.toggle('on', i === at));
    const last = at === steps.length - 1;
    prev.hidden = !at;
    $('#skip-steps').style.visibility = last ? 'hidden' : '';
    for (const [name, show] of [['.go-on', !last], ['.begin', last]]) $(name, next).hidden = !show;
    document.querySelectorAll('.welcome .seg').forEach((s) => flow(s, $('[aria-checked=true]', s)));
    if (way) [...steps[at].children].forEach((el, i) => move(el, [{ opacity: 0, translate: way * 26 + 'px 0' }, { opacity: 1, translate: '0 0' }], { duration: 420, delay: i * 35, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' }));
    if (last) send('imports');
    next.focus({ focusVisible: false });
  }
  next.onclick = () => (at === steps.length - 1 ? send('closePopup') : toStep(at + 1));
  prev.onclick = () => toStep(at - 1);

  // The first layout of a big popup takes a while: it is done once in a quiet moment, not in the middle of its animation.
  let warming = null;
  const drawn = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
  setTimeout(async () => {
    while (popup) await new Promise((done) => setTimeout(done, 700)); // the first start begins with the greeting: the others wait until it is over
    send('warm', true);
    for (const card of document.querySelectorAll('.card:not(.welcome)')) { // that one is seen once, it is not worth the time
      // One at a time, when nothing else is going on: the first page is loading just now.
      await new Promise((done) => requestIdleCallback(done, { timeout: 400 }));
      if (popup) return; // it hides the others itself
      warming = card;
      card.hidden = false;
      const { pose } = posing(card, 0, 0);
      // The graphics card must have seen the movement and the glass before. Three moments of it are enough, all its frames kept the computer busy for two seconds.
      for (const k of [0.06, 0.25, 0.6]) { pose(k); await drawn(); if (popup) return; }
      Object.assign(card.style, looks);
      card.classList.add('rested');
      await drawn();
      await drawn();
      if (popup) return;
      card.hidden = true;
      card.classList.remove('rested');
      warming = null;
    }
    send('warm', false);
  }, 1200);

  // ---- services: a click never replaces an open page
  function appButton(app) {
    const button = document.createElement('button');
    button.className = 'app';
    html(button, '<svg viewBox="' + app.box + '">' + app.icon + '</svg><span></span>');
    button.app = app;
    button.title = app.url.replace(/^https:\/\/(www\.)?|\/$/g, '');
    button.onclick = (event) => {
      if (editing && button.closest('.g-apps')) return change(app.id);
      send('visit', { url: app.url, fresh: event.ctrlKey || !!state.tabs.find((t) => t.id === state.active)?.url });
    };
    return button;
  }
  const services = new Map(window.VelmApps.google.map((a) => [a.id, appButton(a)]));
  // The last tile of a row: it does something instead of leading to a site.
  function tile(icon, name, run) {
    const button = document.createElement('button');
    button.className = 'app act';
    html(button, '<i><svg><use/></svg></i><span></span>');
    $('use', button).setAttribute('href', '#' + icon);
    button.lastChild.textContent = say(name);
    button.onclick = run;
    return button;
  }

  // Sites of one's own: they come with their icons when the card opens and when the list changes.
  let own = [];
  const addForm = $('#add-app'), addField = $('input', addForm);
  function drawOwn() {
    const face = new Map(own.filter((a) => a.face !== undefined).map((a) => [a.site, a.face])), box = $('.mine div');
    const make = tile('plus', 'Добавить', () => {
      const t = state.tabs.find((x) => x.id === state.active);
      if (addForm.hidden) { addField.value = /^https?:/.test(t?.url) && !own.some((a) => a.url === t.url) ? t.url : ''; addField.classList.remove('wrong'); }
      grow($('.apps'), () => { addForm.hidden = !addForm.hidden; });
      if (!addForm.hidden) { addField.focus(); addField.select(); }
    });
    make.hidden = state.private;
    const before = $('.apps').offsetWidth ? new Map([...box.children].map((el) => [el.url, el])) : new Map();
    box.replaceChildren(...own.map((a) => {
      const el = before.get(a.url) || document.createElement('button');
      if (el.className) return el;
      el.className = 'app';
      el.url = a.url;
      el.title = a.title === a.host ? a.host : a.title + '\n' + a.host;
      el.append(signOf(a, face.get(a.site)), Object.assign(document.createElement('span'), { textContent: a.title || a.host }));
      el.onclick = (event) => (editing ? send('dropApp', a.url) : send('visit', { url: a.url, fresh: event.ctrlKey || !!state.tabs.find((t) => t.id === state.active)?.url }));
      if (before.size) move(el, [{ opacity: 0, scale: .6 }, { opacity: 1, scale: 1 }], { duration: 420, easing: spring() });
      return el;
    }), make);
  }
  window.velm.on('apps', (list) => { const change = own.length !== list.length && $('.apps').offsetWidth; own = list; if (change) grow($('.apps'), () => { addForm.hidden = true; drawOwn(); }); else drawOwn(); });
  window.velm.on('badApp', () => { addField.classList.add('wrong'); addField.focus(); move(addField, [{ translate: '0' }, { translate: '-6px' }, { translate: '5px' }, { translate: '-3px' }, { translate: '0' }], { duration: 320 }); });
  addField.oninput = () => addField.classList.remove('wrong');
  addForm.onsubmit = (event) => { event.preventDefault(); if (addField.value.trim()) send('addApp', addField.value); };

  // Two even rows are seen at once, the others wait under "All".
  function fold(rest) {
    const show = (on, still = false) => {
      const set = () => { rest.hidden = !on; more.lastChild.textContent = say(on ? 'Меньше' : 'Все'); $('use', more).setAttribute('href', on ? '#up' : '#grid'); };
      if (still || rest.hidden !== on) set(); else grow($('.apps'), set);
    }, more = tile('grid', 'Все', () => show(rest.hidden));
    return { more, show };
  }
  const rest = $('.g-apps .rest'), { more, show: showRest } = fold(rest), helpers = window.VelmApps.ai.map(appButton), others = $('.a-apps .rest'), { more: moreAi, show: showAi } = fold(others);
  $('.a-apps .fav').append(...helpers.slice(0, 7), moreAi);
  others.append(...helpers.slice(7));

  // The pencil: in this mode a click moves a service into the favourites or out of them, and takes away a site of one's own.
  let editing = false;
  function edit(on) {
    editing = on;
    $('.apps').classList.toggle('editing', on);
    showRest(on);
    $('#edit use').setAttribute('href', on ? '#done' : '#pen');
    $('#edit').title = $('#edit').ariaLabel = on ? say('Готово') : say('Изменить');
  }
  $('#edit').onclick = () => edit(!editing);
  const change = (id) => send('favourites', state.favourites.includes(id) ? state.favourites.filter((x) => x !== id) : [...state.favourites, id]);
  let named = '';
  drawServices = () => {
    if (named !== state.lang) { document.querySelectorAll('.app').forEach((b) => { if (b.app) b.lastChild.textContent = say(b.app.name); }); showRest(!rest.hidden, true); showAi(!others.hidden, true); drawOwn(); }
    named = state.lang;
    const key = state.favourites.join();
    if (drawServices.key === key) return;
    const before = drawServices.key !== undefined && $('.apps').offsetWidth ? places(services.values()) : new Map();
    drawServices.key = key;
    const top = state.favourites.filter((id) => services.has(id));
    $('.fav').replaceChildren(...top.map((id) => services.get(id)), more);
    rest.replaceChildren(...[...services].filter(([id]) => !top.includes(id)).map(([, el]) => el));
    services.forEach((b) => { b.lastChild.textContent = say(b.app.name); });
    shift(before, services.values());
  };

  $('#flat').onclick = () => glideEqual([0, 0, 0, 0, 0]);

  // Looking for a tab in the card with the list. With few of them it would only be in the way.
  // Ctrl+Tab: cards of the tabs seen last, the highlight goes along them.
  const recent = $('.flip');
  const markFlip = (at) => { [...recent.children].forEach((el, i) => el.setAttribute('aria-selected', String(i === at))); };
  window.velm.on('flip', ({ at, items }) => {
    if (items) {
      recent.style.setProperty('--n', items.length > 5 ? Math.ceil(items.length / 2) : items.length);
      recent.replaceChildren(...items.map((t) => {
        const b = document.createElement('button'), face = document.createElement('span'), line = document.createElement('span');
        b.dataset.id = t.id;
        b.setAttribute('role', 'option');
        face.className = 'look';
        line.className = 'line-of';
        line.append(signOf({ color: colorOf(t), host: t.host, title: nameOf(t) }), Object.assign(document.createElement('span'), { className: 'name', textContent: nameOf(t) }));
        b.append(face, line);
        drawPic(b, t);
        const big = $('.pic', line).cloneNode(true);
        big.classList.add('big');
        face.append(big, Object.assign(document.createElement('img'), { alt: '', className: 'page' }));
        if (t.src) $('.page', b).src = t.src;
        b.onclick = () => send('pick', t.id);
        return b;
      }));
    }
    markFlip(at);
  });
  window.velm.on('look', ({ id, src }) => { const img = $('[data-id="' + id + '"] .page', recent); if (!img || !src || img.src === src) return; const was = img.src; img.src = src; if (!was) move(img, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); });
  // ---- the name and the colour of a group, in a small card under its dot
  const TONES = [['red', 'Красный'], ['orange', 'Оранжевый'], ['yellow', 'Жёлтый'], ['green', 'Зелёный'], ['cyan', 'Бирюзовый'], ['blue', 'Синий'], ['purple', 'Фиолетовый'], ['pink', 'Розовый']];
  const tintName = $('.tint input'), tones = $('.tint [role=radiogroup]');
  tones.append(...TONES.map(([tone], i) => {
    const b = document.createElement('button');
    b.dataset.tone = tone;
    b.setAttribute('role', 'radio');
    b.onclick = () => { drawTones(tone); send('toneGroup', { id: popup?.text, tone }); };
    b.onkeydown = (event) => { const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]; if (!by) return; event.preventDefault(); const to = tones.children[(i + by + TONES.length) % TONES.length]; to.focus(); to.click(); };
    return b;
  }));
  function drawTones(now) { TONES.forEach(([tone, name], i) => { const b = tones.children[i]; b.setAttribute('aria-checked', String(tone === now)); b.tabIndex = tone === now ? 0 : -1; label(b, say(name)); }); $('.tint').dataset.tone = now; }
  tintName.oninput = () => send('nameGroup', { group: popup?.text, name: tintName.value });
  tintName.onkeydown = (event) => { if (event.key === 'Enter' && !event.isComposing) send('closePopup'); };
  function openTint(at) {
    const g = state.groups.find((x) => x.id === at.text), card = $('.tint'), to = at.at;
    if (!g) return;
    tintName.value = g.name;
    drawTones(g.color);
    card.classList.toggle('beside', !!to);
    if (!to) return;
    const left = Math.max(8, Math.min(to.x, innerWidth - 260)), up = to.y + 116 > innerHeight;
    card.style.setProperty('--x', left + 'px');
    card.style.setProperty('--y', (up ? to.up - 110 : to.y + 6) + 'px');
    at.origin = to.x - left + 17 + 'px ' + (up ? 'calc(100% + 12px)' : '-12px');
  }
  const tabFind = $('#tab-find'), hits = $('.hits');
  let hit = 0;
  function openTabFind() { tabFind.value = ''; tabFind.parentNode.hidden = state.tabs.length <= 8; findTabs(); }
  findTabs = () => {
    const q = tabFind.value.trim().toLocaleLowerCase(state.lang), nav = $('.tabs .tabs-side'), set = () => { nav.hidden = !!q; hits.hidden = !q; if (q) fillHits(q); };
    if (!q && hits.hidden) return void (nav.hidden = false);
    if ($('.tabs').offsetWidth && popup?.kind === 'tabs') grow($('.tabs'), set); else set();
  };
  function fillHits(q) {
    const found = state.tabs.filter((t) => t.url && (nameOf(t) + ' ' + (t.host || '')).toLocaleLowerCase(state.lang).includes(q)).slice(0, 50);
    hit = Math.max(0, Math.min(hit, found.length - 1));
    const key = JSON.stringify([found.map((t) => [t.id, nameOf(t), t.icon]), hit, state.lang]);
    if (hits.key === key) return;
    hits.key = key;
    hits.replaceChildren(...found.map((t, i) => {
      const b = document.createElement('button');
      b.append(signOf({ color: colorOf(t), host: t.host, title: nameOf(t) }), Object.assign(document.createElement('span'), { className: 'name', textContent: nameOf(t) }));
      drawPic(b, t);
      b.tabIndex = -1;
      b.classList.toggle('chosen', i === hit);
      b.onclick = () => send('pick', t.id);
      return b;
    }), ...(found.length ? [] : [Object.assign(document.createElement('p'), { textContent: say('Ничего не нашлось.') })]));
    $('.chosen', hits)?.scrollIntoView({ block: 'nearest' });
  }
  tabFind.oninput = () => { hit = 0; findTabs(); };
  tabFind.onkeydown = (event) => {
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key], count = hits.querySelectorAll('button').length;
    if (hits.hidden || !count || (!by && event.key !== 'Enter')) return;
    event.preventDefault();
    if (by) { hit = (hit + by + count) % count; fillHits(tabFind.value.trim().toLocaleLowerCase(state.lang)); } else $('.chosen', hits)?.click();
  };
  $('#translate-go').addEventListener('click', ({ currentTarget: b }) => {
    if (b.dataset.cmd !== 'copyPhrase') return;
    b.classList.add('copied');
    drawTranslate();
    setTimeout(() => { b.classList.remove('copied'); drawTranslate(); }, 1400);
  });
  window.velm.on('popup', (next) => {
    popup = next;
    if (popup?.kind === 'translate') {
      const card = $('.translate'), { at } = popup;
      card.classList.toggle('beside', !!at);
      // Beside the text, with room for the list of languages.
      if (at) for (const [name, value] of [['--x', Math.max(8, Math.min(at.x, innerWidth - 328))], ['--y', Math.max(8, Math.min(at.y + 8, innerHeight - 470))]]) card.style.setProperty(name, value + 'px');
    }
    if (popup?.kind === 'tint') openTint(popup);
    if (popup?.kind === 'guard') {
      const card = $('.guard'), { under } = popup, left = Math.max(12, Math.min(innerWidth - 300, (under || 0) - 144));
      card.classList.toggle('under', !!under);
      card.style.setProperty('--x', left + 'px');
      popup.origin = under ? under - left + 'px -26px' : '';
    }
    if (popup) edit(false);
    if (popup?.kind === 'apps') { showRest(false, true); showAi(false, true); addForm.hidden = true; }
    openTongues('');
    if (popup?.kind === 'tabs') { drawTabs($('.tabs .tabs-side')); openTabFind(); }
    document.body.classList.toggle('show-library', popup?.kind === 'library');
    document.body.classList.toggle('show-snap', popup?.kind === 'snap');
    if (popup?.kind === 'snap') cutter(popup.at);
    document.body.classList.toggle('show-palette', popup?.kind === 'palette');
    for (const card of document.querySelectorAll('.card')) {
      const wanted = card.classList.contains(popup?.kind), was = card.classList.contains('leaving');
      const gone = () => { card.hidden = true; card.classList.remove('leaving'); if (card.classList.contains('palette')) placePalette(); };
      card.classList.remove('leaving');
      // It was just getting ready out of sight: nobody has seen it, so there is nothing to draw back.
      if (card === warming) { card.playing = null; Object.assign(card.style, looks); card.classList.remove('rested'); card.hidden = true; }
      if (wanted) {
        if (was) placePalette();
        const comes = card.hidden || was || card === warming, inField = card.classList.contains('palette') && state.field;
        card.hidden = false;
        if (!comes) continue;
        // From its button, see buttonOf in velm.js, wherever the island is. One called back keeps the point it was leaving to.
        const stands = !was && popup.from && card.matches('.menu, .guard, .addons, .translate:not(.beside), .tabs, .apps, .equal') && card.getBoundingClientRect();
        if (!was) card.style.transformOrigin = stands ? `calc(50% + ${popup.from.x - stands.x - stands.width / 2}px) ${state.isle.up ? popup.from.y - stands.y + 'px' : `calc(100% + ${popup.from.y - stands.bottom}px)`}` : (card.matches('.guard, .tint') && popup.origin) || '';
        card.classList.remove('rested');
        if (inField) { $('#results', card).style.opacity = ''; openField(card); }
        else { if (card.classList.contains('palette')) { cancelAnimationFrame(tall.run); Object.assign(tall, { run: 0, now: 0, speed: 0, goal: 0, done: null }); card.style.height = ''; } pour(card); }
      }
      else if (card.hidden || still.matches) gone();
      else if (was) card.classList.add('leaving');
      else { card.classList.remove('rested'); card.classList.add('leaving'); (card.classList.contains('palette') && document.body.classList.contains('at-field') ? closeField : drain)(card, gone); }
    }
    if (popup) warming = null;
    document.querySelectorAll('.seg').forEach((s) => flow(s, $('[aria-checked=true]', s)));
    if (popup?.kind !== 'library') keys.hide(); // an open password does not stay in a closed card
    if (popup?.kind === 'library') openSection(popup.text || 'bookmarks');
    if (popup?.kind === 'tabs') pockets($('.tabs .tabs-side'), 'still'); // only now the card has its size
    if (popup?.kind === 'tabs' && !tabFind.parentNode.hidden) tabFind.focus();
    if (popup?.kind === 'tint') { tintName.focus(); tintName.select(); }
    if (popup?.kind === 'feedback') openFeedback();
    if (popup?.kind === 'welcome') { $('#welcome-marks').replaceChildren(); toStep(0, 0); }
    if (popup?.kind !== 'palette') return;
    input.value = popup.text;
    typed = '';
    untouched = true;
    found = hints = closed = shelved = [];
    site = null;
    erasing = false;
    input.focus();
    input.select();
    search();
    send('find', '');
  });

  const commands = () => [
    [say('Новая вкладка'), 'new', undefined, 'plus'],
    ...(state.tabs.find((t) => t.id === state.active)?.url ? [[state.starred ? say('Убрать из закладок') : say('Добавить в закладки'), 'star', undefined, 'star']] : []),
    ...(state.tabs.some((t) => t.id === state.active && /^http/.test(t.url) && !t.pinned) && !state.private ? [[say('Отложить на потом'), 'later', undefined, 'later']] : []),
    [say('Закладки'), 'popup', 'library:bookmarks', 'ribbon'], ...(state.private ? [] : [[say('Потом'), 'popup', 'library:later', 'later']]), [say('История'), 'popup', 'library:history', 'clock'], [say('Загрузки'), 'popup', 'library:downloads', 'down'], [say('Пароли'), 'popup', 'library:passwords', 'key'], [say('Настройки'), 'popup', 'library:settings', 'gear'],
    [say('Горячие клавиши'), 'popup', 'library:keys', 'board'], [say('Экран приветствия'), 'popup', 'welcome', 'spark'], ...(state.feedback ? [[say('Оставить отзыв'), 'popup', 'feedback', 'talk']] : []),
    [state.panes.length > 1 ? say('Убрать второй экран') : say('Два экрана'), 'split', undefined, 'split'], ...(state.panes.length > 1 && !state.choice ? [[say('Поменять экраны местами'), 'swap', undefined, 'split']] : []),
    [say('Приложения'), 'popup', 'apps', 'grid'],
    ...(state.tabs.find((t) => t.id === state.active)?.url ? [[say('Найти на странице'), 'openFind', undefined, 'lens'], [say('Снимок страницы'), 'popup', 'snap', 'crop']] : []),
    ...(state.translate ? [[say('Перевести страницу'), 'popup', 'translate', 'words']] : []),
    ...(state.reading ? [[say(state.reading === 'on' ? 'Обычная страница' : 'Режим чтения'), 'reader', undefined, 'read']] : []),
    ...(state.video ? [[say('Видео поверх окон'), 'pip', undefined, 'pip']] : []),
    [say('Приватное окно'), 'private', undefined, 'veil'], [say('Расширения'), 'extensions', undefined, 'puzzle'], ...(state.private ? [] : [[say('Перенести из другого браузера'), 'popup', 'library:import', 'bring']]),
    [say('Усыпить остальные вкладки'), 'sleepOthers', undefined, 'moon'],
    [say('Вернуть закрытую вкладку'), 'reopen', undefined, 'back'],
    darkMedia.matches ? [say('Светлая тема'), 'set', { key: 'theme', value: 'light' }, 'sun'] : [say('Тёмная тема'), 'set', { key: 'theme', value: 'dark' }, 'moon'],
    [state.dark ? say('Не затемнять сайты') : say('Затемнять сайты'), 'dark', undefined, 'moon'],
    [say('Свой фон'), 'wallpaper', undefined, 'plus'], ...(state.wall ? [[say('Убрать фон'), 'wallpaperOff', undefined, 'x']] : []),
    [say('Дополнительные настройки'), 'visit-settings', undefined, 'gear'], [say('Инструменты разработчика'), 'tools', undefined, 'code'],
    ...(state.layout === 'side' ? [[state.side.narrow ? say('Развернуть вкладки') : say('Свернуть вкладки'), 'fold', undefined, 'side']] : []),
    ...[['side', say('Вкладки сбоку')], ['top', say('Вкладки сверху')], ['none', say('Без панелей')]].filter(([id]) => id !== state.layout).map(([id, name]) => [name, 'layout', id, id])
  ].map(([name, cmd, value, icon]) => ({ name, icon, group: 'order', run: () => { send(cmd, value); if (cmd === 'set') send('closePopup'); } }));

  // "таймер 10", "timer 1:30", "Timer 2 Std": minutes unless said otherwise.
  function timers(q) {
    const m = /^(?:таймер|timer|minuteur|temporizador|minutnik)(?:\s+(?:на|for|in|de|na|auf)?\s*(\d{1,4})(?::(\d{2})|[.,](\d))?\s*(\p{L}*)\.?)?$/u.exec(q);
    if (!m) return [];
    const word = m[4] ?? '';
    const unit = /^(ч|г|h|g|std|stun)/.test(word) ? 3600 : /^(с|s)/.test(word) ? 1 : 60;
    const list = m[1] ? [m[2] ? m[1] * 60 + Number(m[2]) : Math.round((m[1] + '.' + (m[3] || 0)) * unit)] : [300, 600, 1500];
    return list.filter((s) => s >= 1 && s <= 86400).map((s) => ({
      name: say('Таймер') + ' ' + (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'),
      icon: 'clock', group: 'timer', does: 'Начать', run: () => send('timer', s)
    }));
  }

  // The first row is what Enter does.
  function search() {
    const text = typed.trim(), q = text.toLowerCase();
    const pages = found.map((f) => ({ name: f.title, more: f.host, icon: f.kind, group: 'known', does: 'Открыть', url: f.url, run: () => send('visit', { url: f.url }) }));
    const open = state.tabs.filter((t) => t.id !== state.active && t.url)
      .map((t) => ({ name: nameOf(t), more: t.host, tab: t, group: 'open', does: 'Перейти', run: () => send('pick', t.id) }));
    const kept = rows[chosen];
    const back = closed.map((t) => ({ name: t.title, more: ago(t.at), dot: vivid(t.color) ? t.color : '#5b7a86', group: 'closed', does: 'Вернуть', words: (t.title + ' ' + t.host).toLowerCase(), run: () => send('reopenOne', t.id) }));
    const lately = q.length > 3 && say('Недавно закрытые').toLowerCase().split(' ').some((w) => w.startsWith(q));
    if (!q) rows = [...open.slice(0, 4), ...back.slice(0, 3), ...pages.filter((p) => !closed.some((t) => t.url === p.url))].slice(0, 9);
    else if (lately && back.length) rows = [...back, { name: text, icon: 'lens', group: 'find', does: 'Найти', run: () => send('go', text) }];
    else {
      const target = window.VelmAddress.parseAddress(text);
      const put = shelved.map((s) => ({ name: s.title || (s.group ? say('Группа') : s.host), more: s.group ? say('Вкладок: {n}', { n: s.count }) : s.host, icon: 'later', group: 'shelf', does: 'Открыть', run: () => send('takeLater', { url: s.url }) }));
      const go = target.kind === 'url' ? { name: text, icon: 'go', group: 'site', does: 'Открыть', run: () => send('go', text) }
        : { name: text, icon: 'lens', group: 'find', does: 'Найти', run: () => send('go', text) };
      const starts = (r) => q.length > 2 && r.name.toLowerCase().startsWith(q);
      const tabs = open.filter((r) => (r.name + ' ' + r.more).toLowerCase().includes(q)).slice(0, 3);
      const orders = commands().filter((r) => q.length > 1 && r.name.toLowerCase().split(' ').some((w) => w.startsWith(q)) || starts(r)).slice(0, 3);
      const page = (host, url, more, dot) => ({ name: host, more, group: 'site', does: 'Открыть', ...(dot ? { dot } : { icon: 'globe' }), run: () => send('visit', { url }) });
      const known = window.VelmSites.filter((s) => s.host !== site?.host && s.words.some((w) => w.startsWith(q))).slice(0, 2);
      const exact = !erasing && known.find((s) => s.words.includes(q) || s.host.split('.').at(-2) === q);
      const sites = known.map((s) => ({ ...page(s.host, 'https://' + s.host + '/', say(s.name)), first: s === exact }));
      const top = target.kind === 'url' || erasing ? timers(q) : [...timers(q), // after erasing, Enter means exactly what is left
        ...(site ? [page(site.host, site.url, '', vivid(site.color) ? site.color : '#5b7a86')] : []),
        ...tabs.filter(starts), ...orders.filter(starts), ...sites.filter((s) => s.first)];
      // "yt cats" goes into the site, a sum or a measure is answered here. What may have been meant otherwise stands after the search.
      const inside = window.VelmAddress.inside(text, state.lang), sum = target.kind === 'search' && window.VelmAddress.count(text, state.lang);
      if (inside) top.unshift({ name: inside.text, more: say('Искать в {name}', { name: inside.name === 'Wikipedia' ? say('Википедии') : inside.name }), icon: 'lens', group: 'inside', does: 'Найти', run: () => send('visit', { url: inside.url }) });
      const answer = sum ? [{ name: sum.text, icon: 'sum', group: 'answer', does: 'Копировать', run: () => send('copyAnswer', sum.copy) }] : [];
      if (sum?.first) top.unshift(...answer.splice(0));
      const words = hints.filter((h) => h.toLowerCase() !== q).map((h) => ({ name: h, icon: 'lens', group: answer.length ? 'more' : 'find', does: 'Найти', run: () => send('go', h) }));
      rows = [...top, go, ...answer, ...[...sites, ...tabs, ...back.filter((r) => q.length > 1 && r.words.includes(q)).slice(0, 2), ...put, ...pages.filter((p) => !shelved.some((s) => s.url === p.url)), ...words, ...orders].filter((r) => !top.includes(r) && !(r.first))].slice(0, 12);
    }
    // What is alike stands together; the first row stays first, for it is what Enter does.
    const order = [...new Set(rows.map((r) => r.group))];
    rows = order.flatMap((g) => rows.filter((r) => r.group === g));
    // Late answers must not move the choice made with the arrows.
    chosen = kept ? rows.findIndex((r) => r.name === kept.name && r.more === kept.more) : -1;
    draw();
  }

  const GROUPS = { more: 'Похожие запросы', inside: 'Сразу на сайте', answer: 'Ответ', closed: 'Недавно закрытые', open: 'Уже открыто', shelf: 'Потом', site: 'Сайты', known: 'Закладки и история', order: 'Команды', timer: 'Таймер' };
  const headOf = (group) => (group === 'find' ? say('Найти в {name}', { name: window.VelmAddress.ENGINES[state.engine].name }) : say(GROUPS[group]));

  function draw() {
    const main = chosen >= 0 ? chosen : typed.trim() ? 0 : -1;
    const old = new Set([...box.querySelectorAll('.name')].map((n) => n.textContent));
    const buttons = rows.map((r, i) => {
      const button = document.createElement('button');
      html(button, (r.tab ? '<span class="pic"><i class="dot"></i><b aria-hidden="true"></b><img alt=""></span>' : r.dot ? '<i class="dot"></i>' : '<svg><use/></svg>') + '<span class="words"><span class="name"></span></span><kbd aria-hidden="true"></kbd>');
      if (r.tab) { drawPic(button, r.tab); button.firstChild.style.setProperty('--dot', colorOf(r.tab) || '#5b7a86'); }
      else if (r.dot) button.firstChild.style.setProperty('--dot', r.dot);
      else $('use', button).setAttribute('href', '#' + r.icon);
      $('.name', button).textContent = r.name;
      if (r.more && r.more !== r.name) $('.words', button).append(Object.assign(document.createElement('small'), { textContent: r.more }));
      $('kbd', button).textContent = [r.does && say(r.does), '↵'].filter(Boolean).join(' ');
      button.tabIndex = -1;
      button.classList.toggle('chosen', i === main);
      button.onclick = r.run;
      if (!old.has(r.name)) play(button, 300, (k) => { const w = 1 - (1 - k) ** 3; button.style.opacity = w; button.style.translate = k < 1 ? `0 ${(fromBelow() ? 10 : -10) * (1 - w)}px` : ''; }, null, Math.min(i, 8) * 22);
      return button;
    });
    // A heading over every kind. Without panels the list grows upwards, and there the heading comes after its rows.
    const out = [];
    buttons.forEach((button, i) => {
      const { group } = rows[i], head = (rows[i - 1]?.group !== group || fromBelow()) && Object.assign(document.createElement('h3'), { textContent: headOf(group) });
      if (!fromBelow()) out.push(...(head ? [head] : []), button);
      else out.push(button, ...(rows[i + 1]?.group !== group ? [head] : []));
    });
    resize($('.palette'), () => {
      box.hidden = !rows.length;
      box.replaceChildren(...out);
    });
    flow(box, $('.chosen', box));
    if (main === 0) box.scrollTop = 0; else $('.chosen', box)?.scrollIntoView({ block: 'nearest' });
  }

  const asked = (text) => popup?.kind === 'palette' && text === typed;

  window.velm.on('found', (next) => {
    if (!asked(next.text)) return;
    found = next.items;
    closed = next.closed;
    shelved = next.later;
    // A visited site is completed right in the field; deleting letters must not bring it back.
    const q = typed.toLowerCase();
    site = next.site && window.VelmAddress.parseAddress(typed || 'x').kind === 'search' ? next.site : null;
    if (site && !erasing && !spoken && input.value === typed && input.selectionStart === typed.length && site.host.startsWith(q)) {
      input.value = typed + site.host.slice(typed.length);
      input.setSelectionRange(typed.length, input.value.length);
    }
    if (erasing) site = null;
    search();
  });
  window.velm.on('hints', (next) => {
    if (!asked(next.text)) return;
    hints = next.items;
    search();
  });

  input.oninput = (event) => {
    typed = input.value;
    spoken = event?.type === 'compositionend';
    untouched = false;
    erasing = !!event?.inputType?.startsWith('delete') || !!event?.isComposing;
    chosen = -1;
    rows = [];
    site = null;
    found = [];
    // The old words stay until new ones come, so the list does not blink.
    hints = typed.trim() ? hints.filter((h) => h.toLowerCase().includes(typed.trim().toLowerCase())) : [];
    search();
    send('find', typed);
  };
  // Velm itself listens (VelmVoice): the words appear while they are being said.
  window.velm.on('spoken', ({ state: step, text, last }) => {
    mic.classList.toggle('listening', step === 'on');
    input.placeholder = step === 'on' ? say('Говорите…') : step === 'failed' ? say('Не получилось услышать. Проверьте микрофон.') : say('Поиск или адрес');
    if (!text || popup?.kind !== 'palette') return;
    input.value = text;
    input.oninput({ type: 'compositionend' });
    if (last) input.focus();
  });
  // Dictated words come as one piece that keeps changing; when it is ready, it is searched like typed text.
  input.addEventListener('compositionend', (event) => { if (input.value) input.oninput(event); });
  input.onkeydown = (event) => {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!rows.length) return;
      const away = event.key === (fromBelow() ? 'ArrowUp' : 'ArrowDown');
      const at = chosen >= 0 ? chosen : typed.trim() ? 0 : -1;
      chosen = away ? (at + 1) % rows.length : at <= 0 ? rows.length - 1 : at - 1;
      draw();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const text = input.value.trim();
      if (event.ctrlKey && text) send('goNew', text);
      else if (chosen >= 0) rows[chosen]?.run();
      else if (untouched) { if (text) send('go', text); }
      else rows[0]?.run();
    }
  };

  // ---- library: bookmarks, history, downloads, settings

  const list = $('#list'), find = $('#find'), wipe = $('#wipe');
  const EMPTY = { bookmarks: 'Закладок пока нет. Откройте сайт и нажмите Ctrl + D.', later: 'Здесь будут сайты, которые вы отложите на потом.', history: 'История пуста.', downloads: 'Скачанные файлы появятся здесь.', passwords: 'Паролей пока нет. Velm предложит сохранить пароль, когда вы войдёте на сайт.', addresses: 'Адресов пока нет. Velm предложит сохранить адрес, когда вы впишете его на сайте.', cards: 'Карт пока нет. Velm предложит сохранить карту, когда вы заплатите ею на сайте.' };
  let section = '';
  const TITLES = { keys: 'Горячие клавиши', privacy: 'Приватность', licences: 'Лицензии', passwords: 'Пароли', addresses: 'Адреса', cards: 'Карты', import: 'Перенести из другого браузера', copy: 'Копия Velm' };
  const keys = { shown: null, form: null, timer: 0, hide() {} };

  // Who gets what, and whose work Velm is made of.
  const paragraphs = (...texts) => texts.map((text) => { const p = document.createElement('p'); p.className = 'note'; p.textContent = say(text); return p; });
  // Those with a name of their own can be changed (ACTS in velm.js); the rest belong to the engine and to Windows.
  const KEYS = [
    ['Поиск', ['Поиск и команды', 'search'], ['Адрес страницы', 'address'], ['Голосовой ввод', 'voice'], ['Найти на странице', 'find'], ['Следующее', '', 'F3'], ['Предыдущее', '', 'Shift', 'F3']],
    ['Вкладки', ['Новая вкладка', 'new'], ['Закрыть вкладку', 'close'], ['Вернуть закрытую вкладку', 'reopen'], ['Отложить на потом', 'later'], ['Недавние вкладки', '', 'Ctrl', 'Tab'], ['Следующая вкладка', '', 'Ctrl', 'PageDown'], ['Предыдущая вкладка', '', 'Ctrl', 'PageUp'], ['Вкладка по номеру', '', 'Ctrl', '1–9'], ['Приватное окно', 'private']],
    ['Страница', ['Назад', '', 'Alt', '←'], ['Вперёд', '', 'Alt', '→'], ['Обновить', 'reload'], ['Добавить в закладки', 'star'], ['Крупнее', '', 'Ctrl', '+'], ['Мельче', '', 'Ctrl', '−'], ['Обычный размер', '', 'Ctrl', '0'], ['Снимок страницы', 'snap'], ['Видео поверх окон', 'pip']],
    ['Окно', ['Без панелей', 'panels'], ['Свернуть или развернуть вкладки сбоку', 'fold'], ['Во весь экран', '', 'F11'], ['Два экрана', 'split'], ['Закладки', 'bookmarks'], ['История', 'history'], ['Загрузки', 'downloads'], ['Настройки', 'settings'], ['Горячие клавиши', 'keys'], ['Инструменты разработчика', 'tools']]
  ];
  // A press on a line, then the new keys. The window itself listens: it knows which ones are taken (velm.js).
  const HEARD = { on: 'Нажмите новое сочетание. Esc отменяет.', plain: 'Этим печатают текст. Добавьте Ctrl или Alt.', taken: '{name} уже занято. Попробуйте другое.', done: 'Готово' };
  let hearing = '';
  function drawChord(el, how = 'off', name = '') {
    const { id } = el.dataset, now = state.keys[id], own = now !== state.usual[id], on = how !== 'done' && how !== 'off', said = $('small', el);
    el.classList.toggle('hears', on);
    el.setAttribute('aria-pressed', String(on));
    said.textContent = how === 'off' ? '' : say(HEARD[how], { name: keysOf(name).map((k) => say(k)).join(' + ') });
    said.hidden = !said.textContent;
    $('.chord', el).replaceChildren(...keysOf(now).map((k) => Object.assign(document.createElement('kbd'), { textContent: say(k) })));
    const back = el.nextElementSibling;
    back.hidden = !own;
    back.dataset.tip = back.ariaLabel = say('Вернуть {name}', { name: keysOf(state.usual[id]).map((k) => say(k)).join(' + ') });
  }
  const stopHearing = () => { if (hearing) { hearing = ''; send('listenKey', ''); } };
  window.velm.on('heardKey', ({ id, how, name }) => {
    if (how === 'done' || how === 'off') hearing = '';
    const el = $('.keys [data-id="' + id + '"]');
    if (el) drawChord(el, how, name);
  });
  drawChords = () => {
    document.querySelectorAll('.keys [data-id]').forEach((el) => { if (!el.classList.contains('hears')) drawChord(el, $('small', el).hidden ? 'off' : 'done'); });
    const all = $('#keys-usual');
    if (all) all.hidden = Object.keys(state.keys).every((id) => state.keys[id] === state.usual[id]);
  };
  const ABOUT = {
    copy: () => send('copyState'),
    import: () => send('imports'),
    keys: () => {
      const box = document.createElement('div');
      box.className = 'keys';
      for (const [title, ...rows] of KEYS) {
        box.append(Object.assign(document.createElement('h3'), { textContent: say(title) }));
        for (const [name, id, ...keys] of rows) {
          if (id === 'voice' && !state.voice) continue;
          const line = document.createElement('div');
          if (id) {
            const el = document.createElement('button'), back = document.createElement('button');
            html(el, '<span class="what"><span></span><small role="status"></small></span><span class="chord"></span>');
            html(back, '<svg><use href="#back"/></svg>');
            $('.what span', el).textContent = say(name);
            el.dataset.id = id;
            back.className = 'ic';
            el.onclick = () => { const on = hearing !== id; hearing = on ? id : ''; send('listenKey', hearing); };
            el.onblur = () => { if (hearing === id) stopHearing(); };
            back.onclick = () => { send('usualKey', id); el.focus(); };
            line.append(el, back);
            drawChord(el);
          } else line.append(Object.assign(document.createElement('span'), { className: 'what', textContent: say(name) }), ...keys.map((k) => Object.assign(document.createElement('kbd'), { textContent: say(k) })));
          box.append(line);
        }
      }
      const all = Object.assign(document.createElement('button'), { id: 'keys-usual', className: 'plain', textContent: say('Вернуть обычные клавиши'), hidden: Object.keys(state.keys).every((id) => state.keys[id] === state.usual[id]) });
      all.onclick = () => send('usualKey', '');
      list.replaceChildren(...paragraphs('Нажмите на строку, а затем новое сочетание клавиш.'), box, all);
    },
    privacy: () => {
      const wipeSites = document.createElement('button');
      wipeSites.className = 'plain';
      wipeSites.textContent = say('Удалить данные сайтов');
      wipeSites.onclick = () => send('clearSites');
      list.replaceChildren(...paragraphs('У Velm нет своих серверов, аккаунтов и сбора статистики. Те, кто делает Velm, не получают данных о вас.', 'История, закладки, вкладки, список загрузок и настройки хранятся только на этом компьютере.', 'Сайты, которые вы открываете, видят ваш IP-адрес и могут сохранять cookie, как в любом браузере. У них свои правила.',
        'Поисковые запросы получает выбранный поисковик. Если подсказки включены, он получает и буквы по мере ввода, но без cookie.', 'Списки трекеров, отозванных сертификатов и расширений обновляются с серверов Mozilla. Эти серверы видят ваш IP-адрес.', 'Фильтры рекламы тоже приходят с серверов Mozilla, а русский и украинский список — с сервера Adblock Plus.', 'Страницы переводит этот компьютер. С серверов Mozilla скачиваются только словари, текст страницы туда не попадает.', 'Когда вы нажимаете на микрофон в поиске, вас слушает Windows, а речь распознаёт Microsoft. Velm получает только готовый текст.'), wipeSites);
    },
    licences: () => {
      const rows = [['Mozilla Gecko', 'MPL-2.0…', 'engine'], ['Onest', 'OFL-1.1', 'velm'], ['Lobe Icons, Simple Icons, Logos', 'MIT, CC0', 'velm']].map(([name, licence, file]) => {
        const el = row(name, licence);
        $('.go', el).onclick = () => send('licence', file);
        return el;
      });
      list.replaceChildren(...paragraphs('Velm собран из свободных компонентов. Нажмите, чтобы прочитать лицензии целиком.'), ...rows, ...paragraphs('Названия и логотипы сервисов принадлежат их владельцам. Velm с ними не связан и ими не одобрен.'));
    }
  };
  // ---- a copy of Velm: one page with its few lines
  const lineOf = (name, more, right) => {
    const el = document.createElement(right ? 'div' : 'button');
    el.className = 'line';
    html(el, '<span><small></small></span>');
    el.firstChild.prepend(say(name));
    $('small', el).textContent = more;
    if (right) el.append(right); else { el.setAttribute('role', 'switch'); const s = document.createElement('span'); s.className = 'switch'; s.append(document.createElement('i')); el.append(s); }
    return el;
  };
  function askWord(place, words, run) {
    const form = document.createElement('form');
    form.className = 'line ask-word';
    html(form, '<input type="password" maxlength="200" autocomplete="off" spellcheck="false"><button class="plain"></button>');
    const input = $('input', form);
    input.placeholder = input.ariaLabel = say(words);
    $('button', form).textContent = say('Готово');
    form.wrong = () => { input.value = ''; input.focus(); move(form, [0, -7, 6, -4, 2, 0].map((x) => ({ translate: x + 'px 0' })), { duration: 340 }); };
    form.onsubmit = (event) => { event.preventDefault(); run(input.value, form); };
    place.after(form);
    move(form, [{ opacity: 0, translate: '0 -8px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: settling() });
    input.focus();
    return form;
  }
  const said = (text) => { const el = $('#copy-said'); if (!el) return; el.textContent = text; move(el, [{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 320, easing: settling() }); };
  window.velm.on('copy', (it) => {
    if (section !== 'copy') return;
    const box = document.createElement('div'), week = lineOf('Копия каждую неделю', it.last ? say('Последняя: {day}', { day: Date.now() - it.last < 1728e5 ? dayName(it.last).toLowerCase() : dayName(it.last) }) : say('Копий пока нет')), word = act(it.locked ? 'Убрать' : 'Задать пароль'), keysOf_ = lineOf('Пароли в копии', say(it.locked ? 'Есть. Открыть их можно только вашим паролем' : 'Нет. Чтобы добавить, задайте для них пароль'), word), told = $('#copy-said')?.textContent || '';
    box.className = 'copy-box';
    week.setAttribute('aria-checked', String(it.on));
    week.onclick = () => send('copyOn', !it.on);
    word.onclick = () => {
      if (it.locked) return send('copyLock', '');
      if ($('.ask-word', box)) return $('.ask-word input', box).focus();
      askWord(keysOf_, 'Пароль для копии, от 8 знаков', (value, form) => (value.length < 8 ? form.wrong() : send('copyLock', value)));
    };
    box.append(week, keysOf_);
    const acts = document.createElement('div'), now = act('Сделать сейчас', () => { now.disabled = true; send('copyNow'); });
    acts.className = 'acts';
    now.classList.add('main');
    acts.append(now, act('Вернуть из копии', () => send('copyBack')), act('Открыть папку', () => send('copyFolder')));
    const say_ = Object.assign(document.createElement('p'), { id: 'copy-said', className: 'note', textContent: told });
    say_.setAttribute('role', 'status');
    list.replaceChildren(...paragraphs('Закладки, настройки и полка «Потом» в одном файле. Он лежит в папке «Документы», в Velm. Хранятся три последние копии.'), box, acts, say_, ...(it.locked ? paragraphs('Забытый пароль копии вернуть нельзя.') : []));
  });
  window.velm.on('copyMade', (how) => { if (section === 'copy') said(say(how === 'done' ? 'Копия готова' : 'Не получилось сохранить копию')); });
  window.velm.on('copyBack', (got) => {
    if (section !== 'copy') return;
    const form = $('.ask-word.back', list);
    if (got === 'wrong') return form?.wrong();
    if (got === 'password') {
      form?.remove();
      const box = askWord($('.copy-box', list), 'Пароль от этой копии', (value) => value && send('copyBack', { password: value }));
      box.classList.add('back');
      const no = act('Без паролей', () => send('copyBack', { without: true }));
      no.type = 'button';
      return box.append(no);
    }
    form?.remove();
    if (got === 'file') return said(say('Это не копия Velm'));
    const what = [['marks', 'Закладки'], ['later', 'Потом'], ['passwords', 'Пароли']].filter(([k]) => got[k]).map(([k, name]) => say(name) + ' ' + few.format(got[k]));
    if (got.settings) what.push(say('Настройки'));
    said(what.length ? say('Вернулось: {what}', { what: what.join(' · ') }) : say('Все уже есть в Velm'));
  });
  $('#languages').append(...Object.entries({ auto: 'Как в системе', ...window.VelmLang.LANGUAGES }).map(([code, name]) => {
    const b = document.createElement('button');
    Object.assign(b.dataset, { set: 'language', value: code });
    b.setAttribute('role', 'option');
    html(b, '<span></span><svg><use href="#done"/></svg>');
    b.firstChild.textContent = name;
    if (code === 'auto') fixed.push(() => { b.firstChild.textContent = say(name); });
    return b;
  }));

  $('.tongue').append(...Object.entries({ auto: 'Как в системе', ...window.VelmLang.LANGUAGES }).map(([code, name]) => {
    const b = document.createElement('button');
    Object.assign(b.dataset, { set: 'language', value: code });
    b.setAttribute('role', 'radio');
    b.textContent = name;
    if (code === 'auto') fixed.push(() => { b.textContent = say(name); });
    return b;
  }));
  $('#engines').append(...[...window.VelmAddress.ORDER, 'own'].map((code) => {
    const b = document.createElement('button');
    if (code === 'own') b.id = 'pick-own'; else Object.assign(b.dataset, { set: 'engine', value: code });
    b.setAttribute('role', 'option');
    html(b, '<span></span><svg><use href="#done"/></svg>');
    if (code === 'own') fixed.push(() => { b.firstChild.textContent = state.ownEngine?.name || say('Свой поиск'); }); else b.firstChild.textContent = window.VelmAddress.ENGINES[code].name;
    return b;
  }));
  // A list which opens from its button: the languages, the search engines.
  function dropList(language, languages) {
  function open(on, focus = true) {
    if (languages.hidden === !on) return false;
    language.setAttribute('aria-expanded', String(on));
    languages.getAnimations().forEach((a) => a.cancel());
    if (on) {
      const card = $('.library').getBoundingClientRect(), at = language.getBoundingClientRect(), scale = card.width / $('.library').offsetWidth || 1;

      languages.style.right = (card.right - at.right) / scale + 'px';
      languages.hidden = false;
      // Without room below it opens upwards.
      const below = (at.bottom - card.top) / scale + 6, up = below + languages.offsetHeight > $('.library').offsetHeight - 8;
      languages.style.top = (up ? Math.max(8, (at.top - card.top) / scale - 6 - languages.offsetHeight) : below) + 'px';
      languages.style.transformOrigin = up ? '100% 100%' : '';
      move(languages, [{ opacity: 0, scale: '.9 .6' }, { opacity: 1, scale: '1 1' }], { duration: 380, easing: spring() });
      $('[aria-checked=true]', languages)?.focus();
    } else {
      const gone = move(languages, [{ opacity: 1, scale: '1 1' }, { opacity: 0, scale: '.95 .8' }], { duration: 130, easing: 'ease-in' });
      if (gone) gone.onfinish = () => { languages.hidden = true; }; else languages.hidden = true;
      if (focus) language.focus({ focusVisible: false });
    }
    return true;
  }
  language.onclick = () => open(languages.hidden);
  languages.addEventListener('click', () => open(false));
  $('#settings .lines').addEventListener('scroll', () => open(false, false));
  document.addEventListener('mousedown', (event) => { if (!languages.contains(event.target) && !language.contains(event.target)) open(false, false); });
  languages.onkeydown = (event) => {
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key], all = [...languages.children];
    if (!by) return;
    event.preventDefault();
    all[(all.indexOf(document.activeElement) + by + all.length) % all.length].focus();
  };
  return open;
  }
  const openLanguages = dropList($('#language'), $('#languages')), openEngines = dropList($('#engine'), $('#engines'));
  // One's own search: its few fields open under the line. The address is taken only with %s in it.
  const ownForm = $('#own-engine');
  $('#pick-own').onclick = () => {
    const it = state.ownEngine;
    if (it && state.engine !== 'own') send('set', { key: 'engine', value: 'own' });
    if (!ownForm.hidden) return ownForm.elements.name.focus();
    for (const name of ['name', 'word', 'url']) ownForm.elements[name].value = it?.[name] || '';
    $('#own-drop').textContent = say(it ? 'Убрать' : 'Отмена');
    ownForm.hidden = false;
    move(ownForm, [{ opacity: 0, translate: '0 -8px' }, { opacity: 1, translate: '0 0' }], { duration: 380, easing: spring() });
    ownForm.scrollIntoView({ block: 'nearest' });
    ownForm.elements[it ? 'url' : 'name'].focus();
  };
  $('#own-drop').onclick = () => { ownForm.hidden = true; if (state.ownEngine) send('ownEngine', null); $('#engine').focus({ focusVisible: false }); };
  ownForm.onsubmit = (event) => {
    event.preventDefault();
    const [name, word, url] = ['name', 'word', 'url'].map((n) => ownForm.elements[n].value), it = window.VelmAddress.ownFrom({ name, word, url });
    const bad = !it && ownForm.elements[/\s/.test(word.trim()) ? 'word' : 'url'];
    if (bad) { bad.classList.add('wrong'); bad.focus(); return void move(bad, [{ translate: '0' }, { translate: '-6px' }, { translate: '5px' }, { translate: '-3px' }, { translate: '0' }], { duration: 320 }); }
    ownForm.hidden = true;
    send('ownEngine', it);
    $('#engine').focus({ focusVisible: false });
  };
  ownForm.oninput = (event) => event.target.classList.remove('wrong');
  window.velmEscape = () => openLanguages(false) || openEngines(false) || openTongues('') || (popup?.kind === 'library' && section === 'settings' && !!find.value && (find.value = '', find.oninput(), true));
  window.VelmSettings.start(find);

  for (const id of ['from', 'to']) $('#' + id).onclick = () => openTongues(tongueList === id ? '' : id);
  window.velm.on('tongues', (next) => { tongues = next; });
  // Arrows walk through the languages, a letter goes to the next one which starts with it.
  $('#tongues').onkeydown = (event) => {
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key], all = [...$('#tongues').children], at = all.indexOf(document.activeElement);
    const next = by ? all[(at + by + all.length) % all.length]
      : event.key.length === 1 && event.key !== ' ' && [...all.slice(at + 1), ...all].find((b) => b.textContent.toLowerCase().startsWith(event.key.toLowerCase()));
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  const invite = () => { find.placeholder = section === 'history' ? say('Найти в истории') : section === 'settings' ? say('Найти настройку') : section === 'passwords' ? say('Найти сайт или логин') : section === 'addresses' ? say('Найти адрес') : section === 'cards' ? say('Найти карту') : section === 'later' ? say('Найти на полке') : say('Найти в закладках'); };
  // Passwords, addresses and cards are one place with three parts.
  const VAULT = ['passwords', 'addresses', 'cards'], vault = $('#vault');
  vault.querySelectorAll('button').forEach((b) => { b.onclick = () => section !== b.dataset.vault && openSection(b.dataset.vault, apart); });
  fixed.push(invite); // the language is changed right here, with the field in sight
  let apart = false;
  function openSection(name, inside = false) {
    const [, chapter] = name.split('/'); // "settings/tabs" opens that chapter
    // From a section to the next one the content goes the way the highlight goes.
    const order = [...document.querySelectorAll('[data-section]')].map((b) => b.dataset.section).concat(VAULT.slice(1)), from = order.indexOf(section), known = $('.library').classList.contains('rested');
    name = section = name.split('/')[0];
    const goes = order.indexOf(name), way = !known || from === goes ? 0 : goes < 0 || (from >= 0 && goes > from) ? 1 : -1;
    languages.hidden = true;
    // What the settings lead to stays in their card.
    apart = name === 'settings' || !!ABOUT[name] && name !== 'import' || (apart && inside);
    const card = $('.library'), other = card.classList.contains('sett') !== (name === 'settings');
    card.classList.toggle('apart', apart);
    card.classList.toggle('sett', name === 'settings');
    if (TITLES[name]) $('nav h2', card).textContent = say(TITLES[name]);
    document.querySelectorAll('[data-section]').forEach((b) => b.classList.toggle('on', b.dataset.section === (name === 'import' ? 'bookmarks' : ABOUT[name] ? 'settings' : VAULT.includes(name) ? 'passwords' : name)));
    vault.hidden = !VAULT.includes(name);
    vault.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.vault === name)));
    if (!vault.hidden) flow(vault, $('[aria-checked=true]', vault));
    flow($('.library nav'), $('.library nav .on'));
    if (other && known) move(find, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    move($(name === 'settings' ? '#settings .lines' : '#list'), [{ opacity: 0, translate: way ? way * 22 + 'px 0' : '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: way ? 340 : 260, easing: way ? settling() : 'ease-out' });
    keys.shown = keys.form = null;
    find.hidden = !['bookmarks', 'later', 'history', 'settings', ...VAULT].includes(name);
    find.value = '';
    invite();
    list.hidden = name === 'settings';
    $('#settings').hidden = name !== 'settings';
    if (name === 'settings') { window.VelmSettings.show(chapter || (inside ? undefined : 'general'), '', !inside); window.VelmSettings.draw(); }
    $('.library footer').hidden = !['history', 'bookmarks', 'downloads', ...VAULT].includes(name);
    wipe.hidden = name !== 'history' && name !== 'downloads';
    $('#open-folder').hidden = name !== 'downloads';
    $('#add-pass').hidden = !VAULT.includes(name);
    $('#add-pass').lastChild.textContent = say(name === 'addresses' ? 'Добавить адрес' : name === 'cards' ? 'Добавить карту' : 'Добавить пароль');
    $('#new-folder').hidden = name !== 'bookmarks';
    $('#bring-marks').hidden = name !== 'bookmarks' && name !== 'passwords';
    calm();
    list.replaceChildren();
    if (ABOUT[name]) ABOUT[name]();
    else if (name !== 'settings') ask();
    if (!find.hidden) find.focus();
  }

  const ask = () => send('library', { section, q: find.value });
  const calm = () => { wipe.textContent = section === 'downloads' ? say('Очистить список') : say('Очистить историю'); };
  find.oninput = () => (section === 'settings' ? window.VelmSettings.show(undefined, find.value) : ask());
  document.querySelectorAll('[data-section]').forEach((b) => { b.onclick = () => openSection(b.dataset.section, !!b.closest('#settings, .to-settings')); });
  wipe.onclick = () => {
    if (section === 'downloads') return send('clearLoads'); // the files stay where they are
    wipeForm();
  };
  // What to clear and for how long. It stands in the place of the list, as the form of a password does.
  const cleared = { span: 'hour', what: new Set(['history']) };
  function wipeForm() {
    const form = keys.form = document.createElement('form');
    form.className = 'key-form wiping';
    html(form, '<h3></h3><div class="seg" role="radiogroup"></div><div class="whats"></div><div class="acts"><span class="gap"></span></div>');
    $('h3', form).textContent = say('Что очистить');
    const seg = $('.seg', form), go = act('Очистить'), back = act('Отмена', () => leave());
    seg.append(...[['hour', 'Час'], ['day', 'День'], ['all', 'Всё время']].map(([id, name]) => {
      const b = document.createElement('button');
      Object.assign(b, { type: 'button', textContent: say(name), onclick: () => { cleared.span = id; for (const x of seg.querySelectorAll('button')) x.setAttribute('aria-checked', String(x === b)); flow(seg, b); } });
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(cleared.span === id));
      return b;
    }));
    $('.whats', form).append(...[['history', 'История', 'Страницы, на которых вы были, и закрытые вкладки'], ['signed', 'Вход на сайтах', 'На сайтах придётся войти заново'], ['pictures', 'Сохранённые картинки', 'Место освободится, но сайты сначала откроются медленнее']].map(([id, name, more]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'line';
      b.setAttribute('role', 'switch');
      html(b, '<span><small></small></span><span class="switch"><i></i></span>');
      b.firstChild.prepend(say(name));
      $('small', b).textContent = say(more);
      const show = () => { b.setAttribute('aria-checked', String(cleared.what.has(id))); go.disabled = !cleared.what.size; };
      b.onclick = () => { if (!cleared.what.delete(id)) cleared.what.add(id); show(); };
      show();
      return b;
    }));
    const leave = form.leave = () => { keys.form = null; find.hidden = false; $('.library footer').hidden = false; list.look = ''; list.replaceChildren(); ask(); find.focus(); };
    back.type = 'button';
    go.classList.add('main');
    $('.acts', form).append(back, go);
    form.onsubmit = (event) => { event.preventDefault(); go.disabled = true; send('wipe', { span: cleared.span, what: [...cleared.what] }); };
    find.hidden = true;
    $('.library footer').hidden = true;
    list.replaceChildren(form);
    flow(seg, $('[aria-checked=true]', seg));
    move(form, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: settling() });
    go.focus({ focusVisible: false });
  }
  window.velm.on('wiped', () => { if (keys.form?.classList.contains('wiping')) keys.form.leave(); });
  $('#bring-marks').onclick = () => openSection('import', apart);

  // What to bring is chosen once for all browsers; in the list and in the greeting it is the same.
  const KINDS = [['marks', 'Закладки'], ['history', 'История'], ['passwords', 'Пароли'], ['signed', 'Вход на сайтах']], bring = new Set(KINDS.map(([k]) => k));
  const few = new Intl.NumberFormat('ru');
  const counted = (count) => KINDS.filter(([k]) => count[k]).map(([k, name]) => say(name) + ' ' + few.format(count[k])).join(' · ');
  function kindChips(browsers) {
    const box = document.createElement('div');
    box.className = 'tongue kinds';
    box.append(...KINDS.filter(([k]) => browsers.some((b) => b.count[k])).map(([k, name]) => {
      const b = document.createElement('button');
      b.setAttribute('role', 'checkbox');
      b.setAttribute('aria-checked', String(bring.has(k)));
      b.textContent = say(name);
      b.onclick = () => { if (bring.has(k)) bring.delete(k); else bring.add(k); b.setAttribute('aria-checked', String(bring.has(k))); };
      return b;
    }));
    return box;
  }
  const openedAt = (time) => { const day = dayName(time); return day === say('Сегодня') ? say('открывали сегодня') : day === say('Вчера') ? say('открывали вчера') : say('открывали {day}', { day }); };
  window.velm.on('imports', (browsers) => {
    const greeting = popup?.kind === 'welcome', box = greeting ? $('#welcome-marks') : list;
    if (!greeting && section !== 'import') return;
    if (!browsers.length) return box.replaceChildren(...paragraphs('Других браузеров не нашлось.'));
    box.replaceChildren(...(greeting ? [] : paragraphs('Velm скопирует выбранное к себе. В другом браузере ничего не изменится.')), kindChips(browsers), ...browsers.map(({ name, count, person, number: no, opened }, at) => {
      const el = row([name, person || (no && say('профиль {n}', { n: no })), no && opened && openedAt(opened)].filter(Boolean).join(', '), counted(count)), go = $('.go', el), act = Object.assign(document.createElement('span'), { className: 'bring', textContent: say('Перенести') });
      el.dataset.at = at;
      el.classList.add('source');
      go.append(act);
      go.onclick = () => {
        if (!bring.size) return;
        go.disabled = true;
        act.remove();
        $('.meta', el).textContent = say('Переношу…');
        send('import', { at, what: [...bring] });
      };
      return el;
    }));
  });
  window.velm.on('imported', ({ at, added, wrong }) => {
    const el = $('[data-at="' + at + '"]', popup?.kind === 'welcome' ? $('#welcome-marks') : list);
    if (!el) return;
    const got = counted(added), lost = wrong.length ? say('Не удалось: {what}', { what: KINDS.filter(([k]) => wrong.includes(k)).map(([, name]) => say(name)).join(', ') }) : '';
    $('.meta', el).textContent = [got ? say('Перенесено: {what}', { what: got }) : lost ? '' : say('Все уже есть в Velm'), lost].filter(Boolean).join('. ');
    move($('.meta', el), [{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: spring() });
  });

  window.velm.on('changed', (what) => { if (what === section && popup?.kind === 'library' && !keys.form && !naming) ask(); });
  window.velm.on('library', (next) => {
    if (keys.form || naming || next.section !== section || next.q !== (find.hidden ? '' : find.value.trim().toLowerCase())) return;
    const look = JSON.stringify(next);
    if (section !== 'downloads' && list.firstChild && list.look === look) return; // told twice about one change: what is still moving goes on
    list.look = look;
    if (!next.items.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      html(p, '<svg aria-hidden="true"><use/></svg><span></span>');
      $('use', p).setAttribute('href', '#' + (next.q ? 'lens' : { bookmarks: 'ribbon', later: 'later', history: 'clock', downloads: 'down', passwords: 'key', addresses: 'house', cards: 'purse' }[section]));
      p.lastChild.textContent = next.q ? say('Ничего не нашлось.') : say(EMPTY[section]);
      list.replaceChildren(p);
    } else if (section === 'downloads') drawDownloads(next.items);
    else if (VAULT.includes(section)) drawKeys(next.items);
    else drawPages(next.items);
  });

  function row(title, meta) {
    const el = document.createElement('div');
    el.className = 'row';
    html(el, '<button class="go"><span class="title"></span><span class="meta"></span></button>');
    $('.title', el).textContent = title;
    $('.meta', el).textContent = meta;
    return el;
  }

  function tool(el, icon, label, run) {
    const button = document.createElement('button');
    button.className = 'ic ' + icon;
    button.title = label;
    button.setAttribute('aria-label', label);
    html(button, '<svg><use/></svg>');
    $('use', button).setAttribute('href', '#' + icon);
    button.onclick = run;
    el.append(button);
  }

  function dayName(time) {
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(time).setHours(0, 0, 0, 0)) / 864e5);
    return days === 0 ? say('Сегодня') : days === 1 ? say('Вчера') : new Date(time).toLocaleDateString(state.lang, { day: 'numeric', month: 'long', ...(days > 300 ? { year: 'numeric' } : {}) });
  }

  // Today is told by the part of the day: people remember "it was in the morning", not the minutes.
  function partName(time) {
    if (Date.now() - time < 36e5) return say('За последний час');
    if (dayName(time) !== say('Сегодня')) return dayName(time);
    const h = new Date(time).getHours();
    return say(h < 5 ? 'Сегодня ночью' : h < 12 ? 'Сегодня утром' : h < 18 ? 'Сегодня днём' : 'Сегодня вечером');
  }

  // The sign of the site, as on its tab: the icon, else its first letter.
  // ---- passwords. The password itself comes only when it is asked for, and is hidden again after half a minute.
  const MASK = '••••••••••';
  const act = (name, run) => Object.assign(document.createElement('button'), { className: 'plain', textContent: say(name), onclick: run });
  function hideKey() {
    clearTimeout(keys.timer);
    const el = keys.shown && list.querySelector('.pass.open .secret-word');
    if (el) { el.textContent = el.mask || MASK; el.classList.remove('seen'); }
    keys.shown = null;
  }
  keys.hide = hideKey;
  function drawKeys(items) {
    const face = new Map(items.filter((i) => i.face !== undefined).map((i) => [i.site, i.face])), before = closing && new Map([...list.children].map((el) => [el.dataset.key, el.offsetTop]));
    const opened = list.querySelector('.pass.open')?.dataset.key;
    closing = false;
    const out = items.map((item) => {
      const el = item.kind ? row(item.title, item.kind === 'cards' ? [until(item), item.name].filter(Boolean).join(' · ') : item.more) : row(item.host, item.user || say('Без логина')), go = $('.go', el);
      el.classList.add('pass');
      el.dataset.key = item.id;
      if (item.kind) { const s = document.createElement('span'); s.className = 'sign drawn'; html(s, '<svg><use/></svg>'); $('use', s).setAttribute('href', item.kind === 'cards' ? '#purse' : '#house'); go.prepend(s); } else go.prepend(signOf(item, face.get(item.site)));
      if (item.kind === 'cards' && old(item)) $('.meta', go).after(Object.assign(document.createElement('span'), { className: 'weak', textContent: say('Срок вышел') }));
      if (item.same > 1 || item.plain) $('.meta', go).after(Object.assign(document.createElement('span'), { className: 'weak', textContent: say(item.same > 1 ? 'Повтор' : 'Слабый') }));
      go.setAttribute('aria-expanded', 'false');
      go.onclick = () => openKey(el, item);
      if (item.kind === 'cards') tool(el, 'copy', say('Скопировать номер'), () => send('cardCopy', item.id)); else if (!item.kind) tool(el, 'copy', say('Скопировать пароль'), () => send('passCopy', { id: item.id, what: 'password' }));
      return el;
    });
    keys.shown = null;
    list.replaceChildren(...out);
    const again = opened && out.findIndex((el) => el.dataset.key === opened);
    if (again >= 0 && opened) openKey(out[again], items[again], true);
    if (before) for (const el of out) { const by = before.get(el.dataset.key) - el.offsetTop; if (by) move(el, [{ translate: `0 ${by}px` }, { translate: '0 0' }], { duration: 380, easing: spring() }); }
  }
  const until = (c) => (c.month && c.year ? String(c.month).padStart(2, '0') + ' / ' + String(c.year).slice(-2) : ''), old = (c) => c.month && c.year && new Date(c.year, c.month, 1) <= new Date();
  const FIELDS = { name: 'Имя и фамилия', tel: 'Телефон', email: 'Почта', 'street-address': 'Улица, дом, квартира', 'address-level2': 'Город', 'postal-code': 'Индекс', 'cc-number': 'Номер карты', 'cc-name': 'Имя на карте', date: 'Срок карты' };
  // What an address or a card shows when it is open.
  function insideOf(item) {
    const box = document.createElement('div'), acts = document.createElement('div');
    box.className = 'inside';
    acts.className = 'acts';
    const line = (name, value, secret) => { const el = document.createElement('div'); el.className = 'field-of'; html(el, '<small></small><span></span>'); $('small', el).textContent = say(name); const v = $('span', el); v.textContent = value; v.className = secret ? 'secret-word' : 'user'; box.append(el); return el; };
    if (item.kind === 'cards') {
      const number = line('Номер карты', '•••• •••• •••• ' + item.tail, true);
      $('.secret-word', number).mask = '•••• •••• •••• ' + item.tail;
      tool(number, 'eye', say('Показать номер'), () => (keys.shown === item.id ? hideKey() : send('cardShow', item.id)));
      tool(number, 'copy', say('Скопировать номер'), () => send('cardCopy', item.id));
      if (until(item)) line('Срок карты', until(item));
      if (item.name) line('Имя на карте', item.name);
    } else for (const [k, v] of Object.entries(item.fields)) if (v) line(FIELDS[k], v);
    const drop = act('Удалить', () => {
      if (!drop.classList.contains('sure')) { drop.classList.add('sure'); drop.textContent = say(item.kind === 'cards' ? 'Удалить эту карту?' : 'Удалить этот адрес?'); return; }
      closing = true;
      send('formDrop', { kind: item.kind, id: item.id });
    });
    drop.onblur = () => { drop.classList.remove('sure'); drop.textContent = say('Удалить'); };
    acts.append(act('Изменить', () => vaultForm(item.kind, item)), drop);
    box.append(acts);
    return box;
  }
  function vaultForm(kind, item) {
    hideKey();
    const form = keys.form = document.createElement('form'), wrong = Object.assign(document.createElement('p'), { className: 'wrong' }), acts = document.createElement('div'), cards = kind === 'cards', inputs = {};
    form.className = 'key-form';
    form.append(Object.assign(document.createElement('h3'), { textContent: say(cards ? (item ? 'Изменить карту' : 'Новая карта') : item ? 'Изменить адрес' : 'Новый адрес') }));
    const field = (name, up) => { const el = document.createElement('label'), input = inputs[name] = document.createElement('input'); el.append(Object.assign(document.createElement('small'), { textContent: say(FIELDS[name]) }), input); input.name = name; input.maxLength = 300; input.autocomplete = 'off'; input.spellcheck = false; up.append(el); return input; };
    const pair = (...names) => { const el = document.createElement('div'); el.className = 'two'; names.forEach((n) => field(n, el)); form.append(el); };
    if (cards) {
      field('cc-number', form); pair('date', 'cc-name');
      const number = inputs['cc-number'], { date } = inputs;
      number.inputMode = date.inputMode = 'numeric';
      number.placeholder = item ? '•••• •••• •••• ' + item.tail : '0000 0000 0000 0000';
      date.placeholder = '09 / 28';
      // In fours, as on the card itself; the slash comes by itself.
      const shape = (input, how) => input.addEventListener('input', (e) => { if (input.selectionStart !== input.value.length || e.inputType?.startsWith('delete')) return; input.value = how(input.value.replace(/\D/g, '')); });
      shape(number, (d) => d.slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 '));
      shape(date, (d) => (d.length > 1 ? d.slice(0, 2) + ' / ' + (d.length > 4 ? d.slice(2, 6) : d.slice(2, 4)) : d));
      if (item) { date.value = until(item); inputs['cc-name'].value = item.name; }
      form.append(Object.assign(document.createElement('p'), { className: 'hint', textContent: say('Код с обратной стороны Velm не хранит: его вводят каждый раз.') }));
    } else {
      field('name', form); pair('tel', 'email'); field('street-address', form); pair('address-level2', 'postal-code');
      if (item) for (const k in inputs) inputs[k].value = item.fields[k].replace(/\n/g, ', ');
    }
    acts.className = 'acts';
    const save = act('Сохранить'), back = act('Отмена', () => form.leave());
    back.type = 'button';
    save.classList.add('main');
    acts.append(Object.assign(document.createElement('span'), { className: 'gap' }), back, save);
    form.append(wrong, acts);
    const first = Object.values(inputs)[0], WHERE = { empty: [first, 'Впишите хотя бы одно поле'], number: [inputs['cc-number'], 'В номере карты ошибка. Проверьте цифры.'], date: [inputs.date, 'Впишите срок, например 09 / 28'], lost: [first, 'Не получилось сохранить'] };
    form.leave = () => { keys.form = null; vault.hidden = find.hidden = false; $('.library footer').hidden = false; list.look = ''; list.replaceChildren(); ask(); find.focus(); };
    form.say = (what) => { const [input, words] = WHERE[what] || []; wrong.textContent = words ? say(words) : ''; if (input) { move(form, [0, -7, 6, -4, 2, 0].map((x) => ({ translate: x + 'px 0' })), { duration: 340 }); input.focus(); } };
    form.oninput = () => { wrong.textContent = ''; };
    form.onsubmit = (event) => { event.preventDefault(); send('formSave', { kind, id: item?.id, fields: Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value])) }); };
    vault.hidden = find.hidden = true;
    $('.library footer').hidden = true;
    list.replaceChildren(form);
    move(form, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: settling() });
    first.focus();
  }
  // One is open at a time: what is under it makes room.
  function openKey(el, item, quiet) {
    const was = list.querySelector('.pass.open'), rows = [...list.children], tops = rows.map((r) => r.offsetTop);
    hideKey();
    if (was) { was.classList.remove('open'); $('.go', was).setAttribute('aria-expanded', 'false'); $('.inside', was)?.remove(); }
    if (was !== el && item.kind) {
      const box = insideOf(item);
      el.append(box);
      el.classList.add('open');
      $('.go', el).setAttribute('aria-expanded', 'true');
      if (!quiet) { move(box, [{ opacity: 0, translate: '0 -10px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: settling() }); el.scrollIntoView({ block: 'nearest' }); }
    } else if (was !== el) {
      const box = document.createElement('div');
      box.className = 'inside';
      html(box, '<div class="field-of"><small></small><span class="user"></span></div><div class="field-of"><small></small><span class="secret-word"></span></div><div class="acts"></div>');
      const [user, word] = box.querySelectorAll('.field-of');
      $('small', user).textContent = say('Логин');
      $('small', word).textContent = say('Пароль');
      $('.user', user).textContent = item.user || say('Без логина');
      $('.secret-word', word).textContent = MASK;
      if (item.same > 1 || item.plain) word.after(Object.assign(document.createElement('p'), { className: 'why', textContent: item.same > 1 ? say('Такой же пароль на других сайтах: {n}. Если один узнают, откроются все.', { n: item.same - 1 }) : say('Пароль слишком короткий или простой, его легко подобрать.') }));
      if (item.user) tool(user, 'copy', say('Скопировать логин'), () => send('passCopy', { id: item.id, what: 'user' }));
      tool(word, 'eye', say('Показать пароль'), () => (keys.shown === item.id ? hideKey() : send('passShow', item.id)));
      tool(word, 'copy', say('Скопировать пароль'), () => send('passCopy', { id: item.id, what: 'password' }));
      const drop = act('Удалить', () => {
        if (!drop.classList.contains('sure')) { drop.classList.add('sure'); drop.textContent = say('Удалить этот пароль?'); return; }
        closing = true;
        send('passDrop', item.id);
      });
      drop.onblur = () => { drop.classList.remove('sure'); drop.textContent = say('Удалить'); };
      $('.acts', box).append(act('Открыть сайт', () => send('visit', { url: item.url, fresh: true })), act('Изменить', () => keyForm(item)), drop);
      el.append(box);
      el.classList.add('open');
      $('.go', el).setAttribute('aria-expanded', 'true');
      if (!quiet) { move(box, [{ opacity: 0, translate: '0 -10px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: settling() }); el.scrollIntoView({ block: 'nearest' }); }
    }
    if (!quiet) rows.forEach((r, i) => { const by = tops[i] - r.offsetTop; if (by) move(r, [{ translate: `0 ${by}px` }, { translate: '0 0' }], { duration: 340, easing: settling() }); });
  }
  const WRONG = { site: 'Впишите адрес сайта, например example.com', password: 'Впишите пароль', twin: 'Для этого сайта такой логин уже есть' };
  function keyForm(item) {
    hideKey();
    const form = keys.form = document.createElement('form');
    form.className = 'key-form';
    html(form, '<h3></h3><label><small></small><input name="site" maxlength="500" autocomplete="off" spellcheck="false"></label><label><small></small><input name="user" maxlength="500" autocomplete="off" spellcheck="false"></label><label><small></small><input name="password" type="password" maxlength="1000" autocomplete="new-password" spellcheck="false"></label><p class="wrong" aria-live="polite"></p><div class="acts"></div>');
    $('h3', form).textContent = say(item ? 'Изменить пароль' : 'Новый пароль');
    const [site, user, word] = form.querySelectorAll('input'), wrong = $('.wrong', form);
    form.querySelectorAll('label small').forEach((s, i) => { s.textContent = say(['Сайт', 'Логин', 'Пароль'][i]); });
    site.placeholder = 'example.com';
    if (item) { site.value = item.host; site.readOnly = true; user.value = item.user; word.placeholder = say('Оставьте пустым, если пароль прежний'); }
    const make = act('Придумать надёжный', () => send('passMake')), see = document.createElement('span');
    make.type = 'button';
    word.parentNode.classList.add('with-eye');
    tool(word.parentNode, 'eye', say('Показать пароль'), () => { word.type = word.type === 'password' ? 'text' : 'password'; word.focus(); });
    $('.ic', form).type = 'button';
    const save = act('Сохранить'), back = act('Отмена', () => leave());
    back.type = 'button';
    save.classList.add('main');
    see.className = 'gap';
    $('.acts', form).append(make, see, back, save);
    const leave = () => { keys.form = null; vault.hidden = find.hidden = false; $('.library footer').hidden = false; list.look = ''; list.replaceChildren(); ask(); find.focus(); };
    form.leave = leave;
    form.say = (what) => { wrong.textContent = what ? say(WRONG[what]) : ''; if (what) { move(form, [0, -7, 6, -4, 2, 0].map((x) => ({ translate: x + 'px 0' })), { duration: 340 }); (what === 'site' ? site : what === 'twin' ? user : word).focus(); } };
    form.oninput = () => { wrong.textContent = ''; };
    form.onsubmit = (event) => { event.preventDefault(); send('passSave', { id: item?.id, site: site.value, user: user.value, password: word.value }); };
    vault.hidden = find.hidden = true;
    $('.library footer').hidden = true;
    list.replaceChildren(form);
    move(form, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: settling() });
    (item ? user : site).focus();
  }
  $('#add-pass').onclick = () => (section === 'passwords' ? keyForm() : vaultForm(section));
  window.velm.on('pass', ({ id, password }) => {
    const el = list.querySelector('.pass.open');
    if (password == null || el?.dataset.key !== id || popup?.kind !== 'library') return;
    const word = $('.secret-word', el);
    word.textContent = password;
    word.classList.add('seen');
    move(word, [{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    keys.shown = id;
    keys.timer = setTimeout(hideKey, 30000);
  });
  window.velm.on('passCopied', ({ id, what }) => {
    const el = [...list.children].find((r) => r.dataset.key === id);
    if (!el) return;
    const buttons = [...el.querySelectorAll('.ic.copy')].filter((b) => (what === 'user') === !!b.closest('.field-of')?.querySelector('.user'));
    for (const b of buttons) {
      $('use', b).setAttribute('href', '#done');
      b.classList.add('did');
      clearTimeout(b.back);
      b.back = setTimeout(() => { $('use', b).setAttribute('href', '#copy'); b.classList.remove('did'); }, 1400);
    }
  });
  window.velm.on('passMade', (password) => { const word = keys.form?.querySelector('[name=password]'); if (!word) return; word.value = password; word.type = 'text'; word.focus(); keys.form.say(''); });
  window.velm.on('passSaved', (wrong) => { if (!keys.form) return; if (wrong) keys.form.say(wrong); else keys.form.leave(); });

  let closing = false; // a row was just removed: the rest slide into its place

  let naming = null, fresh = ''; // the name of a bookmark being changed; a folder just made
  const unrolled = new Set(); // sites of the history whose pages are shown
  window.velm.on('madeFolder', (id) => { fresh = id; closing = true; list.scrollTop = 0; });
  // Under its own name in the row: Enter keeps it, Esc leaves it as it was.
  function rename(el, item) {
    if (naming) return;
    const input = naming = document.createElement('input'), go = $('.go', el), was = item.title || item.host || '';
    const done = (keep) => {
      if (naming !== input) return;
      naming = null;
      const title = input.value.trim();
      list.look = '';
      if (keep && title && title !== was) send('nameMark', { id: item.id, title }); else ask();
    };
    input.className = 'naming';
    input.value = was;
    input.maxLength = 300;
    input.spellcheck = false;
    input.ariaLabel = say('Название');
    input.onkeydown = (event) => { if (event.isComposing) return; if (event.key === 'Enter') done(true); else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); done(false); } };
    input.onblur = () => done(true);
    el.classList.add('names');
    go.tabIndex = -1;
    el.append(input);
    input.select();
    input.focus();
  }
  // A bookmark is carried by the mouse: beside another one or into a folder.
  function carryMark(el, item) {
    const go = $('.go', el);
    go.onpointerdown = (down) => {
      if (down.button || naming || find.value) return;
      const start = list.scrollTop, scale = el.getBoundingClientRect().width / el.offsetWidth || 1;
      const left = el.getBoundingClientRect().left;
      let on = false, x = down.clientX, y = down.clientY, spot = null, turn = 0;
      const aim = () => {
        const rows = [...list.children].filter((r) => r !== el && r.dataset.id), hit = rows.find((r) => { const b = r.getBoundingClientRect(); return y >= b.top && y < b.bottom; }) || (rows.length && y >= rows.at(-1).getBoundingClientRect().bottom ? rows.at(-1) : null);
        spot?.row.classList.remove(spot.side);
        if (!hit) return void (spot = null);
        const b = hit.getBoundingClientRect(), side = hit.dataset.shelf && y < b.bottom ? 'into' : y < (b.top + b.bottom) / 2 ? 'over' : 'under';
        spot = { row: hit, side };
        hit.classList.add(side);
      };
      const step = () => {
        const b = list.getBoundingClientRect(), by = y < b.top + 40 ? -7 : y > b.bottom - 40 ? 7 : 0;
        if (by) list.scrollTop += by;
        // A small card beside the pointer: the name of the folder under it stays in sight.
        el.style.translate = `${Math.max(180, Math.min((x - left) / scale + 14, list.clientWidth - 256))}px ${(y - down.clientY) / scale + list.scrollTop - start}px`;
        aim();
        turn = requestAnimationFrame(step);
      };
      const go_on = (event) => {
        x = event.clientX;
        y = event.clientY;
        if (on || Math.abs(y - down.clientY) < 6) return;
        on = true;
        go.setPointerCapture(down.pointerId);
        el.classList.add('held');
        step();
      };
      const end = (event) => {
        go.removeEventListener('pointermove', go_on);
        go.removeEventListener('pointerup', end);
        go.removeEventListener('pointercancel', end);
        if (!on) return;
        cancelAnimationFrame(turn);
        if (event.type === 'pointerup') { y = event.clientY; aim(); } // let go between two frames
        spot?.row.classList.remove(spot.side);
        const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
        el.addEventListener('click', stop, { capture: true });
        setTimeout(() => el.removeEventListener('click', stop, { capture: true }), 60);
        const shift = parseFloat(el.style.translate.split(' ')[1]) || 0;
        if (spot && event.type === 'pointerup') {
          closing = true;
          el.dataset.shift = shift;
          list.look = '';
          return send('moveMark', { id: item.id, side: spot.side, by: spot.side === 'under' && spot.row.dataset.shelf ? '' : spot.row.dataset.id });
        }
        el.classList.remove('held');
        el.style.translate = '';
        move(el, [{ translate: `0 ${shift}px` }, { translate: '0 0' }], { duration: 380, easing: spring() });
      };
      go.addEventListener('pointermove', go_on);
      go.addEventListener('pointerup', end);
      go.addEventListener('pointercancel', end);
    };
    go.ondragstart = (event) => event.preventDefault();
  }
  // A folder of bookmarks, or a site with all its pages of one part of the day.
  function foldRow(name, count, open, sign, turn) {
    const el = row(name, count), go = $('.go', el);
    el.classList.add('fold');
    go.prepend(sign);
    go.setAttribute('aria-expanded', String(open));
    go.insertAdjacentElement('beforeend', chevron());
    go.onclick = turn;
    return el;
  }
  const chevron = () => { const s = document.createElement('span'); s.className = 'turn'; html(s, '<svg aria-hidden="true"><use href="#dn"/></svg>'); return s; };
  // One after another the pages of one site say little: the site is shown once, its pages open under it.
  function bySite(items) {
    const out = [], known = new Map();
    for (const item of items) {
      const key = partName(item.time) + ' ' + item.host, was = known.get(key);
      if (was) was.pages.push(item); else { const it = { key, pages: [item] }; known.set(key, it); out.push(it); }
    }
    return out.flatMap(({ key, pages }) => (pages.length === 1 ? pages : [{ site: pages[0].site, face: pages[0].face, host: pages[0].host, color: pages[0].color, time: pages[0].time, pages, key, open: unrolled.has(key) }, ...(unrolled.has(key) ? pages.map((p) => ({ ...p, deep: 1 })) : [])]));
  }
  const clockOf = (time) => new Date(time).toLocaleTimeString(state.lang, { hour: '2-digit', minute: '2-digit' });
  function drawFold(item, sign, redraw) {
    let el;
    if (item.shelf) {
      const pic = document.createElement('span');
      pic.className = 'pic';
      html(pic, '<svg aria-hidden="true"><use href="#folder"/></svg>');
      el = foldRow(item.title, say('Закладок: {n}', { n: item.count }), item.open, pic, () => { closing = true; send('foldMark', item.id); });
      el.dataset.id = item.id;
      el.dataset.shelf = 'yes';
      tool(el, 'pen', say('Переименовать'), () => rename(el, item));
      tool(el, 'x', say('Убрать папку, закладки останутся'), () => { closing = true; send('dropFolder', item.id); });
    } else {
      el = foldRow(item.host, say('Страниц: {n}', { n: item.pages.length }), item.open, sign, () => { if (!unrolled.delete(item.key)) unrolled.add(item.key); closing = true; redraw(); });
      $('.turn', el).before(Object.assign(document.createElement('span'), { className: 'when', textContent: clockOf(item.time) }));
      tool(el, 'x', say('Удалить эти страницы из истории'), () => { closing = true; send('forget', { urls: item.pages.map((p) => p.url) }); });
    }
    el.dataset.key = item.id || item.key;
    return el;
  }

  function drawPages(items) {
    let day = '';
    const all = items, plain = !find.value.trim();
    if (section === 'history' && plain) items = bySite(items);
    const focused = document.activeElement?.closest('#list > .row')?.dataset.key, top = list.scrollTop;
    const before = closing && new Map([...list.children].map((el) => [el.dataset.key, el.offsetTop + (Number(el.dataset.shift) || 0)]));
    closing = false;
    const out = [], face = new Map(all.filter((i) => i.face !== undefined).map((i) => [i.site, i.face]));
    for (const item of items) {
      const part = item.time ? (section === 'history' ? partName : dayName)(item.time) : '';
      if (part && part !== day) {
        day = part;
        const h = document.createElement('h3');
        h.textContent = h.dataset.key = day;
        out.push(h);
      }
      if (item.shelf || item.pages) { const el = drawFold(item, item.pages && signOf(item, face.get(item.site)), () => drawPages(all)); el.style.setProperty('--deep', item.deep || 0); out.push(el); continue; }
      const clock = item.time ? clockOf(item.time) : '';
      const el = row(item.title || (item.group ? say('Группа') : item.host), item.group ? say('Вкладок: {n}', { n: item.count }) : [item.folder, !(item.deep && section === 'history') && item.title && item.host].filter(Boolean).join(' · ')), two = document.createElement('span');
      two.className = 'two';
      two.append(...$('.go', el).childNodes);
      $('.go', el).append(two);
      if (clock) $('.go', el).append(Object.assign(document.createElement('span'), { className: 'when', textContent: clock }));
      el.dataset.key = item.id || item.url + (item.time || '');
      if (item.deep) { el.classList.add('deep'); el.style.setProperty('--deep', item.deep); }
      $('.go', el).prepend(item.group ? signOfGroup(item.tone) : signOf(item, face.get(item.site)));
      if (!item.group) $('.go', el).title = item.url;
      const cmd = section === 'later' ? 'takeLater' : 'visit';
      $('.go', el).onclick = (event) => send(cmd, { url: item.url, fresh: event.ctrlKey });
      $('.go', el).onauxclick = (event) => { if (event.button === 1) send(cmd, { url: item.url, fresh: true }); };
      if (section === 'bookmarks' && item.id) { el.dataset.id = item.id; carryMark(el, item); tool(el, 'pen', say('Переименовать'), () => rename(el, item)); }
      tool(el, 'x', section === 'later' ? say('Убрать с полки') : section === 'history' ? say('Удалить из истории') : say('Убрать из закладок'), () => {
        if (section === 'history') send('forget', { url: item.url, time: item.time });
        else send(section === 'later' ? 'dropLater' : 'unstar', item.url);
        closing = true;
      });
      out.push(el);
    }
    list.replaceChildren(...out);
    list.scrollTop = top;
    if (focused) $('.go', out.find((el) => el.dataset.key === focused && el.classList.contains('row')) || document.createElement('i'))?.focus({ preventScroll: true });
    if (fresh) { const el = out.find((r) => r.dataset.id === fresh), it = items.find((i) => i.id === fresh); if (el) { fresh = ''; el.scrollIntoView({ block: 'nearest' }); rename(el, it); } }
    if (before) for (const el of out) {
      if (!before.has(el.dataset.key)) { move(el, [{ opacity: 0, translate: '0 -8px' }, { opacity: 1, translate: '0 0' }], { duration: 260, easing: settling() }); continue; }
      if (el.offsetTop > list.scrollTop + list.offsetTop + list.clientHeight) break;
      const by = before.get(el.dataset.key) - el.offsetTop;
      if (by) move(el, [{ translate: `0 ${by}px` }, { translate: '0 0' }], { duration: 380, easing: spring() });
    }
  }

  const number = (n, digits) => n.toLocaleString(state.lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const size = (bytes) => (bytes < 1e6 ? number(Math.max(1, bytes / 1024), 0) + ' ' + say('КБ') : bytes < 1e9 ? number(bytes / 1048576, 1) + ' ' + say('МБ') : number(bytes / 1073741824, 2) + ' ' + say('ГБ'));
  const about = (d) => ({
    done: `${size(d.got)} · ${d.host}`, cancelled: say('Отменено'), failed: say('Не скачалось'),
    going: (d.paused ? say('На паузе') + ', ' : '') + (d.total ? say('{got} из {total}', { got: size(d.got), total: size(d.total) }) : size(d.got))
  })[d.state];

  // A row is rebuilt only when its buttons change, so a click is not lost while numbers run.
  function drawDownloads(items) {
    const known = new Map([...list.children].map((el) => [el.dataset.key, el]));
    const heads = new Set(), going = (d) => d.state === 'going';
    list.replaceChildren(...[...items.filter(going), ...items.filter((d) => !going(d))].flatMap((d) => {
      const name = going(d) ? say('Скачивается') : dayName(d.time), head = heads.has(name) ? [] : [known.get(name) || Object.assign(document.createElement('h3'), { textContent: name })];
      heads.add(name);
      if (head[0]) head[0].dataset.key = name;
      const key = [d.id, d.state, d.paused, state.lang].join();
      let el = known.get(key);
      if (!el) {
        const act = (name) => () => send('download', { id: d.id, act: name });
        el = row(d.name, '');
        el.classList.add('load');
        // What it is, and the name over the rest: a long one gets the whole line.
        const two = document.createElement('span'), kind = document.createElement('i'), ext = /\.([\p{L}\d]{1,4})$/u.exec(d.name)?.[1];
        two.className = 'two';
        kind.className = 'kind';
        if (ext) kind.textContent = ext.toUpperCase(); else html(kind, '<svg><use href="#down"/></svg>');
        two.append(...$('.go', el).childNodes, Object.assign(document.createElement('i'), { className: 'way' }));
        $('.go', el).append(kind, two);
        el.dataset.key = key;
        el.classList.toggle('gone', d.state === 'cancelled' || d.state === 'failed');
        $('.go', el).onclick = act('open');
        if (d.state === 'going') {
          tool(el, d.paused ? 'play' : 'pause', d.paused ? say('Продолжить') : say('Пауза'), act('pause'));
          tool(el, 'x', say('Отменить'), act('cancel'));
        } else {
          if (d.state === 'done') { const open = Object.assign(document.createElement('button'), { className: 'open-it', textContent: say('Открыть'), onclick: act('open') }); open.tabIndex = -1; open.ariaHidden = true; el.append(open); } // the row itself does the same
          if (d.state === 'done') tool(el, 'folder', say('Показать в папке'), act('folder'));
          tool(el, 'x', say('Убрать из списка'), act('remove'));
        }
      }
      $('.title', el).textContent = d.name;
      $('.meta', el).textContent = about(d);
      $('.way', el).hidden = d.state !== 'going' || !d.total;
      $('.way', el).style.setProperty('--done', d.total ? Math.min(1, d.got / d.total) : 0);
      return [...head, el];
    }));
  }
}
