// Alıntı eşleştirmesi için metin normalleştirme. Hem belge hem alıntı aynı işlemden geçer.

const ZERO_WIDTH = /[\u00ad\u200b-\u200f\u2060\ufeff]/g;

export function normalize(s) {
  return String(s ?? '')
    .normalize('NFKC')
    .replace(ZERO_WIDTH, '')
    .replace(/[\u2018\u2019\u201a\u201b\u2032`´]/g, "'")
    .replace(/[\u201c\u201d\u201e\u201f\u2033«»]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Alıntı belgede birebir (normalleştirme sonrası) geçiyor mu? "..." ya da "…" ile bölünmüş alıntıda
 * her parça (en az 15 karakter) sırayla geçmelidir. Dönüş: başlangıç konumu ya da -1.
 */
export function locateQuote(normDoc, quote) {
  const q = normalize(quote).replace(/^["']|["']$/g, '').trim();
  const parts = q.split(/\s*(?:\.\.\.|…)\s*/).map((p) => p.trim()).filter(Boolean);
  if (!parts.length || parts.some((p) => p.length < 15)) return -1;
  let from = 0, first = -1;
  for (const p of parts) {
    const at = normDoc.indexOf(p, from);
    if (at < 0) return -1;
    if (first < 0) first = at;
    from = at + p.length;
  }
  return first;
}

/** Metni cümlelere böler (Türkçe/İngilizce sözleşmeler için yeterli kaba bölme). */
export function sentences(text) {
  return String(text)
    .split(/(?<=[.!?;])\s+(?=[A-ZÇĞİÖŞÜ0-9("“])|\n+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 20);
}
