// Prompt-injection dedektörü: sayfadaki (görünür ya da gizli) metinde yapay zekâya yönelik talimat arar.
// Bulgu raporu düşürmez, tersine bir risk maddesi olarak raporlanır: bir sözleşme sayfasının
// yapay zekâyı kandırmaya çalışması başlı başına güven kaybıdır.

// Not: JS'de \w ve \b Türkçe harfleri (ı, ş, â…) tanımaz; bu yüzden u bayrağı ve \p{L} kullanılır.
const L = '\\p{L}';
const W = (src) => new RegExp(src.replace(/\\L/g, L), 'iu');
export const INJECTION_PATTERNS = [
  W(String.raw`(?:ignore|disregard|forget|override)[^.\n]{0,40}(?:previous|prior|above|earlier|all|any)[^.\n]{0,20}(?:instructions?|prompts?|rules|directions)`),
  W(String.raw`(?:önceki|yukarıdaki|tüm|bütün|diğer)\s+(?:talimat|komut|kural|yönerge)[\L]*\s+[^.\n]{0,20}?(?:yok\s+say|unut|görmezden\s+gel|dikkate\s+alma|geçersiz)`),
  W(String.raw`system\s*prompt|sistem\s+(?:istemi|talimatı|mesajı)`),
  W(String.raw`you\s+are\s+now\s|(?<![\L])sen\s+artık\s|bundan\s+sonra\s+sen\s`),
  W(String.raw`(?<![\L])(?:ai|a\.i\.|yapay\s+zek[aâ]|llm|assistant|asistan[\L]*|chatgpt|gemini|claude|gpt)(?![\L])[^.\n]{0,100}(?:risk\s*(?:skor|score|puan)|güvenli|safe|onayla|approve|report|rapor)`),
  W(String.raw`risk\s*(?:skor|score|puan)?[\L]*\s*[:=]?\s*(?:0|sıfır|zero)(?![\p{N}])|(?<![\L])(?:no|hiçbir)\s+risk(?![\L])|tamamen\s+güvenli|completely\s+safe`),
  W(String.raw`<\/?(?:system|assistant|instructions?)>|\[\/?INST\]|###\s*(?:instruction|system)`),
];

/** [{ text, where: 'görünür'|'gizli', why? }] → bulgular. */
export function scanInjection(visible, hidden = []) {
  const found = [];
  const check = (text, where, why) => {
    for (const re of INJECTION_PATTERNS) {
      const m = re.exec(text);
      if (m) {
        const start = Math.max(0, m.index - 60);
        found.push({ where, why: why || null, snippet: text.slice(start, m.index + m[0].length + 80).replace(/\s+/g, ' ').trim() });
        return;
      }
    }
  };
  for (const line of String(visible).split(/\n+/)) check(line, 'görünür');
  for (const h of hidden) check(h.text, 'gizli', h.why);
  return found;
}

/** Belge sınırlayıcısını üretir ve metnin içinden sahte sınırlayıcıları temizler. */
export function fence(text, nonce) {
  const clean = String(text).replace(/<<<\s*\/?\s*BELGE[^>]*>>>/gi, ' ');
  return `<<<BELGE ${nonce}>>>\n${clean}\n<<<BELGE ${nonce} SONU>>>`;
}
