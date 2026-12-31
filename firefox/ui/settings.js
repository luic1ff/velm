/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The settings: chapters, search in plain words, a small window which shows at once what was chosen, and Rostok sitting on it.
// Uses $, state, say, move and flow of ui.js; everything here runs only after that has started.
window.VelmSettings = (() => {
  let chapter = 'general', goal = '', seen = null, wallAsked = false;
  const root = () => document.getElementById('settings'), lines = () => $('.lines', root());

  // ---- chapters and search
  // Letters with signs are found without them: "е" finds "ё", "o" finds "ö".
  const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // All chapters lie one under another. A press on a chapter rolls to it, and while one scrolls the highlight goes along.
  function show(name = chapter, asked = '', at = false) {
    const start = name === 'home'; // the new tab has its lines in "Look"
    if (start) name = 'look';
    const words = plain(asked).split(/\s+/).filter(Boolean), had = root().classList.contains('asked');
    if ($('[data-part=' + name + ']', root())) chapter = name;
    let found = 0;
    for (const part of root().querySelectorAll('[data-part]')) {
      let some = false;
      for (const line of part.querySelectorAll('.line, .sets')) {
        const text = words.length && plain([$('h3', part).textContent, line.textContent, line.dataset.also, ...[...line.querySelectorAll('[aria-label]')].map((el) => el.getAttribute('aria-label'))].join(' '));
        const fits = words.every((word) => text.includes(word));
        line.classList.toggle('missed', !fits);
        if (fits && !line.hidden) { some = true; found++; }
      }
      part.hidden = words.length > 0 && !some;
    }
    root().classList.toggle('asked', !!words.length);
    $('.view', root()).hidden = !!words.length;
    $('.nothing', root()).hidden = !words.length || !!found;
    light();
    for (const seg of lines().querySelectorAll('.seg')) if (seg.offsetWidth) flow(seg, $('[aria-checked=true]', seg)); // while it was hidden there was nowhere to put the highlight
    if (words.length) { goal = ''; lines().scrollTop = 0; return; }
    const box = lines(), part = start ? $('#wall-off').closest('.line') : $('[data-part=' + chapter + ']', root());
    const top = start ? part.offsetTop - box.clientHeight / 2 : chapter === 'general' ? 0 : part.offsetTop, way = Math.max(0, Math.min(top, box.scrollHeight - box.clientHeight));
    goal = chapter; // the last ones may be too short to come up to the top: what was pressed stays lit until one scrolls by hand
    if (Math.abs(way - box.scrollTop) > 1) box.scrollTo({ top: way, behavior: at || had || still.matches || !state.motion ? 'instant' : 'smooth' });
  }
  function light() {
    const asked = root().classList.contains('asked');
    title();
    for (const b of root().querySelectorAll('[data-chapter]')) {
      const on = !asked && b.dataset.chapter === chapter;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    }
    flow($('.chapters', root()), $('.chapters .on', root()));
  }
  function rolled() {
    if (goal || root().classList.contains('asked')) return;
    const box = lines(), end = box.scrollTop > box.scrollHeight - box.clientHeight - 2, parts = [...root().querySelectorAll('[data-part]')];
    const now = end && box.scrollTop > 2 ? parts.at(-1) : parts.findLast((p) => p.offsetTop < box.scrollTop + box.clientHeight * 0.3) || parts[0];
    if (now.dataset.part === chapter) return;
    chapter = now.dataset.part;
    light();
  }
  const title = () => { if (!root().hidden) $('.library nav h2').textContent = root().classList.contains('asked') ? say('Настройки') : $('.chapters [data-chapter=' + chapter + ']', root()).textContent.trim(); };
  function start(find) {
    for (const b of root().querySelectorAll('[data-chapter]')) b.onclick = () => { find.value = ''; show(b.dataset.chapter); };
    for (const b of root().querySelectorAll('[data-preset]')) b.onclick = () => send('preset', b.dataset.preset);
    for (const strip of root().querySelectorAll('[data-hue]')) {
      let asked = 0; // the window follows the point, but not more often than it is drawn
      strip.oninput = () => { point(strip, strip.value, .55); asked ||= requestAnimationFrame(() => { asked = 0; send('set', { key: strip.dataset.hue, value: 'h' + strip.value }); }); };
    }
    window.velm.on('view', paper);
    lines().addEventListener('scroll', rolled, { passive: true });
    for (const name of ['wheel', 'pointerdown', 'keydown']) lines().addEventListener(name, () => { goal = ''; }, { passive: true });
  }

  const point = (strip, h, s) => strip.style.setProperty('--now', `hsl(${h} ${Math.round(s * 100)}% 62%)`);
  // The point stands at the colour the window has now, a ready one or that of the site too. In the hand it is led by the hand.
  function strips(h, s) {
    h = (Math.round(h) % 360 + 360) % 360;
    for (const strip of root().querySelectorAll('[data-hue]')) if (!strip.matches(':active')) { strip.value = h; point(strip, h, Math.min(s, .55)); }
  }

  // ---- the small window
  async function paper(bytes) {
    const canvas = $('.v-page canvas', root());
    canvas.hidden = !bytes;
    if (!bytes) return;
    try {
      const image = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' })), k = Math.max(900 / image.width, 300 / image.height);
      const w = image.width * k, h = image.height * k;
      canvas.getContext('2d').drawImage(image, (900 - w) / 2, (300 - h) / 2, w, h);
      image.close();
    } catch { canvas.hidden = true; }
  }
  function draw() {
    title();
    $('.sprout', root()).dataset.wear = state.petWear;
    $('.only-pet', root()).hidden = !state.pet;
    const view = $('.view', root()), { sets } = state, open = state.popup === 'library' && !root().hidden;
    Object.assign(view.dataset, { layout: state.layout, narrow: state.side.narrow, mark: state.mark, live: state.liveOn, google: state.google, ai: state.ai, shield: state.shield, pet: state.pet });
    $('.v-field span', view).textContent = window.VelmAddress.ENGINES[state.engine].name;
    $('.v-isle b', view).style.setProperty('--n', state.quick.length);
    for (const b of root().querySelectorAll('[data-preset]')) if (b.dataset.preset !== 'back') b.setAttribute('aria-pressed', String(sets.on === b.dataset.preset));
    $('[data-preset=back]', root()).hidden = !sets.back;
    if (!open) { seen = null; wallAsked = false; return; }
    if (!wallAsked || seen?.wall !== state.wall) { wallAsked = true; send('viewWall'); }
    const now = { dark: matchMedia('(prefers-color-scheme:dark)').matches, colours: state.accentLight + state.accentDark, layout: state.layout, narrow: state.side.narrow, shield: state.shield, live: state.liveOn, pet: state.pet, wear: state.petWear, wall: state.wall, engine: state.engine, hints: state.hints, motion: state.motion, set: sets.on };
    if (seen && state.pet) {
      const other = Object.keys(now).filter((k) => now[k] !== seen[k]);
      if (other.length) react(other, now);
    }
    seen = now;
  }
  // The theme comes a moment after the choice.
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (seen) draw(); });

  // ---- Rostok beside the settings: a short answer to what was just changed. A new one takes the place of the old one; at rest nothing moves.
  function react(changed, now) {
    const pet = $('.sprout', root()), at = (name) => $('.s-' + name, pet), is = (name) => changed.includes(name);
    pet.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    const go = (name, frames, duration, easing = 'ease-in-out') => move(at(name), frames, { duration, easing });
    const blink = (ms, hold) => go('eyes', [{ scale: '1 1' }, { scale: '1 .1', offset: hold ? 0.18 : 0.5 }, ...(hold ? [{ scale: '1 .1', offset: 0.8 }] : []), { scale: '1 1' }], ms);
    const hop = () => go('all', [{ translate: '0 0', scale: '1 1' }, { translate: '0 0', scale: '1.06 .9', offset: 0.18 }, { translate: '0 -9px', scale: '.97 1.05', offset: 0.5 }, { translate: '0 0', scale: '1.05 .93', offset: 0.82 }, { translate: '0 0', scale: '1 1' }], 520);
    const look = (x, y) => go('eyes', [{ translate: '0 0' }, { translate: x + 'px ' + y + 'px', offset: 0.2 }, { translate: x + 'px ' + y + 'px', offset: 0.75 }, { translate: '0 0' }], 1100);
    if (is('pet')) go('all', [{ translate: '0 46px' }, { translate: '0 0' }], 520, spring());
    else if (is('dark') && now.dark) { // a yawn
      blink(1700, true);
      go('all', [{ scale: '1 1' }, { scale: '.96 1.08', offset: 0.4 }, { scale: '1.02 .97', offset: 0.8 }, { scale: '1 1' }], 1700);
    } else if (is('dark')) { blink(420); hop(); }
    else if (is('shield') && now.shield) {
      go('shield', [{ scale: '0', translate: '0 10px' }, { scale: '1.14', translate: '0 -2px', offset: 0.16 }, { scale: '1', translate: '0 0', offset: 0.26 }, { scale: '1', translate: '0 0', offset: 0.86 }, { scale: '0', translate: '0 10px' }], 2100);
      go('all', [{ scale: '1 1' }, { scale: '1.05 .95', offset: 0.16 }, { scale: '1 1', offset: 0.3 }, { scale: '1 1' }], 2100);
    } else if (is('shield')) { go('shield', [{ scale: '1', translate: '0 0', rotate: '0deg' }, { scale: '.9', translate: '6px 26px', rotate: '50deg' }], 520, 'ease-in'); look(1.5, 3); }
    else if (is('live') && now.live) go('all', [{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '7deg' }, { rotate: '-7deg' }, { rotate: '7deg' }, { rotate: '0deg' }], 1300);
    else if (is('layout') || is('narrow')) look(now.layout === 'none' ? 0 : -3.4, now.layout === 'none' ? 3 : now.layout === 'top' ? -3 : 0);
    else if (is('colours') || is('wall') || is('set') || is('wear')) hop();
    else blink(260);
  }
  // He has the colour of the big one.
  function colour(h, s) { strips(h, s);
    const pet = $('.sprout', root()), { hue, k, up, shade } = window.VelmPet.shadeOf(h, s);
    pet.dataset.shade = shade;
    for (const [name, value] of [['--hue', hue.toFixed(1)], ['--k', k.toFixed(4)], ['--up', up.toFixed(3)]]) pet.style.setProperty(name, value);
  }

  return { start, show, draw, colour, get chapter() { return chapter; } };
})();
