// Starts the built Velm with a throwaway profile, opens real sites and looks at what came out.
//   node firefox/check.js C:\mozilla-source\velm
// It talks to the browser through Marionette, the remote control built into Firefox. Signs in nowhere.
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const program = ['velm.exe', 'firefox.exe'].map((n) => path.join(process.argv[2], 'obj-velm/dist/bin', n)).find((f) => fs.existsSync(f));
const shots = path.join(__dirname, 'shots');
const { Remote, sleep } = require('./remote.js');

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'velm-gecko-')), port = 2900 + Math.floor(Math.random() * 90);
  fs.mkdirSync(shots, { recursive: true });
  fs.writeFileSync(path.join(profile, 'user.js'), `user_pref("marionette.port", ${port});\nuser_pref("velm.language", "ru");\n// Settings a person has, not those for tests: with them neither the shield nor the dictionaries work.\nuser_pref("remote.prefs.recommended", false);\nuser_pref("widget.windows.window_occlusion_tracking.enabled", false);\n`);
  const child = spawn(program, ['-no-remote', '-profile', profile, '-marionette'], { stdio: 'ignore', env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' } });
  let failed = 0;
  const step = async (name, run) => { try { const note = await run(); console.log('ok  ' + name + (note ? ': ' + note : '')); } catch (error) { failed++; console.log('НЕТ ' + name + ': ' + error.message.split('\n')[0]); } };
  try {
    const velm = await Remote.open(port);
    await velm.send('WebDriver:NewSession', { capabilities: { alwaysMatch: { acceptInsecureCerts: false, pageLoadStrategy: 'eager' } } });
    await velm.send('WebDriver:SetTimeouts', { pageLoad: 30000, script: 15000 });
    // The whole window, panels included.
    const shot = async (name) => {
      const data = await velm.chrome(`return (async () => {
        const box = document.documentElement.getBoundingClientRect(), context = window.browsingContext.currentWindowGlobal;
        const picture = await context.drawSnapshot(new DOMRect(0, 0, box.width, box.height), 1, 'white');
        const canvas = document.createElementNS('http://www.w3.org/1999/xhtml', 'canvas'); canvas.width = picture.width; canvas.height = picture.height;
        canvas.getContext('2d').drawImage(picture, 0, 0); return canvas.toDataURL().split(',')[1]; })()`);
      fs.writeFileSync(path.join(shots, name + '.png'), Buffer.from(data, 'base64'));
    };
    await step('в новом профиле приветствие приходит само, один раз', async () => {
      const r = await velm.chrome(`return (async () => { const wait = (ms) => new Promise((d) => setTimeout(d, ms)); for (let i = 0; i < 80 && window.velm?.popup?.kind != 'welcome'; i++) await wait(100); const kind = window.velm.popup?.kind; window.velm.commands.closePopup(); await wait(400); return [kind, Services.prefs.getBoolPref('velm.welcomed'), !window.velm.popup]; })()`);
      assert.deepEqual(r, ['welcome', true, true]);
    });
    await step('имя и версия', async () => {
      const info = await velm.chrome(`const b = Services.strings.createBundle('chrome://branding/locale/brand.properties'); return [b.GetStringFromName('brandShortName'), Services.appinfo.version, document.title];`);
      assert.equal(info[0], 'Velm');
      return info.join(', ');
    });
    await step('телеметрия выключена, вкладки Firefox не сбоку', async () => {
      const on = await velm.chrome(`return ['datareporting.healthreport.uploadEnabled', 'datareporting.policy.dataSubmissionEnabled', 'sidebar.verticalTabs'].map((p) => Services.prefs.getBoolPref(p));`);
      assert.deepEqual(on, [false, false, false]);
    });
    await sleep(1500); await shot('start');
    for (const [name, url, look] of [
      ['wikipedia', 'https://ru.wikipedia.org/', 'document.querySelectorAll("a").length > 50'],
      ['youtube', 'https://www.youtube.com/', '!!document.querySelector("ytd-app, form[action*=consent]")'],
      ['google', 'https://www.google.com/', '!!document.querySelector("textarea[name=q], form")'],
      ['signin', 'https://accounts.google.com/', '!!document.querySelector("input[type=email], input[name=identifier], #identifierId")'],
      ['github', 'https://github.com/', 'document.querySelectorAll("a").length > 30'],
      ['addons', 'https://addons.mozilla.org/ru/firefox/addon/ublock-origin/', '/uBlock/.test(document.title)']
    ]) await step(name, async () => {
      await velm.send('WebDriver:Navigate', { url });
      let good = false;
      for (let i = 0; i < 20 && !good; i++) { good = await velm.run('return ' + look).catch(() => false); if (!good) await sleep(500); }
      await sleep(1200); await shot(name);
      const [title, host] = await velm.run('return [document.title, location.host]');
      assert.ok(good, 'страница не такая, как ожидалось: ' + title);
      return title + ' (' + host + ')';
    });
    await step('щит включён', async () => assert.equal(await velm.chrome("return Services.prefs.getBoolPref('privacy.trackingprotection.enabled')"), true));
    await step('реклама спрятана, для сайта её можно вернуть', async () => {
      await velm.send('WebDriver:Navigate', { url: 'https://example.com/' });
      const seen = async (want) => { let is; for (let i = 0; i < 40; i++) { is = await velm.run('let a = document.getElementById("AD_300"); if (!a) { a = document.createElement("div"); a.id = "AD_300"; a.textContent = "ad"; document.body.append(a); } return a.offsetHeight > 0').catch(() => null); if (is === want) return true; await sleep(300); } return false; };
      assert.ok(await seen(false), 'реклама видна');
      await velm.chrome('velm.commands.shieldHere()'); assert.ok(await seen(true), 'не вернулась');
      await velm.chrome('velm.commands.shieldHere()'); assert.ok(await seen(false), 'не спряталась снова');
    });
    await step('YouTube без рекламы в ответах', async () => {
      await velm.send('WebDriver:Navigate', { url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw' });
      let r; for (let i = 0; i < 30; i++) { r = await velm.run('const w = window.wrappedJSObject || window, p = w.ytInitialPlayerResponse; return p ? [!!p.videoDetails, ["adPlacements", "adSlots", "playerAds"].filter((k) => k in p).join()] : null').catch(() => null); if (r) break; await sleep(400); }
      assert.deepEqual(r, [true, '']);
    });
    await step('перевод страницы', async () => {
      await velm.send('WebDriver:Navigate', { url: 'https://en.wikipedia.org/wiki/Bread' });
      // The first time a dictionary of some tens of megabytes is downloaded.
      const wait = async (state) => { for (let i = 0; i < 90; i++) { const t = await velm.chrome('return JSON.parse(velm.parts.main.sent).translate'); if (t?.from && t.state === state) return true; await sleep(500); } return false; };
      const title = async (test) => { let text = ''; for (let i = 0; i < 24; i++) { text = await velm.run('return document.querySelector("h1").innerText').catch(() => ''); if (test.test(text)) break; await sleep(500); } return text; };
      assert.ok(await wait(''), 'язык не распознан');
      await velm.chrome('velm.commands.translate()'); assert.ok(await wait('done'), 'не перевелось');
      const now = await title(/[а-яё]/i); assert.match(now, /[а-яё]/i); await shot('translated');
      await velm.chrome('velm.commands.translate()'); const back = await title(/^Bread$/); assert.equal(back, 'Bread');
      return back + ' → ' + now;
    });
    await step('видео и звук', async () => {
      const can = await velm.run(`const v = document.createElement('video'); return ['video/mp4; codecs="avc1.640028"', 'audio/mp4; codecs="mp4a.40.2"', 'video/webm; codecs="vp9"', 'video/mp4; codecs="av01.0.05M.08"'].map((t) => v.canPlayType(t));`);
      assert.ok(can.every(Boolean), can.join());
      return 'H.264, AAC, VP9, AV1';
    });
    await velm.send('Marionette:Quit', { flags: ['eForceQuit'] }).catch(() => {});
  } catch (error) { failed++; console.log(error); }
  await Promise.race([new Promise((done) => child.on('exit', done)), sleep(8000)]);
  if (child.exitCode === null) child.kill();
  await sleep(500);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  console.log(failed ? 'Не прошло: ' + failed : 'Готово');
  process.exit(failed ? 1 : 0);
})();
