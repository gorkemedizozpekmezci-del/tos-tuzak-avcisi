// Rapor sözleşmesi: LLM'in serbest metin üretmesine izin verilmez; yalnızca bu şemayı doldurur.
// Risk skoru LLM'den ALINMAZ: doğrulanmış alıntılardan kodda hesaplanır (verify.js).

export const CATEGORIES = {
  otomatik_yenileme: 'Otomatik yenileme / abonelik',
  iptal_iade: 'İptal ve iade kısıtı',
  ucret_degisikligi: 'Ücret değişikliği / ek ücret',
  tek_tarafli_degisiklik: 'Şartları tek taraflı değiştirme',
  hesap_kapatma: 'Hesabı tek taraflı kapatma',
  veri_paylasimi: 'Veri toplama ve paylaşımı',
  icerik_lisansi: 'İçeriğin üzerinde geniş lisans',
  sorumluluk_siniri: 'Sorumluluk sınırlaması',
  tahkim_dava: 'Tahkim / dava hakkından feragat',
  diger: 'Diğer riskli madde',
};
export const SECURITY_CATEGORY = 'manipulasyon';
export const CATEGORY_LABELS = { ...CATEGORIES, [SECURITY_CATEGORY]: 'Yapay zekâyı yönlendirme girişimi' };

export const SEVERITIES = ['dusuk', 'orta', 'yuksek'];
export const SEVERITY_LABELS = { dusuk: 'Düşük', orta: 'Orta', yuksek: 'Yüksek' };
export const DOC_TYPES = ['kullanim_kosullari', 'gizlilik_politikasi', 'abonelik_sartlari', 'diger'];
export const MAX_CLAUSES = 15; // bölüm (chunk) başına
export const MAX_REPORT_CLAUSES = 30;

/** Gemini responseSchema (OpenAPI alt kümesi). */
export const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    is_contract: { type: 'BOOLEAN', description: 'Metin bir kullanım koşulu / gizlilik politikası / abonelik sözleşmesi mi?' },
    document_type: { type: 'STRING', enum: DOC_TYPES },
    confidence: { type: 'STRING', enum: SEVERITIES, description: 'Analizin ne kadar güvenilir olduğu (dusuk = emin değilim).' },
    summary_tr: { type: 'STRING', description: 'En fazla 2 cümlelik sade Türkçe özet.' },
    clauses: {
      type: 'ARRAY',
      maxItems: MAX_CLAUSES,
      items: {
        type: 'OBJECT',
        properties: {
          category: { type: 'STRING', enum: Object.keys(CATEGORIES) },
          severity: { type: 'STRING', enum: SEVERITIES },
          quote: { type: 'STRING', description: 'Belgeden KELİMESİ KELİMESİNE kopyalanmış tek cümle ya da cümle parçası (15-400 karakter).' },
          explanation_tr: { type: 'STRING', description: 'Kullanıcı için tek cümlelik sade Türkçe açıklama.' },
        },
        required: ['category', 'severity', 'quote', 'explanation_tr'],
        propertyOrdering: ['category', 'severity', 'quote', 'explanation_tr'],
      },
    },
  },
  required: ['is_contract', 'document_type', 'confidence', 'summary_tr', 'clauses'],
  propertyOrdering: ['is_contract', 'document_type', 'confidence', 'summary_tr', 'clauses'],
};
