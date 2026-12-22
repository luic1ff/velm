// Runs beside every web page, invisible to it. Tells Velm two things: which way the page is being scrolled,
// and that something was typed (never what), so that the tab is not put to sleep and the text lost.
const { ipcRenderer } = require('electron');

window.addEventListener('input', () => ipcRenderer.send('velm:typed'), { capture: true, once: true, passive: true });

const places = new WeakMap();
let run = 0, said = null, saidAt = 0;

window.addEventListener('scroll', ({ target }) => {
  const box = target === document ? document.scrollingElement : target;
  if (!box || box.clientHeight < window.innerHeight / 2) return; // small lists inside the page do not count
  const y = box.scrollTop, moved = y - (places.get(box) || 0);
  places.set(box, y);
  if (!moved) return;
  run = (moved > 0) === (run > 0) ? run + moved : moved;
  const down = y <= 8 ? false : run > 28 ? true : run < -28 ? false : null;
  const now = Date.now();
  if (down === null || (down === said && now - saidAt < 250)) return;
  said = down;
  saidAt = now;
  ipcRenderer.send('velm:scroll', down);
}, { capture: true, passive: true });
