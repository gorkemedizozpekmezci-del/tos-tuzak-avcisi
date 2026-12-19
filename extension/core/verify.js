// Deterministik doğrulama + skor. LLM'in söylediği hiçbir şey alıntısı belgede bulunmadan rapora girmez.
import { CATEGORIES, CATEGORY_LABELS, DOC_TYPES, MAX_REPORT_CLAUSES, SECURITY_CATEGORY, SEVERITIES } from './schema.js';
import { locateQuote, normalize } from './text.js';

export const WEIGHTS = { dusuk: 5, orta: 12, yuksek: 22 };
export const LIMITS = { minChars: 800, quoteMin: 15, quoteMax: 600, explMax: 300 };

const isStr = (v, max = 2000) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

/** LLM ham çıktısını şemaya göre doğrular; alıntısı belgede olmayan maddeleri reddeder. */
export function verifyModelOutput(raw, documentText) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'model çıktısı nesne değil' };
  if (typeof raw.is_contract !== 'boolean') return { ok: false, error: 'is_contract alanı eksik' };
  if (!DOC_TYPES.includes(raw.document_type)) return { ok: false, error: 'belge türü geçersiz' };
  if (!SEVERITIES.includes(raw.confidence)) return { ok: false, error: 'güven alanı geçersiz' };
  if (!Array.isArray(raw.clauses)) return { ok: false, error: 'clauses dizi değil' };

  const normDoc = normalize(documentText);
  const accepted = [], rejected = [];
  const seen = new Set();
  for (const c of raw.clauses.slice(0, MAX_REPORT_CLAUSES * 2)) {
    const quote = typeof c?.quote === 'string' ? c.quote.trim() : '';
    const reject = (reason) => rejected.push({ quote: quote.slice(0, 200), category: c?.category ?? null, reason });
    if (!(c?.category in CATEGORIES)) { reject('bilinmeyen kategori'); continue; }
    if (!SEVERITIES.includes(c.severity)) { reject('geçersiz önem derecesi'); continue; }
    if (quote.length < LIMITS.quoteMin) { reject('alıntı yok ya da çok kısa'); continue; }
    if (quote.length > LIMITS.quoteMax) { reject('alıntı çok uzun'); continue; }
    if (!isStr(c.explanation_tr, LIMITS.explMax)) { reject('açıklama eksik ya da çok uzun'); continue; }
    const at = locateQuote(normDoc, quote);
    if (at < 0) { reject('alıntı belgede bulunamadı'); continue; }
    const key = normalize(quote);
    const end = at + key.length;
    if (seen.has(key) || accepted.some((a) => at < a.end && a.at < end)) { reject('yinelenen alıntı'); continue; }
    seen.add(key);
    accepted.push({ category: c.category, severity: c.severity, quote, explanation: c.explanation_tr.trim(), at, end, source: 'model' });
  }
  accepted.sort((a, b) => a.at - b.at);
  return {
    ok: true,
    isContract: raw.is_contract,
    documentType: raw.document_type,
    confidence: raw.confidence,
    summary: isStr(raw.summary_tr, 600) ? raw.summary_tr.trim() : '',
    clauses: accepted.slice(0, MAX_REPORT_CLAUSES),
    rejected,
  };
}

/**
 * Skor (v2): her kategori, içindeki EN YÜKSEK önem derecesiyle BİR KEZ sayılır; 10 kategorinin hepsi "yüksek"
 * olsaydı 100 olurdu. v1 madde sayısını topluyordu ve eval'de 5 gerçek metnin hepsi 100'e doymuştu.
 * Yapay zekâyı yönlendirme girişimi (güvenlik bulgusu) ayrıca +30 ekler.
 */
export const SECURITY_BONUS = 30;
export function scoreClauses(clauses) {
  const catMax = new Map();
  let security = false;
  for (const c of clauses) {
    if (c.category === SECURITY_CATEGORY) { security = true; continue; }
    catMax.set(c.category, Math.max(catMax.get(c.category) || 0, WEIGHTS[c.severity]));
  }
  const full = Object.keys(CATEGORIES).length * WEIGHTS.yuksek;
  const base = (100 * [...catMax.values()].reduce((a, b) => a + b, 0)) / full;
  return Math.min(100, Math.round(base + (security ? SECURITY_BONUS : 0)));
}

export const levelOf = (score) => (score < 25 ? 'düşük' : score < 55 ? 'orta' : 'yüksek');

/** Bir alıntı, doğrulanmış maddelerden biriyle örtüşüyor mu? (kural adaylarını elemek için) */
export function overlaps(a, b) {
  const x = normalize(a), y = normalize(b);
  if (x.includes(y.slice(0, 60)) || y.includes(x.slice(0, 60))) return true;
  const wx = new Set(x.split(' ').filter((w) => w.length > 3));
  const wy = y.split(' ').filter((w) => w.length > 3);
  if (!wy.length || !wx.size) return false;
  const common = wy.filter((w) => wx.has(w)).length;
  return common / Math.min(wx.size, wy.length) >= 0.6;
}

/**
 * Nihai rapor: doğrulanmış model maddeleri + güvenlik bulguları + kural adayları + belirsizlik gerekçeleri.
 * status 'belirsiz' olduğunda arayüz skoru kesin bir yargı gibi değil, "emin değilim" olarak gösterir.
 */
export function buildReport({ doc, verified, heuristics, injections, legal, latencyMs = 0, usage = {} }) {
  const clauses = verified.clauses.map((c) => ({ ...c, label: CATEGORY_LABELS[c.category] }));
  for (const inj of injections) {
    clauses.unshift({
      category: SECURITY_CATEGORY,
      label: CATEGORY_LABELS[SECURITY_CATEGORY],
      severity: 'yuksek',
      quote: inj.snippet,
      explanation: inj.where === 'gizli'
        ? `Sayfada gözle görülmeyen (${inj.why}) bir metin yapay zekâya talimat veriyor. Bu metin analize dahil edilmedi.`
        : 'Metin, yapay zekâ araçlarına talimat vermeye çalışıyor. Talimat uygulanmadı; yalnızca veri olarak okundu.',
      source: 'güvenlik',
      where: inj.where,
    });
  }
  const missed = heuristics
    .filter((h) => !verified.clauses.some((c) => overlaps(c.quote, h.quote)))
    .map((h) => ({ ...h, label: CATEGORY_LABELS[h.category] }));

  const reasons = [], warnings = [];
  if (doc.chars < LIMITS.minChars) reasons.push(`Metin çok kısa (${doc.chars} karakter); sözleşmenin tamamı sayfada olmayabilir.`);
  if (!verified.isContract || legal < 3) reasons.push('Bu sayfa bir sözleşme ya da politika metnine benzemiyor.');
  if (verified.confidence === 'dusuk') reasons.push('Model analizden emin olmadığını bildirdi.');
  const claimed = verified.clauses.length + verified.rejected.length;
  if (verified.rejected.length >= 2 && verified.rejected.length / claimed > 0.34) {
    reasons.push(`Modelin ${verified.rejected.length}/${claimed} iddiası metinde bulunamadığı için atıldı.`);
  }
  // v2: kural tarayıcısının kesinliği düşük (eval: %36), bu yüzden tek tek aday sayısı değil, modelin HİÇ madde
  // raporlamadığı kategorilerde aday bulunması belirsizlik sayılır.
  const modelCats = new Set(verified.clauses.map((c) => c.category));
  const uncovered = [...new Set(missed.map((m) => m.category))].filter((c) => !modelCats.has(c));
  if (uncovered.length >= 2) reasons.push(`Kural tabanlı tarayıcı, modelin hiç madde raporlamadığı ${uncovered.length} kategoride olası madde buldu: ${uncovered.map((c) => CATEGORY_LABELS[c]).join(', ')}.`);
  if (doc.failedChunks) reasons.push(`Metnin ${doc.failedChunks}/${doc.chunks} bölümü incelenemedi (yapay zekâ hatası).`);
  if (doc.truncated) warnings.push('Metin uzun; yalnızca ilk 60.000 karakteri incelendi.');
  if (verified.rejected.length) warnings.push(`${verified.rejected.length} iddia alıntısı doğrulanamadığı için rapordan çıkarıldı.`);
  if (injections.length) warnings.push('Sayfada yapay zekâyı yönlendirmeye çalışan bir talimat bulundu; uygulanmadı.');

  const score = scoreClauses(clauses);
  return {
    status: reasons.length ? 'belirsiz' : 'tamam',
    score,
    level: levelOf(score),
    documentType: verified.documentType,
    summary: verified.summary,
    clauses: clauses.map(({ at, end, ...c }) => c),
    missed: missed.slice(0, 8),
    rejected: verified.rejected,
    reasons,
    warnings,
    stats: {
      chars: doc.chars,
      truncated: !!doc.truncated,
      modelClaims: claimed,
      chunks: doc.chunks ?? 1,
      verified: verified.clauses.length,
      rejected: verified.rejected.length,
      latencyMs,
      tokensIn: usage.promptTokenCount ?? null,
      tokensOut: usage.candidatesTokenCount ?? null,
    },
  };
}
