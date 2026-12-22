// What the living island tells about: sound and video in pages, and a timer. Knows nothing about windows.

const ALL = `[...document.querySelectorAll('video,audio')]`;
const CODE = {
  about: `(() => { const all = ${ALL}.filter((m) => !m.paused && !m.ended), m = navigator.mediaSession && navigator.mediaSession.metadata;
    return { title: String(m && m.title || '').slice(0, 200), artist: String(m && m.artist || '').slice(0, 200), video: all.some((v) => v.videoWidth > 0) }; })()`,
  pause: `(() => { const all = ${ALL}.filter((m) => !m.paused && !m.muted); all.forEach((m) => m.pause()); return all.length; })()`,
  play: `(() => { const one = ${ALL}.find((m) => m.paused && !m.ended && m.currentTime > 0); if (one) one.play().catch(() => {}); return one ? 1 : 0; })()`,
  // Into the small window and back.
  pip: `(async () => {
    if (document.pictureInPictureElement) { await document.exitPictureInPicture(); return 'out'; }
    const size = (v) => v.clientWidth * v.clientHeight;
    const v = [...document.querySelectorAll('video')].filter((v) => v.readyState > 0 && v.videoWidth).sort((a, b) => a.paused - b.paused || size(b) - size(a))[0];
    if (!v) return '';
    v.removeAttribute('disablepictureinpicture');
    await v.requestPictureInPicture();
    return 'in';
  })()`
};

// Players often sit in a frame of another site, so every frame is asked. The answers come from the page: treat them as its words.
async function ask(contents, name, enough = () => false) {
  const answers = [];
  if (!contents || contents.isDestroyed()) return answers;
  for (const frame of contents.mainFrame.framesInSubtree.slice(0, 30)) {
    try {
      const answer = await Promise.race([frame.executeJavaScript(CODE[name], true), new Promise((done, fail) => setTimeout(fail, 1500, new Error('slow')))]);
      if (answer) answers.push(answer);
      if (enough(answer)) break;
    } catch { /* the frame is gone, busy or forbids it */ }
  }
  return answers;
}

async function about(contents) {
  const answers = await ask(contents, 'about');
  const named = answers.find((a) => a.title) || {};
  return { title: String(named.title || ''), artist: String(named.artist || ''), video: answers.some((a) => a.video) };
}

const count = (answers) => answers.reduce((sum, n) => sum + (Number(n) || 0), 0);
const pause = async (contents) => count(await ask(contents, 'pause'));
const play = async (contents) => count(await ask(contents, 'play', (n) => n > 0));
const pip = async (contents) => String((await ask(contents, 'pip', Boolean)).at(-1) || '');

const RINGS = 60 * 1000;

class Timer {
  constructor(changed, rang) { Object.assign(this, { changed, rang, id: 0, on: false }); }

  start(seconds) {
    if (!(seconds >= 1 && seconds <= 24 * 3600)) return;
    Object.assign(this, { id: this.id + 1, on: true, ringing: false, paused: false, total: seconds * 1000 });
    this.run(this.total);
  }

  run(left) {
    clearTimeout(this.clock);
    this.left = left;
    this.ends = Date.now() + left;
    if (!this.paused) this.clock = setTimeout(() => {
      this.ringing = true;
      this.clock = setTimeout(() => this.stop(), RINGS);
      this.rang();
      this.changed();
    }, left);
    this.changed();
  }

  toggle() {
    if (!this.on || this.ringing) return;
    const left = this.paused ? this.left : Math.max(0, this.ends - Date.now());
    this.paused = !this.paused;
    this.run(left);
  }

  stop() { clearTimeout(this.clock); this.on = false; this.changed(); }

  get view() { return { id: this.id, total: this.total, left: this.left, ends: this.ends, paused: this.paused, ringing: this.ringing }; }
}

module.exports = { about, pause, play, pip, Timer };
