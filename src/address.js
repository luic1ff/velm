// Turns what the person typed into a page address or a search.
// Shared by the main process (require) and the UI (<script>).
(function (root) {
  const ENGINES = {
    duckduckgo: { name: 'DuckDuckGo', search: 'https://duckduckgo.com/?q=', hints: 'https://duckduckgo.com/ac/?type=list&q=' },
    google: { name: 'Google', search: 'https://www.google.com/search?q=', hints: 'https://suggestqueries.google.com/complete/search?client=firefox&ie=utf-8&oe=utf-8&q=' }
  };
  const HOST = /^(localhost|\d{1,3}(\.\d{1,3}){3}|\[[0-9a-f:]+\]|[^\s/?#:@]+\.[\p{L}][\p{L}\d-]*[\p{L}\d])(:\d{1,5})?([/?#]|$)/iu;

  function safeUrl(text) {
    try {
      const url = new URL(text);
      return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
    } catch {
      return null;
    }
  }

  function parseAddress(input, engine = 'duckduckgo') {
    const text = String(input || '').trim();
    if (!text) return null;
    if (/^https?:\/\//i.test(text)) {
      const url = safeUrl(text);
      if (url) return { kind: 'url', url };
    } else if (!/\s/.test(text) && HOST.test(text)) {
      const local = /^(localhost|\d|\[)/i.test(text);
      const url = safeUrl((local ? 'http://' : 'https://') + text);
      if (url) return { kind: 'url', url, upgraded: !local };
    }
    return { kind: 'search', url: (ENGINES[engine] || ENGINES.duckduckgo).search + encodeURIComponent(text) };
  }

  // What to show for editing: the words of a search, or the address without %D0%BF.
  function readableAddress(url) {
    try {
      const { origin, pathname, searchParams } = new URL(url);
      const found = Object.values(ENGINES).some((e) => e.search === `${origin}${pathname}?q=`);
      if (found && searchParams.get('q')) return searchParams.get('q');
      const text = decodeURI(url);
      return /[\s\p{C}]/u.test(text) ? url : text;
    } catch {
      return url;
    }
  }

  const api = { ENGINES, parseAddress, readableAddress, safeUrl };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VelmAddress = api;
})(typeof window === 'undefined' ? globalThis : window);
