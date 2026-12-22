// Ad and tracker blocking, and what sites may ask for.
const { dialog } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { say } = require('./lang');
const { ElectronBlocker } = require('@ghostery/adblocker-electron');

const ALLOW = new Set(['fullscreen', 'pointerLock', 'clipboard-sanitized-write', 'storage-access', 'top-level-storage-access', 'persistent-storage', 'gpu']);
const ASK = {
  media: 'использовать камеру или микрофон',
  geolocation: 'узнать, где вы находитесь',
  'geolocation-approximate': 'узнать ваше примерное местоположение',
  notifications: 'показывать уведомления',
  'clipboard-read': 'читать буфер обмена',
  midi: 'подключаться к MIDI-устройствам',
  fileSystem: 'работать с выбранными файлами',
  openExternal: 'открыть другую программу',
  'local-network': 'обращаться к устройствам в вашей сети',
  'local-network-access': 'обращаться к устройствам в вашей сети',
  'loopback-network': 'обращаться к программам на этом компьютере'
};

function originOf(url) {
  try { return new URL(url).origin; } catch { return ''; }
}

// onMedia learns who was let to the camera or the microphone. The returned function takes the permission back.
function setupPermissions(session, getWindow, onMedia) {
  const answers = new Map(); // kept until Velm is closed
  session.setPermissionRequestHandler(async (contents, permission, callback, details) => {
    if (ALLOW.has(permission)) return callback(true);
    const origin = originOf(details.securityOrigin || details.requestingUrl);
    if (!ASK[permission] || !origin || origin === 'null') return callback(false);
    const what = (details.mediaTypes || []).slice().sort().join('+') || details.externalURL || details.filePath || '';
    const key = [origin, permission, what].join('|');
    if (!answers.has(key)) {
      answers.set(key, dialog.showMessageBox(getWindow(), {
        type: 'question', title: 'Velm', noLink: true,
        message: say('{host} хочет {what}', { host: new URL(origin).host, what: say(ASK[permission]) }),
        detail: details.externalURL ? String(details.externalURL).slice(0, 200) : say('Ответ действует, пока Velm открыт.'),
        buttons: [say('Запретить'), say('Разрешить')], defaultId: 0, cancelId: 0
      }).then((r) => r.response === 1));
    }
    const answer = answers.get(key);
    const allowed = await answer;
    if (permission === 'openExternal') answers.delete(key);
    else answers.set(key, allowed);
    if (allowed && permission === 'media') onMedia(contents, origin, details.mediaTypes?.length ? details.mediaTypes : ['audio', 'video']);
    callback(allowed);
  });
  session.setPermissionCheckHandler((contents, permission, origin) => {
    if (ALLOW.has(permission)) return true;
    const prefix = `${originOf(origin)}|${permission}|`;
    return [...answers].some(([key, value]) => value === true && key.startsWith(prefix));
  });
  return (origin) => { for (const key of [...answers.keys()]) if (key.startsWith(origin + '|media|')) answers.delete(key); };
}

class Shield {
  constructor(session, dir, onBlocked) {
    this.session = session;
    this.cache = path.join(dir, 'filters.bin');
    this.onBlocked = onBlocked;
    this.enabled = false;
    this.failed = false;
  }

  async load() {
    try {
      const age = await fs.stat(this.cache).then((s) => Date.now() - s.mtimeMs, () => Infinity);
      const fresh = age < 3 * 24 * 3600 * 1000;
      const read = fresh ? fs.readFile : async () => { throw new Error('stale'); };
      try {
        this.blocker = await ElectronBlocker.fromPrebuiltAdsAndTracking(fetch, { path: this.cache, read, write: fs.writeFile });
      } catch (error) {
        // Offline: old filters are better than none.
        this.blocker = ElectronBlocker.deserialize(await fs.readFile(this.cache));
      }
      const count = (request) => this.onBlocked(request.tabId);
      this.blocker.on('request-blocked', count);
      this.blocker.on('request-redirected', count);
    } catch (error) {
      this.failed = true;
      console.error('Не удалось загрузить фильтры:', error.message);
    }
  }

  set(on) {
    if (!this.blocker || on === this.enabled) return;
    if (on) this.blocker.enableBlockingInSession(this.session);
    else this.blocker.disableBlockingInSession(this.session);
    this.enabled = on;
  }
}

module.exports = { Shield, setupPermissions };
