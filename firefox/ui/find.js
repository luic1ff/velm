// What the search line can do besides asking: more search engines, one of one's own, short words for searching inside a site, sums and units.
// Loaded after address.js (shared with the Electron sample) in the window and in the parts. Nothing here goes to the network.
(function (root) {
  const A = root.VelmAddress, E = A.ENGINES, parse = A.parseAddress;
  Object.assign(E, {
    bing: { name: 'Bing', search: 'https://www.bing.com/search?q=', hints: 'https://api.bing.com/osjson.aspx?query=' },
    brave: { name: 'Brave', search: 'https://search.brave.com/search?q=', hints: 'https://search.brave.com/api/suggest?q=' },
    ecosia: { name: 'Ecosia', search: 'https://www.ecosia.org/search?q=', hints: 'https://ac.ecosia.org/autocomplete?type=list&q=' },
    startpage: { name: 'Startpage', search: 'https://www.startpage.com/do/search?q=', hints: '' }
  });
  A.ORDER = ['google', 'duckduckgo', 'bing', 'brave', 'ecosia', 'startpage'];
  // One's own: { name, url, word }, %s in the address stands for the words. Without one, "own" means the first engine.
  A.own = null;
  Object.defineProperty(E, 'own', { enumerable: false, get: () => (A.own ? { name: A.own.name, search: A.own.url, hints: '' } : E.google) });
  A.ownFrom = (it) => {
    const name = String(it?.name || '').trim().slice(0, 40), url = String(it?.url || '').trim().slice(0, 1000), word = String(it?.word || '').trim().toLowerCase().slice(0, 12);
    let at = null;
    try { at = new URL(url.replaceAll('%s', 'x')); } catch { /* not an address */ }
    return at && /^https?:$/.test(at.protocol) && !at.username && !at.password && new URL(url.replaceAll('%s', 'y')).host === at.host && url.includes('%s') && !/\s/.test(word) ? { name: name || at.host.replace(/^www\./, ''), url, word } : null;
  };
  const fill = (search, text) => (search.includes('%s') ? search.replaceAll('%s', () => encodeURIComponent(text)) : search + encodeURIComponent(text));
  A.searchUrl = (engine, text) => fill((E[engine] || E.google).search, text);
  A.parseAddress = (text, engine) => { const to = parse(text, engine); return to?.kind === 'search' ? { ...to, url: A.searchUrl(engine, String(text).trim()) } : to; };

  // "yt cats": straight to the search of the site.
  A.shortWords = (lang) => [
    { word: 'yt', name: 'YouTube', host: 'youtube.com', search: 'https://www.youtube.com/results?search_query=' },
    { word: 'w', name: 'Wikipedia', host: lang + '.wikipedia.org', search: `https://${lang}.wikipedia.org/w/index.php?search=` },
    ...(A.own?.word ? [{ word: A.own.word, name: A.own.name, host: '', search: A.own.url }] : [])
  ];
  A.inside = (text, lang) => {
    const [, word, rest] = /^(\S+)\s+(\S.*)$/s.exec(text.trim()) || [], to = word && A.shortWords(lang).findLast((s) => s.word === word.toLowerCase());
    return to ? { ...to, text: rest, url: fill(to.search, rest) } : null;
  };

  // ---- sums: "340 * 12", "(5+3)/2", "200 + 15%", "15% of 200"
  const plain = (text, lang) => {
    let t = text.replace(/[\u00a0\u202f]/g, ' ').replace(/(\d) (?=\d{3}(?!\d))/g, '$1');
    if (lang === 'en') t = t.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
    return t.replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)\s*[xх]\s*(?=[\d(])/gi, '$1*').replace(/[×·]/g, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-').replace(/\*\*/g, '^');
  };
  function sum(text) {
    const parts = text.match(/\d+(?:\.\d+)?|\.\d+|[-+*/^()%]|\S/g) || [];
    let i = 0, signs = 0, deep = 0;
    const no = () => { throw 0; };
    // Each value is { n, part }: a share ("15%") counts from what stands before it when it is added or taken away.
    const one = () => {
      const t = parts[i++];
      if (t === '(') { if (++deep > 50) no(); const v = add(); if (parts[i++] !== ')') no(); deep--; return v; }
      if (!/^[\d.]/.test(t || '')) no();
      return { n: Number(t) };
    };
    const share = () => { let v = one(); while (parts[i] === '%') { i++; signs++; v = { n: v.n / 100, part: true }; } return v; };
    const sign = () => { if (parts[i] === '-') { i++; const v = sign(); return { ...v, n: -v.n }; } return power(); };
    const power = () => { const v = share(); if (parts[i] !== '^') return v; i++; signs++; return { n: v.n ** sign().n }; };
    const times = () => { let v = sign(); while (parts[i] === '*' || parts[i] === '/') { const by = parts[i++], r = sign(); signs++; if (by === '/' && !r.n) no(); v = { n: by === '*' ? v.n * r.n : v.n / r.n }; } return v; };
    const add = () => { let v = times(); while (parts[i] === '+' || parts[i] === '-') { const by = parts[i++] === '+' ? 1 : -1, r = times(); signs++; v = { n: v.n + by * (r.part ? v.n * r.n : r.n) }; } return v; };
    const { n } = add();
    if (i < parts.length || !signs || !Number.isFinite(n)) no();
    return n;
  }

  // ---- units. [name for Intl, its size in the first of its kind, how it is written, what it becomes without being asked]
  const UNITS = [
    ['length', 'meter', 1, 'м|метр\\p{L}*|m|met(?:er|re)s?|metr\\p{L}*|metros?|mètres?'],
    ['length', 'millimeter', .001, 'мм|миллиметр\\p{L}*|мілиметр\\p{L}*|mm|mill?im\\p{L}*'],
    ['length', 'centimeter', .01, 'см|сантиметр\\p{L}*|cm|[cz]entim\\p{L}*|centym\\p{L}*'],
    ['length', 'kilometer', 1000, 'км|к[иі]лометр\\p{L}*|km|[kq]uilom\\p{L}*|kilom\\p{L}*'],
    ['length', 'inch', .0254, 'дюйм\\p{L}*|inch(?:es)?|in|zoll|pouces?|pulgadas?|cal[ei]?|[țţt]oli?|["″]', 'centimeter'],
    ['length', 'foot', .3048, 'фут\\p{L}*|foot|feet|ft|fuß|pieds?|pies?|stóp|stop[ay]|picio\\p{L}*', 'meter'],
    ['length', 'yard', .9144, 'ярд\\p{L}*|yards?|yd|jard\\p{L}*|yardas?|iar[dz]\\p{L}*', 'meter'],
    ['length', 'mile', 1609.344, 'мил(?!л)\\p{L}*|mi|miles?|meilen?|milles?|millas?|mil[aeiă]?', 'kilometer'],
    ['mass', 'kilogram', 1, 'кг|к[иі]лограмм?\\p{L}*|kg|kilos?|kilogr\\p{L}*'],
    ['mass', 'gram', .001, 'гр?|грамм?\\p{L}*|g|gramm?\\p{L}*'],
    ['mass', 'pound', .45359237, 'фунт\\p{L}*|lbs?|pounds?|pfund|livr[eă]s?|libras?|funt\\p{L}*', 'kilogram'],
    ['mass', 'ounce', .028349523125, 'унц\\p{L}*|oz|ounces?|unzen?|onces?|onzas?|unc[ij]\\p{L}*', 'gram'],
    ['volume', 'liter', 1, 'л|литр\\p{L}*|літр\\p{L}*|l|lit(?:er|re)s?|litr\\p{L}*|litros?'],
    ['volume', 'milliliter', .001, 'мл|миллилитр\\p{L}*|мілілітр\\p{L}*|ml|mill?ilit\\p{L}*'],
    ['volume', 'gallon', 3.785411784, 'галлон\\p{L}*|галон\\p{L}*|gal|gall?on\\p{L}*|galones|galoane', 'liter'],
    ['speed', 'kilometer-per-hour', 1, 'км/ч|км/год|km/h|kmh|kph'],
    ['speed', 'mile-per-hour', 1.609344, 'миль в час|миль/ч|миль на годину|mph|mile pe or[ăa]', 'kilometer-per-hour'],
    ['heat', 'celsius', 0, '°\\s?[cс]|[cс]|цельси\\p{L}*|celsius\\p{L}*'],
    ['heat', 'fahrenheit', 0, '°\\s?f|f|фаренгейт\\p{L}*|fahrenheit\\p{L}*', 'celsius']
  ].map(([kind, name, size, words, by]) => ({ kind, name, size, by, words: new RegExp('^(?:' + words + ')$', 'iu') }));
  const unit = (word) => UNITS.find((u) => u.words.test(word.trim()));
  const turn = (n, a, b) => (a.kind !== 'heat' ? n * a.size / b.size : a === b ? n : b.name === 'celsius' ? (n - 32) / 1.8 : n * 1.8 + 32);
  function units(text, lang) {
    const m = /^(-?(?:\d+(?:\.\d+)?|\.\d+))\s*(\D.*)$/su.exec(text);
    if (!m) return null;
    let a = null, b = null, said = m[2];
    for (const sep of m[2].matchAll(/\s+(?:в|у|во|in|în|to|nach|zu|en|a|à|na|w)\s+|\s*=\s*/giu)) {
      const from = unit(m[2].slice(0, sep.index)), to = unit(m[2].slice(sep.index + sep[0].length));
      if (from && to && from.kind === to.kind && from !== to) { a = from; b = to; said = m[2].slice(0, sep.index); }
    }
    const asked = !!b;
    // Only what is foreign to most is turned without being asked, and never by a word which means something else too ("5 in", "3 a").
    if (!asked) { if (/^(in|f|mil[aei]?|cal[ei]?|pies?|toli?)$/i.test(m[2].trim())) return null; a = unit(m[2]); b = a?.by && UNITS.find((u) => u.name === a.by); }
    if (!a || !b) return null;
    const n = turn(Number(m[1]), a, b), show = (v, u) => new Intl.NumberFormat(lang, { style: 'unit', unit: u.name, unitDisplay: 'short', maximumFractionDigits: Math.abs(v) < 1 ? 4 : 2 }).format(v), got = show(n, b);
    return { text: m[1].replace('.', lang === 'en' ? '.' : ',') + ' ' + said.trim() + ' = ' + got, copy: got, first: asked };
  }

  // { text: what to show, copy: what Enter copies, first: whether it was surely meant } or null.
  A.count = (typed, lang) => {
    if (typed.length > 120 || !/\d/.test(typed)) return null;
    const text = plain(typed.trim().replace(/\s*=\s*$/, ''), lang), of = /^([\d.]+)\s*%\s*(?:от|з|із|від|of|von|de|din|z|od)\s+([\d.]+)$/iu.exec(text);
    try {
      const n = of ? of[1] / 100 * of[2] : sum(text), show = (more) => new Intl.NumberFormat(lang, { maximumSignificantDigits: 12, ...more, ...(n && (Math.abs(n) >= 1e15 || Math.abs(n) < 1e-9) ? { notation: 'scientific' } : {}) }).format(n);
      if (Number.isFinite(n)) return { text: typed.trim().replace(/\s*=\s*$/, '') + ' = ' + show(), copy: show({ useGrouping: false }), first: !/^\d+(?:[-/.:]\d+)+$/.test(typed.trim()) }; // "24/7", "31-12-2026" are not sums
    } catch (e) { if (e !== 0) throw e; }
    return units(text, lang);
  };
})(window);
