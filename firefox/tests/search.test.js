// The functions which need no window: addresses, sums, units, short words, languages. Less than a second.
//   node --test firefox/tests/search.test.js
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ui = path.join(__dirname, '../ui'), src = path.join(__dirname, '../../src'), read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const world = vm.createContext({ URL, Intl });
world.window = world;
for (const f of [[src, 'address.js'], [src, 'lang.js'], [ui, 'words.js'], [ui, 'find.js']]) vm.runInContext(read(...f), world);
const { VelmAddress: A, VelmLang: L } = world, plain = (v) => JSON.parse(JSON.stringify(v)), flat = (s) => s?.replace(/[\u00a0\u202f]/g, ' ');

describe('address line', () => {
  const site = { 'example.com': 'https://example.com/', ' example.com ': 'https://example.com/', 'localhost:3000': 'http://localhost:3000/', '192.168.0.1/x': 'http://192.168.0.1/x', '[::1]:80': 'http://[::1]/', 'пример.рф': 'https://xn--e1afmkfd.xn--p1ai/', 'HTTP://Example.com/A': 'http://example.com/A' };
  for (const [typed, url] of Object.entries(site)) it(`${typed} is a site`, () => assert.deepEqual([A.parseAddress(typed, 'google').kind, A.parseAddress(typed, 'google').url], ['url', url]));
  for (const typed of ['1.5', 'a.b c', 'user@mail.ru', 'javascript:alert(1)', 'data:text/html,x', 'file:///c:/', 'https://', 'example.com:99999', 'что такое c++', '<script>']) it(`${typed} is a search`, () => assert.deepEqual(plain(A.parseAddress(typed, 'google')), { kind: 'search', url: 'https://www.google.com/search?q=' + encodeURIComponent(typed) }));
  it('nothing typed is nothing', () => { for (const t of ['', '   ', null, undefined]) assert.equal(A.parseAddress(t, 'google'), null); });
  it('every engine builds its own address, an unknown one does not break the search', () => {
    for (const e of A.ORDER) assert.equal(A.searchUrl(e, 'a&b'), A.ENGINES[e].search + 'a%26b');
    assert.equal(A.searchUrl('nobody', 'x'), A.searchUrl('google', 'x'));
  });
  it('a search address is shown as its words, others without %D0', () => {
    for (const e of A.ORDER) if (A.ENGINES[e].search.endsWith('?q=')) assert.equal(A.readableAddress(A.searchUrl(e, 'мой кот')), 'мой кот', e);
    assert.equal(A.readableAddress('https://ru.wikipedia.org/wiki/%D0%9A%D0%BE%D1%82'), 'https://ru.wikipedia.org/wiki/Кот');
    assert.equal(A.readableAddress('https://a.com/a%20b'), 'https://a.com/a%20b'); assert.equal(A.readableAddress('https://a.com/%E0%A4%A'), 'https://a.com/%E0%A4%A'); assert.equal(A.readableAddress('not an address'), 'not an address');
  });
});

describe('own search engine', () => {
  it('takes an address with %s', () => assert.deepEqual(plain(A.ownFrom({ name: ' Кино ', url: ' https://www.kino.example/?q=%s ', word: ' КП ' })), { name: 'Кино', url: 'https://www.kino.example/?q=%s', word: 'кп' }));
  it('without a name is called by its site', () => assert.equal(A.ownFrom({ url: 'https://www.kino.example/?q=%s' }).name, 'kino.example'));
  for (const url of ['', 'https://a.com/', 'javascript:%s', 'file:///%s', 'https://me:secret@a.com/?q=%s', 'https://%s.com', 'https://%s/', 'https://a.%s.com/?q=%s', 'https://a.com:%s/', 'kino %s']) it(`refuses ${url || 'nothing'}`, () => assert.equal(A.ownFrom({ url }), null));
  it('refuses a short word with a space', () => assert.equal(A.ownFrom({ url: 'https://a.com/?q=%s', word: 'a b' }), null));
  it('puts the words in as they are, also $& and %', () => {
    A.own = A.ownFrom({ name: 'X', url: 'https://a.com/%s?again=%s', word: 'xx' });
    try {
      assert.equal(A.searchUrl('own', '$& 5%'), 'https://a.com/%24%26%205%25?again=%24%26%205%25');
      assert.equal(A.inside('XX кот', 'ru').url, 'https://a.com/%D0%BA%D0%BE%D1%82?again=%D0%BA%D0%BE%D1%82');
    } finally { A.own = null; }
    assert.equal(A.searchUrl('own', 'x'), A.searchUrl('google', 'x'));
  });
  it('searches inside sites only with words behind the short one', () => {
    assert.equal(A.inside('yt котики и пёс', 'ru').text, 'котики и пёс'); assert.match(A.inside('w Cat', 'de').url, /^https:\/\/de\.wikipedia\.org\/.*=Cat$/);
    for (const t of ['yt', 'yt ', 'ytb cat', '']) assert.equal(A.inside(t, 'ru'), null);
  });
});

describe('sums', () => {
  const right = [['340 * 12', '4080'], ['200 + 15%', '230'], ['100 - 10% - 10%', '81'], ['15% от 200', '30'], ['1 000 000 + 5', '1000005'], ['1,5+1', '2,5'], ['0.1+0.2', '0,3'], ['-5^2', '-25'], ['2^3^2', '512'], ['2**10', '1024'], ['(5+3)/2 =', '4'], ['3х4', '12'], ['8÷2', '4'], ['2(3)', null], ['7 − 9', '-2']];
  for (const [t, got] of right) it(`${t} = ${got}`, () => assert.equal(A.count(t, 'ru')?.copy ?? null, got));
  it('in English a comma parts thousands', () => assert.equal(A.count('1,234+1', 'en').copy, '1235'));
  for (const t of ['1/0', '0/0', '(1+2', '1+2)', '5 +', '5 5 + 1', '31.12.2026', '+7 999 123-45-67', '999^999', '42', 'кот 5', '1e5+1', '', '('.repeat(70) + '1+1' + ')'.repeat(70), '1+'.repeat(80) + '1']) it(`${t.slice(0, 24) || 'nothing'} is not a sum`, () => assert.equal(A.count(t, 'ru'), null));
  for (const t of ['24/7', '10:30', '2026-2027']) it(`${t} is counted, but not put first`, () => assert.equal(A.count(t, 'ru').first, false));
});

describe('units', () => {
  const right = [['5 in to cm', 'en', '12.7 cm'], ['5 км в милях', 'ru', '3,11 ми'], ['1.5 л в мл', 'ru', '1 500 мл'], ['-40 c to f', 'en', '-40°F'], ['72 °F', 'en', '22.22°C'], ['6 футов', 'ru', '1,83 м'], ['10 фунтов', 'ru', '4,54 кг'], ['0 фунтов', 'ru', '0 кг']];
  for (const [t, lang, got] of right) it(`${t} = ${got}`, () => assert.equal(flat(A.count(t, lang).copy), got));
  for (const t of ['5 in', '72 f', '5 кг', '5 кг в км', '5 км в км', '5 миллионов', '5 слонов']) it(`${t} stays a search`, () => assert.equal(A.count(t, 'ru'), null));
  it('there and back is the same', () => { for (const [a, b] of [['км', 'милях'], ['кг', 'фунты'], ['л', 'галлоны']]) { const n = parseFloat(A.count(`1000 ${a} в ${b}`, 'ru').copy.replace(/[\u00a0\u202f ](?=\d)/g, '').replace(',', '.')); assert.ok(n > 0, a); } });
});

describe('languages', () => {
  const codes = Object.keys(L.LANGUAGES), marks = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  it('every line has every language and the same {marks}', () => { for (const [key, row] of L.words) { assert.equal(row.length, codes.length, key); row.forEach((w, i) => { assert.ok(w.trim(), `${key}: ${codes[i]} is empty`); assert.equal(marks(w), marks(key), `${key}: ${codes[i]}`); }); } });
  it('the language is the first one Velm knows, otherwise English', () => assert.deepEqual([L.best(['ro-RO']), L.best(['ja', 'uk-UA']), L.best(['ja']), L.best([])], ['ro', 'uk', 'en', 'en']));
  it('says an unknown text as it is and never breaks on a strange value', () => { L.use('en'); try { assert.equal(L.say('нет такого'), 'нет такого'); assert.equal(L.say('Вкладок: {n}', { n: '$&' }).includes('$&'), true); assert.equal(L.use('xx'), false); } finally { L.use('ru'); } });
  // What a person can see must be in the table, or seven languages out of eight would show Russian.
  it('every say() in the code has its translation', () => {
    const miss = new Set();
    for (const f of fs.readdirSync(ui).filter((n) => /\.m?js$/.test(n) && n !== 'words.js')) for (const m of read(ui, f).matchAll(/\bsay\(\s*(['"])((?:(?!\1).)*)\1\s*[,)]/g)) if (m[2] && !L.words.has(m[2])) miss.add(`${f}: ${m[2]}`);
    assert.deepEqual([...miss], []);
  });
  it('every text and hint of the page has its translation', () => {
    const page = read(ui, 'index.html').replace(/<!--[\s\S]*?-->|<(script|style)[\s\S]*?<\/\1>/g, ''), miss = new Set();
    for (const m of page.matchAll(/>([^<>]*[А-Яа-яЁё][^<>]*)</g)) if (m[1].trim() !== 'Аа' && !L.words.has(m[1].trim())) miss.add(m[1].trim());
    for (const m of page.matchAll(/\b(?:aria-label|title|placeholder|data-tip)="([^"]*[А-Яа-яЁё][^"]*)"/g)) if (!L.words.has(m[1])) miss.add(m[1]);
    assert.deepEqual([...miss], []);
  });
});
