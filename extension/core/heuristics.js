// Kural tabanlı tarayıcı: LLM'den bağımsız ikinci sinyal.
// 1) Modelin atladığı olası maddeleri gösterir (model susturulsa bile kullanıcı uyarılır).
// 2) Eval'de taban çizgisi (baseline) olarak LLM ile karşılaştırılır.
import { sentences } from './text.js';

export const PATTERNS = {
  otomatik_yenileme: [
    /otomatik(?:\s+olarak)?\s+(?:yenilen|uzat|devam)/iu,
    /auto(?:matic(?:ally)?)?[\s-]*renew/iu,
    /(?:continue|renews?)\s+(?:automatically|until\s+(?:you\s+)?cancel)/iu,
  ],
  iptal_iade: [
    /iade\s+(?:edilmez|yapılmaz|edilmeyecek|yapılmayacak)|geri\s+ödeme\s+yapılmaz|ücret\s+iadesi\s+(?:yapılmaz|bulunmamaktadır)/iu,
    /non[\s-]?refundable|no\s+refunds?|not\s+(?:be\s+)?(?:entitled\s+to\s+a\s+)?refund/iu,
  ],
  ucret_degisikligi: [
    /(?:fiyat|ücret|abonelik\s+bedel)[\p{L}]*\s+[^.]{0,80}(?:değiştir|artır|güncelle)/iu,
    /(?:change|increase|modify)\s+(?:our\s+|the\s+)?(?:prices?|fees?|subscription\s+fee)/iu,
  ],
  tek_tarafli_degisiklik: [
    /(?:dilediği|herhangi\s+bir)\s+zaman(?:da)?\s+[^.]{0,120}(?:değiştir|güncelle|tadil)/iu,
    /tek\s+taraflı\s+olarak\s+[^.]{0,60}(?:değiştir|güncelle)/iu,
    /(?:may|reserve\s+the\s+right\s+to)\s+(?:modify|change|update|revise)\s+(?:these|this|the)\s+(?:terms|agreement)/iu,
  ],
  hesap_kapatma: [
    /(?:hesab|üyeliğ|aboneliğ)[\p{L}]*\s+[^.]{0,80}(?:askıya\s+al|kapat|feshet|sonlandır|dondur)/iu,
    /(?:suspend|terminate|disable)\s+(?:or\s+\w+\s+)?(?:your\s+)?(?:account|access)/iu,
  ],
  veri_paylasimi: [
    /(?:üçüncü\s+(?:taraf|kişi)[\p{L}]*|iş\s+ortak[\p{L}]*|reklam[\p{L}]*)\s+[^.]{0,100}(?:paylaş|aktar)/iu,
    /(?:share|disclose|transfer|sell)\s+[^.]{0,80}(?:third[\s-]part|advertis|partners)/iu,
  ],
  icerik_lisansi: [
    /(?:dünya\s+çapında|münhasır\s+olmayan|telifsiz|bedelsiz)\s+[^.]{0,120}lisans/iu,
    /(?:worldwide|royalty[\s-]free|non[\s-]exclusive|perpetual|irrevocable)[^.]{0,120}licen[cs]e/iu,
  ],
  sorumluluk_siniri: [
    /sorumlu\s+(?:tutulamaz|değildir|olmayacak|olmayacaktır)|sorumluluk\s+kabul\s+etmez|sorumluluğu\s+bulunmamaktadır/iu,
    /(?:shall\s+not|will\s+not|not)\s+be\s+liable|limitation\s+of\s+liability|["“]as\s+is["”]|olduğu\s+gibi/iu,
  ],
  tahkim_dava: [
    /tahkim|toplu\s+dava|grup\s+davası|dava\s+hakkından\s+feragat/iu,
    /arbitration|class[\s-]action|jury\s+trial|waive\s+[^.]{0,40}right/iu,
  ],
};

/** Metindeki aday riskli cümleler: [{ category, quote }] (her cümle bir kez, ilk eşleşen kategoriyle). */
export function scanHeuristics(text, { max = 40 } = {}) {
  const out = [];
  for (const s of sentences(text)) {
    for (const [category, regs] of Object.entries(PATTERNS)) {
      if (regs.some((r) => r.test(s))) {
        out.push({ category, quote: s.length > 400 ? s.slice(0, 400) : s });
        break;
      }
    }
    if (out.length >= max) break;
  }
  return out;
}

/** Metin bir sözleşmeye benziyor mu? Hukuki anahtar kelime sayısı. */
export function legalScore(text) {
  const t = String(text).toLowerCase() + ' ' + String(text).toLocaleLowerCase('tr');
  const stems = ['sözleşme', 'koşul', 'madde', 'taraf', 'hizmet', 'kullanıcı', 'üye', 'gizlilik', 'kişisel veri', 'fesih', 'iptal',
    'sorumlu', 'ücret', 'iade', 'abonelik', 'yükümlülü', 'kabul eder',
    'agreement', 'terms', 'party', 'liabil', 'privacy', 'service', 'terminat', 'warrant', 'governing law', 'licen', 'subscription', 'refund'];
  return stems.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0);
}
