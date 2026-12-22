// Movement: springs instead of straight lines, and a drop that flows from one choice to another.
// Only the interface moves; web pages are never touched. The setting "Анимации" and Windows' own "Animation effects" turn all of it off.
(function () {
  const system = matchMedia('(prefers-reduced-motion:reduce)');
  let on = true;
  const still = { get matches() { return !on || system.matches; } };
  const mark = () => document.documentElement.classList.toggle('still', still.matches);
  const enable = (value) => { on = value; mark(); };
  system.addEventListener('change', mark);
  mark();
  const style = getComputedStyle(document.documentElement);
  const spring = () => style.getPropertyValue('--spring').trim() || 'ease-out';
  const settle = () => style.getPropertyValue('--settle').trim() || 'ease-out';
  const move = (el, frames, options) => (still.matches ? null : el.animate(frames, options));

  // Words change their length with the language and the font: the highlight must stay under its item.
  const watch = new ResizeObserver((changes) => { for (const box of new Set(changes.map((c) => c.target.parentNode))) if (box?.drop?.at) settleAt(box); });
  function settleAt(box) {
    const { drop } = box, t = drop.target;
    if (!box.contains(t) || !t.offsetWidth) return;
    const { at } = drop, to = { x: t.offsetLeft, y: t.offsetTop, w: t.offsetWidth, h: t.offsetHeight };
    if (at.x === to.x && at.y === to.y && at.w === to.w && at.h === to.h) return;
    drop.getAnimations().forEach((a) => a.cancel());
    drop.at = to;
    Object.assign(drop.style, { translate: to.x + 'px ' + to.y + 'px', width: to.w + 'px', height: to.h + 'px' });
  }

  // The highlight of a list is one drop: it slides to the chosen item, stretching on the way.
  function flow(box, target) {
    const drop = box.drop || (box.drop = Object.assign(document.createElement('i'), { className: 'drop' }));
    if (drop.parentNode !== box) box.append(drop);
    if (!target || !target.offsetWidth) { drop.hidden = true; drop.at = null; return; }
    drop.target = target;
    for (const el of box.children) if (el !== drop) watch.observe(el);
    const to = { x: target.offsetLeft, y: target.offsetTop, w: target.offsetWidth, h: target.offsetHeight };
    const was = drop.at;
    if (was && was.x === to.x && was.y === to.y && was.w === to.w && was.h === to.h) return;
    // From where it is seen now, even in the middle of the previous move.
    const seen = was && getComputedStyle(drop), [x, y = '0px'] = was ? seen.translate.split(' ') : [];
    const from = was && { translate: x === 'none' ? '0px 0px' : x + ' ' + y, width: seen.width, height: seen.height };
    drop.hidden = false;
    drop.at = to;
    const place = { translate: to.x + 'px ' + to.y + 'px', width: to.w + 'px', height: to.h + 'px' };
    Object.assign(drop.style, place);
    if (!was) return;
    drop.getAnimations().forEach((a) => a.cancel());
    move(drop, [from, place], { duration: 460, easing: spring() });
    const across = Math.abs(to.x - was.x) > Math.abs(to.y - was.y);
    const pull = Math.min(0.22, Math.hypot(to.x - was.x, to.y - was.y) / 500) + 0.04;
    const long = 1 + (across ? pull * 0.5 : pull), thin = 1 - pull * 0.5;
    move(drop, { scale: ['1 1', across ? long + ' ' + thin : thin + ' ' + long, '1 1'] }, { duration: 340, easing: 'ease-in-out' });
  }

  // Items that stay slide to their new places, new ones come up like a bubble.
  const places = (list) => new Map([...list].map((el) => [el, [el.offsetLeft, el.offsetTop]]));
  function shift(before, list) {
    if (still.matches || !before.size) return;
    for (const el of list) {
      const old = before.get(el);
      if (!old) { move(el, [{ opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1 }], { duration: 420, easing: spring() }); continue; }
      const dx = old[0] - el.offsetLeft, dy = old[1] - el.offsetTop;
      if (dx || dy) move(el, [{ translate: dx + 'px ' + dy + 'px' }, { translate: '0px 0px' }], { duration: 420, easing: spring() });
    }
  }

  // What is closed shrinks away where it was, while the others are already closing the gap.
  function burst(el, at) {
    const box = el.parentNode, { offsetWidth: w, offsetHeight: h } = el;
    if (still.matches || !at || !w) return el.remove();
    delete el.dataset.id;
    el.inert = true;
    Object.assign(el.style, { position: 'absolute', left: at[0] + 'px', top: at[1] + 'px', width: w + 'px', height: h + 'px', pointerEvents: 'none' });
    box.append(el);
    move(el, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.8 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).onfinish = () => el.remove();
  }

  // Runs `change` and lets the box grow or shrink to its new height.
  function grow(box, change) {
    const old = box.offsetHeight;
    box.growing?.cancel();
    change();
    const now = box.offsetHeight;
    if (old && now && Math.abs(old - now) > 1) box.growing = move(box, [{ height: old + 'px' }, { height: now + 'px' }], { duration: 340, easing: settle() });
  }

  // A squeeze, as if the drop was touched.
  const squeeze = (el, wide = 1.05, low = 0.9) => move(el, { scale: ['1 1', wide + ' ' + low, '0.99 1.02', '1 1'] }, { duration: 420, easing: 'ease-in-out' });

  window.VelmMotion = { flow, places, shift, burst, grow, squeeze, move, spring, enable, still };
})();
