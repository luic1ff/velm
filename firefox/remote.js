// Talks to Velm through Marionette, the remote control built into Firefox.
const net = require('node:net');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

class Remote {
  constructor(socket) {
    this.waiting = new Map(); this.id = 0; this.data = Buffer.alloc(0); this.socket = socket;
    socket.on('data', (part) => {
      this.data = Buffer.concat([this.data, part]);
      for (;;) {
        const colon = this.data.indexOf(':');
        if (colon < 0) return;
        const size = Number(this.data.subarray(0, colon));
        if (this.data.length < colon + 1 + size) return;
        const message = JSON.parse(this.data.subarray(colon + 1, colon + 1 + size));
        this.data = this.data.subarray(colon + 1 + size);
        if (!Array.isArray(message)) { this.ready?.(); continue; }
        const [, id, error, result] = message, wait = this.waiting.get(id);
        this.waiting.delete(id);
        if (error) wait?.fail(new Error(error.error + ': ' + error.message)); else wait?.done(result);
      }
    });
  }
  static async open(port) {
    for (let i = 0; i < 120; i++) {
      const socket = await new Promise((done) => { const s = net.connect(port, '127.0.0.1', () => done(s)); s.on('error', () => done(null)); });
      if (socket) { const remote = new Remote(socket); await new Promise((done) => { remote.ready = done; }); socket.on('error', () => {}); return remote; }
      await sleep(500);
    }
    throw new Error('Velm did not answer');
  }
  send(name, params = {}) {
    const id = ++this.id, text = JSON.stringify([0, id, name, params]);
    this.socket.write(Buffer.byteLength(text) + ':' + text);
    return new Promise((done, fail) => this.waiting.set(id, { done, fail }));
  }
  async run(script, args = []) { return (await this.send('WebDriver:ExecuteScript', { script, args })).value; }
  async chrome(script, args) {
    await this.send('Marionette:SetContext', { value: 'chrome' });
    try { return await this.run(script, args); } finally { await this.send('Marionette:SetContext', { value: 'content' }); }
  }
}

module.exports = { Remote, sleep };
