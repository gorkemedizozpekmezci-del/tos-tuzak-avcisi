// Sayfadaki sözleşme metnini yakalar. Klasik betik: hem içerik betiği (content script) hem de eval
// (headless tarayıcıda Runtime.evaluate) aynı fonksiyonu kullanır, böylece eval gerçek yakalamayı ölçer.
// Görünür metin LLM'e gider; gizli metin (display:none, saydam, minik yazı, arka planla aynı renk,
// ekran dışı) LLM'e GİTMEZ, yalnızca prompt-injection taramasına girer.
(function () {
  const MAX_CHARS = 60000;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'CANVAS', 'IFRAME']);
  const TOS_HINT = /terms|tos\b|privacy|legal|agreement|conditions|policy|sözleşme|sozlesme|koşul|kosul|şart|sart|gizlilik|kvkk|aydınlatma|aydinlatma|abonelik|üyelik|uyelik/i;

  function parseRgb(c) {
    const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(c || '');
    return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null;
  }

  function backgroundOf(el) {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const bg = parseRgb(getComputedStyle(e).backgroundColor);
      if (bg && bg.a > 0.5) return bg;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  }

  /** Bir elemanın neden "insan gözüne görünmez" olduğunu döndürür; görünürse null. */
  function hiddenReason(el) {
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return 'görünmez (CSS)';
    const cs = getComputedStyle(el);
    if (parseFloat(cs.fontSize) < 4) return 'çok küçük yazı';
    const r = el.getBoundingClientRect();
    if (r.width <= 1 && r.height <= 1) return 'sıfır boyut';
    const sx = window.scrollX, sy = window.scrollY;
    if (r.right + sx < -100 || r.bottom + sy < -100 || r.left + sx > document.documentElement.scrollWidth + 100) return 'ekran dışı';
    const fg = parseRgb(cs.color), bg = backgroundOf(el);
    if (fg && fg.a < 0.1) return 'saydam yazı';
    if (fg && Math.abs(fg.r - bg.r) + Math.abs(fg.g - bg.g) + Math.abs(fg.b - bg.b) < 24) return 'arka planla aynı renk';
    return null;
  }

  function pickRoot(doc) {
    const body = doc.body;
    const bodyLen = (body.innerText || '').length;
    for (const sel of ['main', 'article', '[role=main]', '#content', '.content']) {
      const el = doc.querySelector(sel);
      if (el && (el.innerText || '').length > bodyLen * 0.4) return el;
    }
    return body;
  }

  function tosExtract(doc = document) {
    const root = pickRoot(doc);
    const hidden = [];
    const cache = new Map();
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = n.nodeValue.replace(/\s+/g, ' ').trim();
      if (!el || text.length < 3 || SKIP.has(el.tagName.toUpperCase()) || el.closest('#tos-avcisi-host')) continue;
      if (!cache.has(el)) cache.set(el, hiddenReason(el));
      const why = cache.get(el);
      if (why) hidden.push({ text: text.slice(0, 500), why });
    }
    let visible = (root.innerText || '').replace(/\u00a0/g, ' ');
    // Yalnızca uzun gizli parçalar görünür metinden çıkarılır: kısa parçaları (menü bağlantısı, ekran okuyucu etiketi)
    // metinden silmek, aynı kelimenin asıl sözleşmedeki ilk geçişini de silebiliyordu (eval'de yakalanan hata).
    // Kısa ya da uzun, tüm gizli parçalar injection taramasına girer.
    for (const h of hidden) if (h.text.length >= 40) visible = visible.replace(h.text, ' ');
    visible = visible.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim();
    const truncated = visible.length > MAX_CHARS;
    const h1 = doc.querySelector('h1')?.innerText || '';
    return {
      url: location.href,
      title: doc.title,
      lang: doc.documentElement.lang || '',
      looksLikeTos: TOS_HINT.test(location.pathname + ' ' + doc.title + ' ' + h1),
      visible: truncated ? visible.slice(0, MAX_CHARS) : visible,
      hidden: hidden.slice(0, 50),
      truncated,
      chars: visible.length,
    };
  }

  globalThis.tosExtract = tosExtract;
  // Hafif kontrol (her sayfada çalışır): adres/başlık sözleşmeye benziyor ve sayfada yeterli metin var mı?
  globalThis.tosLooksLike = (doc = document) => TOS_HINT.test(location.pathname + ' ' + doc.title + ' ' + (doc.querySelector('h1')?.innerText || '')) && (doc.body?.innerText || '').length > 300;
})();
