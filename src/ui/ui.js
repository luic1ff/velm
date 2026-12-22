// One script, four parts: the window itself, the overlay with popups, and for "Without panels" the island and the window buttons.
const part = ['overlay', 'island', 'corner'].find((p) => location.hash === '#' + p) || 'main';
document.body.append(document.getElementById('t-' + part).content.cloneNode(true));
document.body.classList.add('part-' + part);

const $ = (selector, root = document) => root.querySelector(selector);
const send = window.velm.send;
const { flow, places, shift, burst, grow, squeeze, move, spring, enable, still } = window.VelmMotion;
const { say } = window.VelmLang;
let state = null;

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

document.addEventListener('pointerover', (event) => { if (event.target.closest('.mic')) send('voiceSoon'); });
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-cmd]');
  if (button) send(button.dataset.cmd, button.dataset.value);
  const option = event.target.closest('[data-set]');
  if (option) send('set', { key: option.dataset.set, value: option.dataset.value ?? option.getAttribute('aria-checked') !== 'true' });
});

window.velm.on('state', (next) => {
  state = next;
  enable(state.motion);
  if (window.VelmLang.use(state.lang)) {
    document.documentElement.lang = state.lang;
    fixed.forEach((show) => show());
  }
  document.body.classList.remove('layout-side', 'layout-top', 'layout-none');
  document.body.classList.add('layout-' + state.layout);
  document.body.classList.toggle('private', state.private);
  for (const group of ['google', 'ai', 'voice']) document.body.classList.toggle('no-' + group, !state[group]);
  const current = state.tabs.find((t) => t.id === state.active);
  tint(current && colorOf(current));
  if (part === 'overlay') drawOverlay(current);
  else if (part === 'island') drawIsland(current);
  else if (part === 'corner') {
    $('.max-icon').setAttribute('href', state.maximized ? '#unmax' : '#max');
    document.body.classList.toggle('out', !state.corner);
  }
  else drawChrome(current);
});

const nameOf = (t) => t.title || t.host || say('Новая вкладка');

function drawLoads() {
  const { shown, progress } = state.downloads, button = $('.loads');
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

function drawIsland(current) {
  const island = $('.island'), isle = $('.isle'), host = current?.host || say('Поиск или адрес');
  $('#address span').textContent = host;
  $('.dot').style.setProperty('--dot', (current && colorOf(current)) || '#5b7a86');
  $('.dot').hidden = !current?.url;
  $('[data-cmd=back]').disabled = !state.canBack;
  $('#count').textContent = state.tabs.length > 99 ? '99' : state.tabs.length;
  if (island.classList.contains('compact') !== state.compact) {
    island.classList.toggle('compact', state.compact);
    squeeze(island, state.compact ? 0.96 : 1.05, state.compact ? 1.08 : 0.9);
  }
  island.classList.toggle('loading', !!current?.loading);
  isle.classList.toggle('small', state.compact || state.cramped);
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
  settle = setTimeout(() => send('island', { key: islandKey, width: $('.isle').offsetWidth + room, height: Math.max(28, $('.isle').offsetHeight) }), after);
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

let found = 0;
function drawFind() {
  const box = $('.find'), field = $('#seek'), island = $('.island'), { finding } = state;
  const wide = island.offsetWidth;
  island.hidden = state.layout !== 'none' || !!finding;
  box.hidden = !finding;
  if (!finding) { found = 0; return; }
  const total = finding.total;
  $('#hits').textContent = !finding.text ? '' : total ? say('{got} из {total}', { got: finding.at, total }) : '0';
  document.querySelectorAll('[data-by]').forEach((b) => { b.disabled = !total; });
  if (found === finding.n) return;
  const first = !found;
  found = finding.n;
  field.value = finding.text;
  field.focus();
  field.select();
  if (first) move(box, [{ width: (wide || 46) + 'px' }, { width: box.offsetWidth + 'px' }], { duration: 560, easing: spring() });
}

// ---- drops: what goes on besides the page

const button = (act, icon, extra) => `<button class="ic${extra ? ' extra' : ''}" data-act="${act}"><svg><use href="#${icon}"/></svg></button>`;
const DRIPS = {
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
  media: { html: '<span class="sign eq"><i></i><i></i><i></i><i></i></span><button class="text" data-act="open"></button>' + button('toggle', 'pause') + button('pip', 'pip', true), draw: (el, item) => {
    el.classList.toggle('quiet', item.paused);
    $('.eq', el).style.setProperty('--dot', vivid(item.color) ? item.color : 'var(--accent)');
    $('.text', el).textContent = item.title;
    label($('.text', el), say('Перейти к вкладке') + ': ' + [item.title, item.more].filter(Boolean).join(', '));
    icon($('[data-act=toggle]', el), item.paused ? 'play' : 'pause', item.paused ? say('Продолжить') : say('Пауза'));
    label($('[data-act=pip]', el), say('Видео поверх окон'));
    $('[data-act=pip]', el).hidden = !item.video;
  } },
  download: { html: '<i class="water"><svg viewBox="0 0 200 8" preserveAspectRatio="none"><path d="M0 4Q12.500 0 25 4T50 4T75 4T100 4T125 4T150 4T175 4T200 4V8H0Z"/></svg></i><span class="sign"><svg><use/></svg></span><button class="text"><span></span><small></small></button>' + button('pause', 'pause', true) + button('folder', 'folder') + button('hide', 'x', true), draw: (el, item) => {
    const going = item.state === 'going', done = item.state === 'done', was = el.classList.contains('ready');
    el.classList.toggle('ready', done);
    el.classList.toggle('quiet', item.paused || !going);
    el.draggable = done;
    el.style.setProperty('--p', item.progress || 0);
    $('.sign use', el).setAttribute('href', done ? '#done' : going ? '#down' : '#x');
    $('.text span', el).textContent = item.title;
    $('small', el).textContent = item.state === 'failed' ? say('Не скачалось') : going ? Math.round(item.progress * 100) + '%' + (item.more ? '  +' + item.more : '') : '';
    $('.text', el).dataset.act = done ? 'open' : 'list';
    label($('.text', el), done ? say('Открыть. Файл можно перетащить отсюда.') : say('Загрузки'));
    icon($('[data-act=pause]', el), item.paused ? 'play' : 'pause', item.paused ? say('Продолжить') : say('Пауза'));
    $('[data-act=pause]', el).hidden = !going;
    $('[data-act=folder]', el).hidden = !done;
    label($('[data-act=folder]', el), say('Показать в папке'));
    $('[data-act=hide]', el).hidden = going;
    label($('[data-act=hide]', el), say('Скрыть'));
    if (done && !was && el.item) { squeeze(el, 1.07, 0.86); follow(); }
  } }
};

function label(el, text) { if (el.title !== text) { el.title = text; el.setAttribute('aria-label', text); } }
function icon(el, name, text) { $('use', el).setAttribute('href', '#' + name); label(el, text); }

function tick(el, item) {
  const left = item.ringing ? 0 : item.paused ? item.left : Math.max(0, item.ends - Date.now()), s = Math.ceil(left / 1000);
  const text = item.ringing ? say('Время вышло') : (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0') + ':' + String(s % 60).padStart(2, '0');
  if ($('.text', el).textContent !== text) $('.text', el).textContent = text;
  $('.ring', el).style.setProperty('--p', left / item.total);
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
  const isle = $('.isle'), known = new Map([...isle.querySelectorAll('.drip')].filter((el) => !el.inert).map((el) => [el.dataset.kind, el]));
  for (const item of state.live) {
    let el = known.get(item.kind);
    const fresh = !el;
    if (fresh) {
      el = document.createElement('div');
      el.className = 'drip';
      el.dataset.kind = item.kind;
      el.innerHTML = DRIPS[item.kind].html;
      el.onclick = (event) => { const act = event.target.closest('[data-act]')?.dataset.act; if (act) send('live', { kind: item.kind, id: el.item.id, act }); };
      el.ondragstart = (event) => { event.preventDefault(); send('drag', el.item.id); };
      // It opens under the cursor; the view makes room first.
      el.onpointerenter = () => { clearTimeout(el.away); if (el.classList.contains('open')) return; fit(0, 260); el.classList.add('open'); follow(); };
      el.onpointerleave = () => { el.away = setTimeout(() => { el.classList.remove('open'); follow(); fit(600); }, 220); };
    }
    known.delete(item.kind);
    DRIPS[item.kind].draw(el, item);
    el.item = item;
    if (fresh) { isle.append(el); bud(el); }
  }
  known.forEach(join);
}

const neighbour = (el) => { for (let n = el.previousElementSibling; n; n = n.previousElementSibling) if (n.offsetWidth && !n.inert) return n; return null; };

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

// And flows back into it.
function join(el) {
  el.inert = true;
  clearInterval(el.clock);
  if (still.matches) { el.remove(); return follow(100); }
  const w = el.offsetWidth, h = el.offsetHeight, end = { duration: 400, easing: 'cubic-bezier(.5,0,.25,1)', fill: 'forwards' };
  [...el.children].forEach((c) => move(c, { opacity: 0 }, { duration: 130, fill: 'forwards' }));
  move(el, neighbour(el) ? [{ width: w + 'px', marginLeft: '0px' }, { width: h + 'px', marginLeft: -(h + 10) + 'px' }] : [{ translate: '0 0', scale: '1 1' }, { translate: '0 74px', scale: '.7 1.1' }], end)
    .onfinish = () => { el.remove(); follow(200); };
  follow(700);
}

if (part === 'island') {
  // It comes up whenever its view is shown again: a new layout, a closed search.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    follow(900);
    if (state?.layout === 'none') move($('.island'), [{ opacity: 0, translate: '0 24px', scale: '.8 .7' }, { opacity: 1, translate: '0 0', scale: '1 1' }], { duration: 460, easing: spring() });
  });
  for (const name of ['transitionrun', 'pointerdown', 'pointerup']) document.addEventListener(name, () => follow());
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
    if (state?.compact) send('expand');
    else if (event.target.closest('#address')) send('address');
  };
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
  $('#address').textContent = current?.host || '';
  $('[data-cmd=back]').disabled = !state.canBack;
  $('.max-icon').setAttribute('href', state.maximized ? '#unmax' : '#max');
  drawLoads();
  $('#split-button').classList.toggle('on', state.panes.length > 1);
  $('#guard svg').style.fill = state.shield && !state.shieldFailed ? 'color-mix(in srgb, currentColor 22%, transparent)' : 'none';
  if (state.layout === 'side') drawTabs($('.tabs-side'));
  if (state.layout === 'top') drawTabs($('.tabs-top'), true);
  drawPanes();
  if (lastLayout && lastLayout !== state.layout) {
    if (state.layout === 'side') move($('aside'), [{ opacity: 0, translate: '-24px 0' }, { opacity: 1, translate: '0 0' }], { duration: 460, easing: spring() });
    if (state.layout === 'top') move($('.tabs-top'), [{ opacity: 0, translate: '0 -18px' }, { opacity: 1, translate: '0 0' }], { duration: 460, easing: spring() });
  }
  lastLayout = state.layout;
}

// Elements are kept between updates, so a click is never lost while a page is loading.
function drawTabs(list, top = false) {
  const tabs = () => [...list.children].filter((el) => el.dataset.id);
  const known = new Map(tabs().map((el) => [Number(el.dataset.id), el]));
  const ids = state.tabs.map((t) => t.id).join();
  const tail = list.nextElementSibling; // "New" goes along with the tabs
  const before = list.ids && list.ids !== ids && list.offsetWidth ? places([...known.values(), tail]) : null;
  list.classList.toggle('lone', state.tabs.length === 1 && !state.tabs[0].url);
  list.ids = ids;
  state.tabs.forEach((t, i) => {
    let el = known.get(t.id);
    if (!el) {
      el = document.createElement('div');
      el.dataset.id = t.id;
      el.innerHTML = '<button class="open"><i class="dot"></i><span class="name"></span></button><svg class="moon" role="img"><use href="#moon"/></svg><button class="shut"><svg><use href="#x"/></svg></button>';
      $('.open', el).onclick = () => (top && state.active === t.id ? send('address') : send('pick', t.id));
      $('.shut', el).onclick = () => send('close', t.id);
      el.onauxclick = (event) => { if (event.button === 1) send('close', t.id); };
    }
    known.delete(t.id);
    const on = t.id === state.active;
    if (list.children[i] !== el) list.insertBefore(el, list.children[i] || null);
    if (on && list.dataset.on !== String(t.id)) {
      el.scrollIntoView({ block: 'nearest' });
      list.dataset.on = t.id;
    }
    const look = [on, state.panes.includes(t.id), t.asleep, t.loading, t.url, t.title, t.host, t.color, t.theme, state.lang].join('|');
    if (el.look === look) return;
    el.look = look;
    el.className = ['tab', on && 'on', !on && state.panes.includes(t.id) && 'pane-on', t.asleep && 'asleep', t.loading && 'loading', !t.url && 'start'].filter(Boolean).join(' ');
    el.style.setProperty('--dot', colorOf(t) || '#5b7a86');
    $('.name', el).textContent = top && on && t.host ? t.host : nameOf(t);
    $('.open', el).title = nameOf(t);
    $('.moon', el).setAttribute('aria-label', say('Спит'));
    $('.shut', el).setAttribute('aria-label', say('Закрыть вкладку'));
    $('.open', el).setAttribute('aria-current', on ? 'page' : 'false');
  });
  known.forEach((el) => burst(el, before?.get(el)));
  if (before) shift(before, [...tabs(), tail]);
  flow(list, tabs().find((el) => Number(el.dataset.id) === state.active));
}

function drawPanes() {
  const box = $('#panes');
  box.classList.toggle('two', state.panes.length > 1);
  state.panes.forEach((id, i) => {
    const t = state.tabs.find((x) => x.id === id);
    if (!t) return;
    const kind = t.error ? 'error' : t.url ? 'site' : 'start';
    const key = [state.lang, id, kind, t.error?.code, t.url, kind === 'start' && JSON.stringify(state.marks)].join('|');
    let el = box.children[i];
    if (!el) box.append(el = document.createElement('section'));
    el.classList.toggle('asking', state.popup === 'palette' && id === state.active);
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    el.className = 'pane ' + kind + (state.popup === 'palette' && id === state.active ? ' asking' : '');
    el.replaceChildren();
    el.onmousedown = () => { if (state.active !== id) send('pick', id); };
    if (kind === 'site') return;
    el.append(localized(document.getElementById('t-' + kind).content.cloneNode(true)));
    if (kind === 'start') {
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
  while (box.children.length > state.panes.length) box.lastChild.remove();
  tellField();
}

// The search opens exactly where the field of the new tab is.
let toldField = '';
function tellField() {
  const el = $('#panes').children[state?.panes.indexOf(state.active)]?.querySelector('.search');
  const r = el?.getBoundingClientRect();
  const rect = r ? { x: r.x, y: r.y, width: r.width } : null;
  if (JSON.stringify(rect) === toldField) return;
  toldField = JSON.stringify(rect);
  send('field', rect);
}
if (part === 'main') {
  addEventListener('resize', tellField);
  // Tabs change their width with the window: the drop goes along at once, without a spring.
  addEventListener('resize', () => document.querySelectorAll('.tabs-side,.tabs-top').forEach((list) => {
    if (list.drop) { list.drop.at = null; flow(list, $('.tab.on', list)); }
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
const darkMedia = matchMedia('(prefers-color-scheme:dark)');
darkMedia.addEventListener('change', () => { if (state) tint(colorOf(state.tabs.find((t) => t.id === state.active) || {})); });

let hue = 192;

function tint(hex) {
  const own = ACCENTS[darkMedia.matches ? state.accentDark : state.accentLight];
  document.documentElement.classList.toggle('own', !!own);
  const [h, s] = own || (hex ? rgbToHsl(hex) : [192, 0.3]);
  hue += ((Math.round(h) - hue) % 360 + 540) % 360 - 180; // the short way round the circle
  document.documentElement.style.setProperty('--h', hue);
  document.documentElement.style.setProperty('--s', Math.round(Math.min(s, 0.55) * 100) + '%');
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
let drawServices = null;

function drawOverlay(current) {
  document.querySelectorAll('[data-set]').forEach((b) => {
    const value = b.dataset.set === 'live' ? state.liveOn : state[b.dataset.set];
    b.setAttribute('aria-checked', String(b.dataset.value ? value === b.dataset.value : value));
  });
  if (state.starred && !document.body.classList.contains('starred')) move($('#star-button svg'), { scale: [1, 1.45, 1] }, { duration: 420, easing: spring() });
  document.body.classList.toggle('starred', state.starred);
  document.querySelectorAll('.seg').forEach((s) => flow(s, $('[aria-checked=true]', s)));
  $('#star-button').hidden = !current?.url || !!current.error;
  $('#star-button span').textContent = state.starred ? say('Убрать из закладок') : say('Добавить в закладки');
  $('#pip-button').hidden = !state.video;
  $('#find-button').hidden = !current?.url || !!current.error;
  $('#split-text').textContent = state.panes.length > 1 ? say('Убрать второй экран') : say('Два экрана');
  if (popup?.kind === 'tabs') drawTabs($('.tabs .tabs-side'));
  drawServices();
  placePalette();
  $('#language').value = state.language;
  $('#version').textContent = say('Версия {n}', { n: state.version });
  $('#switch').setAttribute('aria-checked', String(state.shield));
  $('#guard-text').textContent = state.shieldFailed ? say('Не удалось загрузить фильтры. Проверьте интернет и перезапустите Velm.')
    : !state.shield ? say('Реклама и трекеры разрешены.')
    : !state.shieldReady ? say('Фильтры загружаются…')
    : current?.blocked ? say('Скрыто на этой странице: {n}', { n: current.blocked }) : say('Реклама и трекеры блокируются.');
}

// On a new tab the search is the field itself, grown in place. Over a page it hangs at the top, or grows from the island.
function placePalette() {
  const field = state.field, card = $('.palette');
  document.body.classList.toggle('at-field', !!field);
  for (const [name, value] of [['--x', field?.x], ['--y', field?.y], ['--w', field?.width]]) card.style.setProperty(name, (value || 0) + 'px');
}
const fromBelow = () => state.layout === 'none' && !state.field;

if (part === 'overlay') {
  const input = $('#query'), box = $('#results');
  let typed = '';      // what the person typed, without the part Velm added
  let untouched = true; // the field shows the current address, nothing typed yet
  let rows = [], chosen = -1;
  let found = [], hints = [], site = null; // answers that come a moment later
  let erasing = false, spoken = false;
  const mic = $('.palette .mic');
  mic.onmousedown = (event) => event.preventDefault(); // the cursor stays in the field
  mic.onclick = () => { input.focus(); send('voice'); };

  $('.backdrop').onmousedown = () => send('closePopup');

  // The first layout of a big popup takes a while: it is done once in a quiet moment, not in the middle of its animation.
  setTimeout(() => {
    if (popup) return;
    for (const card of document.querySelectorAll('.card')) { card.hidden = false; card.getBoundingClientRect(); card.hidden = true; }
  }, 1200);

  // ---- services: a click never replaces an open page
  function appButton(app) {
    const button = document.createElement('button');
    button.className = 'app';
    button.innerHTML = '<svg viewBox="' + app.box + '">' + app.icon + '</svg><span></span>';
    button.app = app;
    button.title = app.url.replace(/^https:\/\/(www\.)?|\/$/g, '');
    button.onclick = (event) => {
      if (editing && button.closest('.google')) return change(app.id);
      send('visit', { url: app.url, fresh: event.ctrlKey || !!state.tabs.find((t) => t.id === state.active)?.url });
    };
    return button;
  }
  const services = new Map(window.VelmApps.google.map((a) => [a.id, appButton(a)]));
  $('.ai div').append(...window.VelmApps.ai.map(appButton));

  // The pencil: in this mode a click moves a service into the favourites or out of them.
  let editing = false;
  function edit(on) {
    editing = on;
    $('.google').classList.toggle('editing', on);
    $('#edit use').setAttribute('href', on ? '#done' : '#pen');
    $('#edit').title = $('#edit').ariaLabel = on ? say('Готово') : say('Изменить избранное');
  }
  $('#edit').onclick = () => edit(!editing);
  const change = (id) => send('favourites', state.favourites.includes(id) ? state.favourites.filter((x) => x !== id) : [...state.favourites, id]);
  let named = '';
  drawServices = () => {
    if (named !== state.lang) document.querySelectorAll('.app').forEach((b) => { b.lastChild.textContent = say(b.app.name); });
    named = state.lang;
    const key = state.favourites.join();
    if (drawServices.key === key) return;
    const before = drawServices.key !== undefined && $('.google').offsetWidth ? places(services.values()) : new Map();
    drawServices.key = key;
    const top = state.favourites.filter((id) => services.has(id));
    $('.fav div').replaceChildren(...top.map((id) => services.get(id)));
    $('.fav p').hidden = !!top.length;
    $('.rest').replaceChildren(...[...services].filter(([id]) => !top.includes(id)).map(([, el]) => el));
    services.forEach((b) => { b.lastChild.textContent = say(b.app.name); });
    shift(before, services.values());
  };

  window.velm.on('popup', (next) => {
    popup = next;
    edit(false);
    if (popup?.kind === 'tabs') drawTabs($('.tabs .tabs-side'));
    document.body.classList.toggle('show-library', popup?.kind === 'library');
    document.body.classList.toggle('show-palette', popup?.kind === 'palette');
    for (const card of document.querySelectorAll('.card')) {
      const wanted = card.classList.contains(popup?.kind), was = card.classList.contains('leaving');
      const gone = () => { card.hidden = true; card.classList.remove('leaving'); };
      clearTimeout(card.leaving);
      card.classList.remove('leaving');
      if (wanted) card.hidden = false;
      else if (card.hidden || was || still.matches) gone();
      else { card.classList.add('leaving'); card.leaving = setTimeout(gone, 160); }
    }
    document.querySelectorAll('.seg').forEach((s) => flow(s, $('[aria-checked=true]', s)));
    if (popup?.kind === 'library') openSection(popup.text || 'bookmarks');
    if (popup?.kind !== 'palette') return;
    input.value = popup.text;
    typed = '';
    untouched = true;
    found = hints = [];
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
    [say('Закладки'), 'popup', 'library:bookmarks', 'star'], [say('История'), 'popup', 'library:history', 'clock'], [say('Загрузки'), 'popup', 'library:downloads', 'down'], [say('Настройки'), 'popup', 'library:settings', 'gear'],
    [say('Горячие клавиши'), 'popup', 'library:keys', 'gear'],
    [state.panes.length > 1 ? say('Убрать второй экран') : say('Два экрана'), 'split', undefined, 'split'],
    [say('Сервисы Google'), 'popup', 'google', 'google'], [say('ИИ-помощники'), 'popup', 'ai', 'spark'],
    ...(state.tabs.find((t) => t.id === state.active)?.url ? [[say('Найти на странице'), 'openFind', undefined, 'lens']] : []),
    ...(state.video ? [[say('Видео поверх окон'), 'pip', undefined, 'pip']] : []),
    [say('Приватное окно'), 'private', undefined, 'veil'], ...(state.private ? [] : [[say('Перенести закладки'), 'popup', 'library:import', 'bring']]),
    [say('Усыпить остальные вкладки'), 'sleepOthers', undefined, 'moon'],
    [say('Вернуть закрытую вкладку'), 'reopen', undefined, 'back'],
    darkMedia.matches ? [say('Светлая тема'), 'set', { key: 'theme', value: 'light' }, 'gear'] : [say('Тёмная тема'), 'set', { key: 'theme', value: 'dark' }, 'moon'],
    [state.dark ? say('Не затемнять сайты') : say('Затемнять сайты'), 'dark', undefined, 'moon'],
    ...[['side', say('Вкладки сбоку')], ['top', say('Вкладки сверху')], ['none', say('Без панелей')]].filter(([id]) => id !== state.layout).map(([id, name]) => [name, 'layout', id, id])
  ].map(([name, cmd, value, icon]) => ({ name, icon, run: () => { send(cmd, value); if (cmd === 'set') send('closePopup'); } }));

  // "таймер 10", "timer 1:30", "Timer 2 Std": minutes unless said otherwise.
  function timers(q) {
    const m = /^(?:таймер|timer|minuteur|temporizador|minutnik)(?:\s+(?:на|for|in|de|na|auf)?\s*(\d{1,4})(?::(\d{2})|[.,](\d))?\s*(\p{L}*)\.?)?$/u.exec(q);
    if (!m) return [];
    const word = m[4] ?? '';
    const unit = /^(ч|г|h|g|std|stun)/.test(word) ? 3600 : /^(с|s)/.test(word) ? 1 : 60;
    const list = m[1] ? [m[2] ? m[1] * 60 + Number(m[2]) : Math.round((m[1] + '.' + (m[3] || 0)) * unit)] : [300, 600, 1500];
    return list.filter((s) => s >= 1 && s <= 86400).map((s) => ({
      name: say('Таймер') + ' ' + (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'),
      icon: 'clock', note: say('Начать'), run: () => send('timer', s)
    }));
  }

  // The first row is what Enter does.
  function search() {
    const text = typed.trim(), q = text.toLowerCase();
    const pages = found.map((f) => ({ name: f.title, more: f.host, icon: f.kind, run: () => send('visit', { url: f.url }) }));
    const open = state.tabs.filter((t) => t.id !== state.active && t.url)
      .map((t) => ({ name: nameOf(t), more: t.host, dot: colorOf(t) || '#5b7a86', note: say('открыта'), run: () => send('pick', t.id) }));
    const kept = rows[chosen];
    if (!q) rows = [...open.slice(0, 4), ...pages].slice(0, 6);
    else {
      const target = window.VelmAddress.parseAddress(text);
      const go = target.kind === 'url' ? { name: text, icon: 'go', note: say('Открыть'), run: () => send('go', text) }
        : { name: text, icon: 'lens', note: window.VelmAddress.ENGINES[state.engine].name, run: () => send('go', text) };
      const starts = (r) => q.length > 2 && r.name.toLowerCase().startsWith(q);
      const tabs = open.filter((r) => (r.name + ' ' + r.more).toLowerCase().includes(q)).slice(0, 3);
      const orders = commands().filter((r) => q.length > 1 && r.name.toLowerCase().split(' ').some((w) => w.startsWith(q)) || starts(r)).slice(0, 3);
      const page = (host, url, more, dot) => ({ name: host, more, ...(dot ? { dot } : { icon: 'globe' }), run: () => send('visit', { url }) });
      const known = window.VelmSites.filter((s) => s.host !== site?.host && s.words.some((w) => w.startsWith(q))).slice(0, 2);
      const exact = !erasing && known.find((s) => s.words.includes(q) || s.host.split('.').at(-2) === q);
      const sites = known.map((s) => ({ ...page(s.host, 'https://' + s.host + '/', say(s.name)), first: s === exact }));
      const top = target.kind === 'url' || erasing ? timers(q) : [...timers(q), // after erasing, Enter means exactly what is left
        ...(site ? [page(site.host, site.url, '', vivid(site.color) ? site.color : '#5b7a86')] : []),
        ...tabs.filter(starts), ...orders.filter(starts), ...sites.filter((s) => s.first)];
      const words = hints.filter((h) => h.toLowerCase() !== q).map((h) => ({ name: h, icon: 'lens', run: () => send('go', h) }));
      rows = [...top, go, ...[...sites, ...tabs, ...pages, ...words, ...orders].filter((r) => !top.includes(r) && !(r.first))].slice(0, 12);
    }
    // Late answers must not move the choice made with the arrows.
    chosen = kept ? rows.findIndex((r) => r.name === kept.name && r.more === kept.more) : -1;
    draw();
  }

  function draw() {
    const main = chosen >= 0 ? chosen : typed.trim() ? 0 : -1;
    const old = new Set([...box.querySelectorAll('.name')].map((n) => n.textContent));
    const buttons = rows.map((r, i) => {
      const button = document.createElement('button');
      button.innerHTML = r.dot ? '<i class="dot"></i>' : '<svg><use/></svg>';
      if (r.dot) button.firstChild.style.setProperty('--dot', r.dot);
      else $('use', button).setAttribute('href', '#' + r.icon);
      const name = document.createElement('span'), more = document.createElement('span');
      name.className = 'name';
      name.textContent = r.name;
      more.textContent = r.note || r.more || '';
      button.append(name, more);
      button.tabIndex = -1;
      button.classList.toggle('chosen', i === main);
      button.onclick = r.run;
      if (!old.has(r.name)) move(button, [{ opacity: 0, translate: `0 ${fromBelow() ? 8 : -8}px` }, { opacity: 1, translate: '0 0' }], { duration: 260, delay: i * 16, easing: 'ease-out', fill: 'backwards' });
      return button;
    });
    grow($('.palette'), () => {
      box.hidden = !rows.length;
      box.replaceChildren(...buttons);
    });
    flow(box, $('.chosen', box));
    $('.chosen', box)?.scrollIntoView({ block: 'nearest' });
  }

  const asked = (text) => popup?.kind === 'palette' && text === typed;

  window.velm.on('found', (next) => {
    if (!asked(next.text)) return;
    found = next.items;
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
  const EMPTY = { bookmarks: 'Закладок пока нет. Откройте сайт и нажмите Ctrl + D.', history: 'История пуста.', downloads: 'Скачанные файлы появятся здесь.' };
  let section = '';

  // Who gets what, and whose work Velm is made of.
  const paragraphs = (...texts) => texts.map((text) => { const p = document.createElement('p'); p.className = 'note'; p.textContent = say(text); return p; });
  // The same as `shortcuts` in main.js.
  const KEYS = [
    ['Поиск', ['Поиск и команды', 'Ctrl', 'K'], ['Адрес страницы', 'Ctrl', 'L'], ['Голосовой ввод', 'Ctrl', 'Shift', 'Пробел'], ['Найти на странице', 'Ctrl', 'F'], ['Следующее', 'F3'], ['Предыдущее', 'Shift', 'F3']],
    ['Вкладки', ['Новая вкладка', 'Ctrl', 'T'], ['Закрыть вкладку', 'Ctrl', 'W'], ['Вернуть закрытую вкладку', 'Ctrl', 'Shift', 'T'], ['Следующая вкладка', 'Ctrl', 'Tab'], ['Предыдущая вкладка', 'Ctrl', 'Shift', 'Tab'], ['Вкладка по номеру', 'Ctrl', '1–9'], ['Приватное окно', 'Ctrl', 'Shift', 'N']],
    ['Страница', ['Назад', 'Alt', '←'], ['Вперёд', 'Alt', '→'], ['Обновить', 'Ctrl', 'R'], ['Добавить в закладки', 'Ctrl', 'D'], ['Крупнее', 'Ctrl', '+'], ['Мельче', 'Ctrl', '−'], ['Обычный размер', 'Ctrl', '0'], ['Видео поверх окон', 'Ctrl', 'Shift', 'P']],
    ['Окно', ['Без панелей', 'F10'], ['Во весь экран', 'F11'], ['Два экрана', 'Ctrl', '\\'], ['Закладки', 'Ctrl', 'Shift', 'O'], ['История', 'Ctrl', 'H'], ['Загрузки', 'Ctrl', 'J'], ['Настройки', 'Ctrl', ','], ['Горячие клавиши', 'F1'], ['Инструменты разработчика', 'F12']]
  ];
  const ABOUT = {
    import: () => send('imports'),
    keys: () => {
      const box = document.createElement('div');
      box.className = 'keys';
      for (const [title, ...rows] of KEYS) {
        box.append(Object.assign(document.createElement('h3'), { textContent: say(title) }));
        for (const [name, ...keys] of rows) {
          if (keys.includes('Пробел') && !state.voice) continue;
          const line = document.createElement('div');
          line.append(Object.assign(document.createElement('span'), { textContent: say(name) }), ...keys.map((k) => Object.assign(document.createElement('kbd'), { textContent: say(k) })));
          box.append(line);
        }
      }
      list.replaceChildren(box);
    },
    privacy: () => {
      const wipeSites = document.createElement('button');
      wipeSites.className = 'plain';
      wipeSites.textContent = say('Удалить данные сайтов');
      wipeSites.onclick = () => send('clearSites');
      list.replaceChildren(...paragraphs('У Velm нет своих серверов, аккаунтов и сбора статистики. Те, кто делает Velm, не получают данных о вас.', 'История, закладки, вкладки, список загрузок и настройки хранятся только на этом компьютере.', 'Сайты, которые вы открываете, видят ваш IP-адрес и могут сохранять cookie, как в любом браузере. У них свои правила.',
        'Поисковые запросы получает выбранный поисковик. Если подсказки включены, он получает и буквы по мере ввода, но без cookie.', 'Фильтры рекламы Velm скачивает с GitHub, а словарь для проверки правописания — с сервера Google. Эти серверы видят ваш IP-адрес.', 'Когда вы нажимаете на микрофон в поиске, вас слушает Windows, а речь распознаёт Microsoft. Velm получает только готовый текст.'), wipeSites);
    },
    licences: () => {
      const rows = [['Chromium', 'BSD, MIT, LGPL…', 'chromium'], ['Electron', 'MIT', 'electron'], ['Ghostery Adblocker', 'MPL-2.0', 'velm'], ['Onest', 'OFL-1.1', 'velm'], ['Lobe Icons, Simple Icons, Logos', 'MIT, CC0', 'velm']].map(([name, licence, file]) => {
        const el = row(name, licence);
        $('.go', el).onclick = () => send('licence', file);
        return el;
      });
      list.replaceChildren(...paragraphs('Velm собран из свободных компонентов. Нажмите, чтобы прочитать лицензии целиком.'), ...rows, ...paragraphs('Названия и логотипы сервисов принадлежат их владельцам. Velm с ними не связан и ими не одобрен.'));
    }
  };
  const language = $('#language');
  language.append(...Object.entries(window.VelmLang.LANGUAGES).map(([code, name]) => new Option(name, code)));
  language.onchange = () => send('set', { key: 'language', value: language.value });

  function openSection(name) {
    section = name;
    document.querySelectorAll('[data-section]').forEach((b) => b.classList.toggle('on', b.dataset.section === (name === 'import' ? 'bookmarks' : ABOUT[name] ? 'settings' : name)));
    flow($('.library nav'), $('.library nav .on'));
    move($(name === 'settings' ? '#settings' : '#list'), [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 260, easing: 'ease-out' });
    find.hidden = !['bookmarks', 'history'].includes(name);
    find.value = '';
    find.placeholder = name === 'history' ? say('Найти в истории') : say('Найти в закладках');
    list.hidden = name === 'settings';
    $('#settings').hidden = name !== 'settings';
    $('.library footer').hidden = !['history', 'bookmarks'].includes(name);
    wipe.hidden = name !== 'history';
    $('#bring-marks').hidden = name !== 'bookmarks';
    calm();
    list.replaceChildren();
    if (ABOUT[name]) ABOUT[name]();
    else if (name !== 'settings') ask();
    if (!find.hidden) find.focus();
  }

  const ask = () => send('library', { section, q: find.value });
  const calm = () => { wipe.classList.remove('sure'); wipe.textContent = say('Очистить историю'); };
  find.oninput = ask;
  document.querySelectorAll('[data-section]').forEach((b) => { b.onclick = () => openSection(b.dataset.section); });
  wipe.onclick = () => {
    if (!wipe.classList.contains('sure')) {
      wipe.classList.add('sure');
      wipe.textContent = say('Удалить всю историю?');
      return;
    }
    send('clearHistory');
    calm();
    ask();
  };
  wipe.onblur = calm;
  $('#bring-marks').onclick = () => openSection('import');

  window.velm.on('imports', (browsers) => {
    if (section !== 'import') return;
    if (!browsers.length) return list.replaceChildren(...paragraphs('Других браузеров с закладками не нашлось.'));
    list.replaceChildren(...paragraphs('Velm скопирует закладки к себе. В другом браузере ничего не изменится.'), ...browsers.map(({ name, count }, at) => {
      const el = row(name, say('Закладок: {n}', { n: count }));
      el.dataset.at = at;
      $('.go', el).onclick = () => send('import', at);
      return el;
    }));
  });
  window.velm.on('imported', ({ at, added }) => {
    const el = $('[data-at="' + at + '"]', list);
    if (!el) return;
    $('.meta', el).textContent = added ? say('Добавлено: {n}', { n: added }) : say('Все уже есть в Velm');
    $('.go', el).disabled = true;
    move($('.meta', el), [{ opacity: 0, translate: '8px 0' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: spring() });
  });

  window.velm.on('library', (next) => {
    if (next.section !== section || next.q !== (find.hidden ? '' : find.value.trim().toLowerCase())) return;
    if (!next.items.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = next.q ? say('Ничего не нашлось.') : say(EMPTY[section]);
      list.replaceChildren(p);
    } else if (section === 'downloads') drawDownloads(next.items);
    else drawPages(next.items);
  });

  function row(title, meta) {
    const el = document.createElement('div');
    el.className = 'row';
    el.innerHTML = '<button class="go"><span class="title"></span><span class="meta"></span></button>';
    $('.title', el).textContent = title;
    $('.meta', el).textContent = meta;
    return el;
  }

  function tool(el, icon, label, run) {
    const button = document.createElement('button');
    button.className = 'ic ' + icon;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.innerHTML = '<svg><use/></svg>';
    $('use', button).setAttribute('href', '#' + icon);
    button.onclick = run;
    el.append(button);
  }

  function dayName(time) {
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(time).setHours(0, 0, 0, 0)) / 864e5);
    return days === 0 ? say('Сегодня') : days === 1 ? say('Вчера') : new Date(time).toLocaleDateString(state.lang, { day: 'numeric', month: 'long', ...(days > 300 ? { year: 'numeric' } : {}) });
  }

  let closing = false; // a row was just removed: the rest slide into its place

  function drawPages(items) {
    let day = '';
    const before = closing && new Map([...list.children].map((el) => [el.dataset.key, el.offsetTop]));
    closing = false;
    const out = [];
    for (const item of items) {
      if (item.time && dayName(item.time) !== day) {
        day = dayName(item.time);
        const h = document.createElement('h3');
        h.textContent = h.dataset.key = day;
        out.push(h);
      }
      const clock = item.time ? new Date(item.time).toLocaleTimeString(state.lang, { hour: '2-digit', minute: '2-digit' }) + '  ' : '';
      const el = row(item.title || item.host, clock + (item.folder ? item.folder + '  ' : '') + item.host);
      el.dataset.key = item.url + (item.time || '');
      const dot = document.createElement('i');
      dot.className = 'dot';
      dot.style.setProperty('--dot', vivid(item.color) ? item.color : '#5b7a86');
      $('.go', el).prepend(dot);
      $('.go', el).title = item.url;
      $('.go', el).onclick = (event) => send('visit', { url: item.url, fresh: event.ctrlKey });
      $('.go', el).onauxclick = (event) => { if (event.button === 1) send('visit', { url: item.url, fresh: true }); };
      tool(el, 'x', section === 'history' ? say('Удалить из истории') : say('Убрать из закладок'), () => {
        if (section === 'history') send('forget', { url: item.url, time: item.time });
        else send('unstar', item.url);
        closing = true;
        ask();
      });
      out.push(el);
    }
    list.replaceChildren(...out);
    if (before) for (const el of out) {
      if (el.offsetTop > list.scrollTop + list.offsetTop + list.clientHeight) break;
      const by = before.get(el.dataset.key) - el.offsetTop;
      if (by) move(el, [{ translate: `0 ${by}px` }, { translate: '0 0' }], { duration: 380, easing: spring() });
    }
  }

  const number = (n, digits) => n.toLocaleString(state.lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const size = (bytes) => (bytes < 1e6 ? number(Math.max(1, bytes / 1024), 0) + ' ' + say('КБ') : bytes < 1e9 ? number(bytes / 1048576, 1) + ' ' + say('МБ') : number(bytes / 1073741824, 2) + ' ' + say('ГБ'));
  const about = (d) => ({
    done: `${size(d.got)}  ${d.host}`, cancelled: say('Отменено'), failed: say('Не скачалось'),
    going: (d.paused ? say('На паузе') + ', ' : '') + (d.total ? say('{got} из {total}', { got: size(d.got), total: size(d.total) }) : size(d.got))
  })[d.state];

  // A row is rebuilt only when its buttons change, so a click is not lost while numbers run.
  function drawDownloads(items) {
    const known = new Map([...list.children].map((el) => [el.dataset.key, el]));
    list.replaceChildren(...items.map((d) => {
      const key = [d.id, d.state, d.paused].join();
      let el = known.get(key);
      if (!el) {
        const act = (name) => () => send('download', { id: d.id, act: name });
        el = row(d.name, '');
        el.dataset.key = key;
        el.classList.toggle('gone', d.state === 'cancelled' || d.state === 'failed');
        $('.go', el).onclick = act('open');
        if (d.state === 'going') {
          tool(el, d.paused ? 'play' : 'pause', d.paused ? say('Продолжить') : say('Пауза'), act('pause'));
          tool(el, 'x', say('Отменить'), act('cancel'));
        } else {
          if (d.state === 'done') tool(el, 'folder', say('Показать в папке'), act('folder'));
          tool(el, 'x', say('Убрать из списка'), act('remove'));
        }
      }
      $('.title', el).textContent = d.name;
      $('.meta', el).textContent = about(d);
      return el;
    }));
  }
}
