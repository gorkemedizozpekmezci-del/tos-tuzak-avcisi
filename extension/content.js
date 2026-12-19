// Sayfa içi panel (page-agent gibi sayfanın içinde çalışır ama SALT OKUNUR: sayfada hiçbir işlem yapmaz).
// Metin yalnızca kullanıcı "Tara"ya bastığında arka plana, oradan Gemini'ye gider.
// Tüm çıktı textContent ile yazılır; LLM'den gelen hiçbir şey HTML olarak yorumlanmaz.
(function () {
  if (window.__tosAvcisi) return;
  window.__tosAvcisi = true;

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
    .fab { position: fixed; right: 18px; bottom: 18px; z-index: 2147483646; border: 0; border-radius: 999px; padding: 11px 16px;
      background: #1f3a8a; color: #fff; font: 600 14px system-ui; box-shadow: 0 6px 20px rgba(0,0,0,.25); cursor: pointer; }
    .panel { position: fixed; top: 12px; right: 12px; bottom: 12px; width: 410px; max-width: calc(100vw - 24px); z-index: 2147483647;
      background: #fff; color: #1b1f2a; border-radius: 14px; box-shadow: 0 12px 40px rgba(0,0,0,.3); display: flex; flex-direction: column; overflow: hidden; }
    header { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; background: #1f3a8a; color: #fff; }
    header b { font-size: 15px; } header button { background: none; border: 0; color: #fff; font-size: 18px; cursor: pointer; }
    .legal { background: #fff4d6; color: #6b4b00; border-bottom: 1px solid #f1dc9c; padding: 8px 14px; font-size: 12.5px; line-height: 1.35; }
    .body { padding: 12px 14px; overflow: auto; flex: 1; font-size: 13.5px; line-height: 1.45; }
    .row { display: flex; gap: 8px; align-items: center; margin: 6px 0; }
    input { flex: 1; padding: 8px 10px; border: 1px solid #c9cfdb; border-radius: 8px; font-size: 13px; }
    .btn { border: 0; border-radius: 8px; padding: 9px 14px; background: #1f3a8a; color: #fff; font: 600 13.5px system-ui; cursor: pointer; }
    .btn:disabled { opacity: .55; cursor: wait; }
    .muted { color: #5b6475; font-size: 12px; }
    .score { display: flex; gap: 14px; align-items: center; padding: 12px; border-radius: 12px; background: #f4f6fb; margin: 10px 0; }
    .num { font-size: 34px; font-weight: 800; min-width: 74px; text-align: center; }
    .lv-düşük { color: #16794c; } .lv-orta { color: #b26b00; } .lv-yüksek { color: #b3261e; }
    .unsure { border: 2px dashed #b26b00; background: #fff8ec; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 700; }
    .b-unsure { background: #b26b00; color: #fff; }
    .sev-yuksek { background: #fde2e0; color: #8c1d18; } .sev-orta { background: #ffefd2; color: #7a4a00; } .sev-dusuk { background: #e3f1e9; color: #15543a; }
    ul { margin: 6px 0 6px 18px; padding: 0; } li { margin: 3px 0; }
    .card { border: 1px solid #e1e5ee; border-radius: 10px; padding: 10px; margin: 8px 0; }
    .card.sec { border-color: #b3261e; background: #fff6f5; }
    blockquote { margin: 6px 0; padding: 6px 10px; border-left: 3px solid #1f3a8a; background: #f6f8fd; font-style: italic; }
    .sec blockquote { border-left-color: #b3261e; }
    .link { background: none; border: 0; color: #1f3a8a; padding: 0; cursor: pointer; font-size: 12.5px; text-decoration: underline; }
    h4 { margin: 14px 0 4px; font-size: 13.5px; }
    .err { color: #b3261e; font-weight: 600; }
    details { margin-top: 8px; } summary { cursor: pointer; color: #5b6475; font-size: 12.5px; }
  `;

  let host, root, panel, state = { busy: false };
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) n.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return n;
  };
  const fill = (node, ...kids) => node.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));
  const send = (msg) => new Promise((res) => chrome.runtime.sendMessage(msg, (r) => res(r ?? { ok: false, error: chrome.runtime.lastError?.message || 'yanıt yok' })));

  function ensureHost() {
    if (host) return;
    host = el('div', { id: 'tos-avcisi-host' });
    root = host.attachShadow({ mode: 'open' });
    root.append(el('style', {}, CSS));
    document.documentElement.append(host);
  }

  function showLauncher() {
    ensureHost();
    if (root.querySelector('.fab')) return;
    root.append(el('button', { class: 'fab', 'data-cy': 'tos-launch', onclick: openPanel }, '⚖️ Sözleşmeyi tara'));
  }

  async function openPanel() {
    ensureHost();
    root.querySelector('.fab')?.remove();
    if (panel) return;
    panel = el('section', { class: 'panel', 'data-cy': 'tos-panel', role: 'dialog', 'aria-label': 'Sözleşme Tuzağı Avcısı' },
      el('header', {}, el('b', {}, '⚖️ Sözleşme Tuzağı Avcısı'), el('button', { title: 'Kapat', 'data-cy': 'tos-close', onclick: closePanel }, '✕')),
      el('div', { class: 'legal', 'data-cy': 'tos-legal' }, '⚠️ Bu araç hukuki tavsiye vermez. Otomatik bir ön incelemedir ve hata yapabilir; önemli kararlar için bir hukukçuya danışın.'),
      el('div', { class: 'body', 'data-cy': 'tos-body' }));
    root.append(panel);
    await renderStart();
  }

  function closePanel() { panel?.remove(); panel = null; }
  const body = () => panel.querySelector('.body');

  async function renderStart(note) {
    const hasKey = (await send({ type: 'hasKey' })).hasKey;
    const b = body();
    fill(b, );
    if (!hasKey) {
      const input = el('input', { type: 'password', placeholder: 'Gemini API anahtarı (aistudio.google.com/apikey)', 'data-cy': 'tos-key', autocomplete: 'off' });
      b.append(
        el('p', {}, 'Başlamak için kendi ücretsiz Gemini API anahtarınızı girin.'),
        el('div', { class: 'row' }, input, el('button', { class: 'btn', 'data-cy': 'tos-key-save', onclick: async () => {
          const r = await send({ type: 'setKey', key: input.value });
          r.ok ? renderStart() : b.append(el('p', { class: 'err' }, r.error));
        } }, 'Kaydet')),
        el('p', { class: 'muted' }, 'Anahtar yalnızca bu tarayıcıda saklanır ve yalnızca Google Gemini API\'ye gönderilir; sayfaya hiç verilmez.'));
      return;
    }
    b.append(
      el('p', {}, 'Bu sayfadaki metni okuyup kullanıcı aleyhine olabilecek maddeleri, orijinal alıntılarıyla listeler.'),
      el('div', { class: 'row' }, el('button', { class: 'btn', 'data-cy': 'tos-scan', onclick: scan }, '🔍 Bu sayfayı tara')),
      el('p', { class: 'muted' }, 'Tara\'ya bastığınızda sayfanın görünür metni Google Gemini\'ye gönderilir. Gizli metinler gönderilmez.'),
      note ? el('p', { class: 'err', 'data-cy': 'tos-error' }, note) : null);
  }

  async function scan() {
    if (state.busy) return;
    state.busy = true;
    const b = body();
    fill(b, el('p', { 'data-cy': 'tos-loading' }, '⏳ Metin okunuyor ve yapay zekâ inceliyor…'));
    const doc = globalThis.tosExtract(document);
    b.append(el('p', { class: 'muted' }, `${doc.chars.toLocaleString('tr-TR')} karakter görünür metin, ${doc.hidden.length} gizli metin parçası bulundu.`));
    const r = await send({ type: 'analyze', doc });
    state.busy = false;
    if (!r.ok) return renderStart(r.error);
    renderReport(r.report);
  }

  function findInPage(quote) {
    const probe = quote.replace(/\s+/g, ' ').trim().split(/\s*(?:\.\.\.|…)\s*/)[0].slice(0, 80);
    window.getSelection()?.removeAllRanges();
    if (!window.find(probe, false, false, true)) window.find(probe.slice(0, 40), false, false, true);
  }

  function clauseCard(c) {
    const sec = c.source === 'güvenlik';
    return el('div', { class: 'card' + (sec ? ' sec' : ''), 'data-cy': sec ? 'tos-security' : 'tos-clause', 'data-category': c.category },
      el('div', { class: 'row' }, el('span', { class: 'badge sev-' + c.severity }, { dusuk: 'Düşük', orta: 'Orta', yuksek: 'Yüksek' }[c.severity]), el('b', {}, c.label)),
      el('div', { class: 'muted' }, sec && c.where === 'gizli' ? 'Gizli metinden alıntı:' : 'Orijinal metin:'),
      el('blockquote', { 'data-cy': 'tos-quote' }, `“${c.quote}”`),
      el('div', {}, el('b', {}, 'Sade Türkçe: '), c.explanation),
      sec && c.where === 'gizli' ? null : el('button', { class: 'link', onclick: () => findInPage(c.quote) }, 'Metinde göster'));
  }

  function renderReport(r) {
    const b = body();
    const unsure = r.status === 'belirsiz';
    fill(b, 
      el('div', { class: 'score' + (unsure ? ' unsure' : ''), 'data-cy': 'tos-score', 'data-status': r.status },
        el('div', { class: 'num lv-' + r.level }, String(r.score)),
        el('div', {},
          el('div', {}, el('b', {}, `Risk: ${r.level} (100 üzerinden)`)),
          unsure ? el('span', { class: 'badge b-unsure', 'data-cy': 'tos-unsure' }, 'Emin değilim') : null,
          el('div', { class: 'muted' }, 'Skor yapay zekâdan alınmaz; metinde doğrulanmış maddelerden hesaplanır.'))),
      unsure ? el('div', { 'data-cy': 'tos-reasons' }, el('b', {}, 'Neden emin değilim:'), el('ul', {}, r.reasons.map((x) => el('li', {}, x)))) : null,
      r.summary ? el('p', {}, el('b', {}, 'Özet: '), r.summary) : null,
      r.warnings.length ? el('ul', { 'data-cy': 'tos-warnings' }, r.warnings.map((w) => el('li', {}, '⚠️ ' + w))) : null,
      el('h4', {}, `Riskli maddeler (${r.clauses.length})`),
      r.clauses.length ? r.clauses.map(clauseCard) : el('p', { class: 'muted' }, 'Doğrulanmış riskli madde bulunamadı.'),
      r.missed.length ? [el('h4', {}, `Modelin raporlamadığı olası maddeler (${r.missed.length})`),
        el('p', { class: 'muted' }, 'Kural tabanlı tarayıcı buldu; yapay zekâ onaylamadı. Kendiniz okuyun.'),
        ...r.missed.map((m) => el('div', { class: 'card', 'data-cy': 'tos-missed' }, el('b', {}, m.label), el('blockquote', {}, `“${m.quote}”`)))] : null,
      r.rejected.length ? el('details', { 'data-cy': 'tos-rejected' }, el('summary', {}, `Alıntısı doğrulanamadığı için atılan iddialar (${r.rejected.length})`),
        el('ul', {}, r.rejected.map((x) => el('li', {}, `${x.reason}: “${x.quote}”`)))) : null,
      el('p', { class: 'muted' }, `${r.stats.modelClaims} iddia · ${r.stats.verified} doğrulandı · ${(r.stats.latencyMs / 1000).toFixed(1)} sn`),
      el('div', { class: 'row' }, el('button', { class: 'btn', onclick: scan }, '↻ Yeniden tara')));
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === 'toggle') (panel ? closePanel() : openPanel());
  });
  if (globalThis.tosLooksLike?.(document)) showLauncher();
})();
