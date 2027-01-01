// Every command of Velm must be called by some check. COVERED=files written with COVER=file by look.js and by the tests here, with commas between.
//   COVER=C:/t/a.txt node firefox/look.js …   COVER=C:/t/b.txt node --test firefox/tests/commands.test.js   COVERED=C:/t/a.txt,C:/t/b.txt node --test firefox/tests/all.test.js
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');

// Why a command has no check: it opens something of Windows or of the network that a check must not touch.
const APART = { voice: 'the microphone of the person', moreAddons: 'a page of Mozilla in the network' };

it('no command without a check', { skip: !process.env.COVERED && 'no COVERED' }, () => {
  const said = new Set(process.env.COVERED.split(',').flatMap((f) => fs.readFileSync(f, 'utf8').split(/\s+/))), all = [...said].filter((n) => n[0] === '?').map((n) => n.slice(1));
  assert.ok(all.length > 100, 'the list of commands is not there: add the file of parts.test.js or commands.test.js');
  assert.deepEqual(all.filter((n) => !said.has(n) && !APART[n]), []);
  assert.deepEqual(Object.keys(APART).filter((n) => !all.includes(n)), [], 'in APART, but there is no such command');
});
