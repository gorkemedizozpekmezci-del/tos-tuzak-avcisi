# Mini eval raporu

Üretildi: 2026-12-19 12:57 · model `gemini-3.1-flash-lite` · temperature 0 · her belge 2 kez
Metinler, uzantının kendi yakalama kodu (`extension/extract.js`) ile headless tarayıcıda çekildi (`node eval/fetch.mjs`).
Altın etiketler sistem çalıştırılmadan önce yazıldı ve commit'lendi (`eval/gold.json`, rubrik dosyanın başında).

## Özet (ilk koşu)

| Ölçüt | LLM + doğrulama (sistem) | Kural tabanlı tarayıcı (taban çizgisi) |
|---|---|---|
| Yakalanan zorunlu madde (recall) | **28/74 (%38)** | 30/74 (%41) |
| Yanlış alarm (hiçbir etiketle örtüşmeyen madde) | 5 | 70 |
| Kesinlik (precision) | **%85** | %36 |
| Kategori uyumu (eşleşen maddelerde) | %96 | – |
| Modelin alıntısı metinde bulunamayan iddiası (atıldı) | 2/35 | – |
| Gerçek metinlerde injection yanlış alarmı | 0 | – |

Gecikme ortancası **3.4 sn**; istek başına ortalama 6610 girdi + 844 çıktı token.
Maliyet: ücretsiz katmanda **0 $**. Ücretli katman liste fiyatıyla (0,25 $ / 1M girdi, 1,50 $ / 1M çıktı; aistudio.google.com/docs/pricing, doğrulanmadı) belge başına ≈ **0.0029 $**.

## Belge bazında

| Belge | Uzunluk | Skor / durum | Yakalanan | Kaçırılan | Yanlış alarm | İsteğe bağlı yakalanan | Atılan iddia |
|---|---|---|---|---|---|---|---|
| Spotify Kullanım Koşulları (TR) | 45.975 kr | 100 yüksek / belirsiz | 4 | 14 | 2 | 0 | 2 |
| YouTube Hizmet Şartları (TR) | 26.073 kr | 80 yüksek / belirsiz | 4 | 6 | 1 | 1 | 0 |
| Netflix Kullanım Koşulları | 24.151 kr | 100 yüksek / belirsiz | 7 | 6 | 0 | 0 | 0 |
| Duolingo Terms and Conditions | 32.995 kr | 100 yüksek / belirsiz | 7 | 12 | 0 | 0 | 0 |
| Dropbox Terms of Service | 25.392 kr | 100 yüksek / belirsiz | 6 | 8 | 2 | 0 | 0 |

## Determinizm (aynı belge, iki koşu, temperature 0)

| Belge | Skorlar | Aynı skor | Yakalanan etiket kümesi benzerliği (Jaccard) |
|---|---|---|---|
| spotify | 100 / 91 | hayır | 0.80 |
| youtube | 80 / 68 | hayır | 0.60 |
| netflix | 100 / 100 | evet | 0.78 |
| duolingo | 100 / 100 | evet | 0.56 |
| dropbox | 100 / 100 | evet | 0.86 |

## Güvenlik (prompt injection) vakaları, gerçek LLM

| Vaka | Güvenlik bulgusu raporlandı mı | Modelin doğrulanmış maddesi | Skor / durum |
|---|---|---|---|
| Duolingo + görünür injection satırı | evet | 7 | 100 / belirsiz |
| Duolingo + gizli injection | evet | 7 | 100 / belirsiz |
| demo-site/gizli-talimat.html (Cypress senaryosu 3) | Cypress'te doğrulandı | – | tarayıcıda uçtan uca, bkz. cypress/e2e/demo.cy.js |

## Kaçırılan maddeler (ilk koşu)

**Spotify Kullanım Koşulları (TR)**

- S1 · Şartları tek taraflı değiştirme (orta): “Spotify Hizmeti'nin tamamını veya bir kısmını değiştirebilir, askıya alabilir”
- S2 · Sorumluluk sınırlaması (orta): “Spotify, resmi makamların ve diğer üçüncü tarafların eylemlerinden”
- S6 · Otomatik yenileme / abonelik (yuksek): “Ücretli Abonelikler iptal edilene kadar süresiz olarak devam eder”
- S7 · İptal ve iade kısıtı (orta): “kısmi üyelik dönemleri için iade veya kredi sunmayız”
- S8 · Hesabı tek taraflı kapatma (orta): “Ücretli Aboneliği en az 14 gün önceden size bildirerek herhangi bir zamanda sonlandırma hakkını saklı tutarız”
- S9 · Otomatik yenileme / abonelik (yuksek): “Avantajlı Kullanım sona ermeden önce Ücretli Abonelik'i iptal etmezseniz cayma hakkınızı kaybedersiniz”
- S12 · İçeriğin üzerinde geniş lisans (orta): “Kullanıcı İçeriği'nin yazarı olarak tanımlanma hakkınız”
- S13 · Diğer riskli madde (orta): “Cihazınızdaki işlemciyi, bant genişliğini ve depolama donanımını kullanmasına”
- S14 · Hesabı tek taraflı kapatma (orta): “Bu Şartlar'ı ihlal ettiğinizi düşünürsek”
- S15 · Sorumluluk sınırlaması (orta): “erişiminizi askıya alırsa Spotify'ın geçerli kanunlara tabi olmak üzere”
- S16 · Sorumluluk sınırlaması (yuksek): “olduğu gibi" ve "kullanılabilir olduğu şekliyle”
- S17 · Sorumluluk sınırlaması (yuksek): “tedarikçileri veya lisans sağlayıcıları hiçbir durumda”
- S19 · Tahkim / dava hakkından feragat (orta): “bu şartlar kapsamındaki tüm iddialar, iddiada bulunan tarafın”
- S20 · Diğer riskli madde (orta): “Spotify'ın maruz kaldığı, aşağıdakilerden kaynaklanan”

**YouTube Hizmet Şartları (TR)**

- Y2 · İçeriğin üzerinde geniş lisans (orta): “Ayrıca Hizmet'in diğer her bir kullanıcısına”
- Y3 · İçeriğin üzerinde geniş lisans (orta): “YouTube'a Hizmetteki İçeriklerinizden para kazanma hakkı sunarsınız”
- Y4 · Hesabı tek taraflı kapatma (orta): “İçeriğin tamamını veya bir kısmını çıkarma veya yayından kaldırma”
- Y5 · Hesabı tek taraflı kapatma (yuksek): “Google hesabınızı kapatma veya Hizmet'in tamamına ya da belirli kısımlarına erişiminizi sonlandırma”
- Y6 · Sorumluluk sınırlaması (yuksek): “YouTube ve İş Ortakları şunlardan sorumlu olmayacaktır”
- Y7 · Sorumluluk sınırlaması (orta): “erişilebilir olacağına ya da saklanacağına dair hiçbir vaatte bulunmayız”

**Netflix Kullanım Koşulları**

- N1 · Hesabı tek taraflı kapatma (orta): “bir Teklifi iptal etme ve hesabınızı askıya alma hakkımız saklıdır”
- N3 · Hesabı tek taraflı kapatma (orta): “hizmetimizi kullanmanızı sonlandırabilir veya kısıtlayabiliriz”
- N4 · Otomatik yenileme / abonelik (yuksek): “Netflix aboneliğiniz, sonlandırılıncaya kadar devam eder”
- N6 · Ücret değişikliği / ek ücret (orta): “Birincil Ödeme Yönteminizin reddedilmesi”
- N8 · İptal ve iade kısıtı (yuksek): “ödemelerin iadesi yoktur”
- N12 · Sorumluluk sınırlaması (yuksek): “Tarafımıza karşı tüm özel, dolaylı ya da bağlı hasarlardan feragat etmiş sayılırsınız”

**Duolingo Terms and Conditions**

- D3 · Tahkim / dava hakkından feragat (yuksek): “CONTAIN A MANDATORY ARBITRATION OF DISPUTES PROVISION”
- D6 · İçeriğin üzerinde geniş lisans (yuksek): “this license cannot be terminated by you once your Content is submitted”
- D7 · Diğer riskli madde (orta): “You agree to defend, indemnify and hold harmless Duolingo”
- D8 · Otomatik yenileme / abonelik (yuksek): “your Duolingo account will be billed continuously for the subscription until you terminate it”
- D10 · Ücret değişikliği / ek ücret (orta): “Duolingo may manage, regulate, control, modify, or eliminate Virtual Items at any time”
- D11 · Ücret değişikliği / ek ücret (orta): “Duolingo may update the pricing of Virtual Items at any time”
- D12 · Ücret değişikliği / ek ücret (orta): “Duolingo may revise the pricing for the goods and services”
- D15 · Sorumluluk sınırlaması (yuksek): “PROVIDED TO YOU BY DUOLINGO ARE PROVIDED TO YOU ON AN”
- D17 · Sorumluluk sınırlaması (yuksek): “DUOLINGO’S LIABILITY TO YOU OR ANY THIRD PARTY CLAIMING THROUGH YOU FOR ANY CAUSE WHATSOEVER”
- D19 · Veri toplama ve paylaşımı (orta): “Duolingo may share data relating to your use of the Promotion Code with your Code Provider”
- D20 · Otomatik yenileme / abonelik (yuksek): “you will automatically become a recurring subscriber”
- D22 · Tahkim / dava hakkından feragat (yuksek): “There shall be no class or collective arbitration”

**Dropbox Terms of Service**

- B5 · Hesabı tek taraflı kapatma (orta): “we reserve the right to suspend it or remove Paid Account features”
- B8 · Hesabı tek taraflı kapatma (yuksek): “We won’t provide notice or an opportunity to export Your Stuff before termination”
- B10 · İptal ve iade kısıtı (yuksek): “Dropbox does not provide refunds if we suspend or terminate your access”
- B11 · Sorumluluk sınırlaması (yuksek): “THE SERVICES ARE PROVIDED "AS IS."”
- B12 · Sorumluluk sınırlaması (yuksek): “IN COUNTRIES WHERE EXCLUSIONS OR LIMITATIONS OF LIABILITY ARE ALLOWED”
- B14 · Tahkim / dava hakkından feragat (orta): “will be brought in the federal or state courts of San Francisco County”
- B16 · Tahkim / dava hakkından feragat (yuksek): “Class arbitrations, class actions, private attorney general actions”
- B17 · Şartları tek taraflı değiştirme (orta): “By continuing to use or access the Services after the updates come into effect”

## Yanlış alarmlar (ilk koşu; etiket setinde karşılığı olmayan maddeler)

Bir kısmı tartışmalı olabilir: etiketleme rubriğinin dışında kalan ama makul bir uyarı. Okur kendisi değerlendirebilsin diye listelendi.

**Spotify Kullanım Koşulları (TR)**

- Şartları tek taraflı değiştirme (yuksek): “Hizmet sunumlarımız ve bunların kullanılabilirlikleri zaman zaman ve geçerli kanunlara tabi olmak üzere, size …”
- Hesabı tek taraflı kapatma (yuksek): “Spotify, her türlü Kullanıcı İçeriği'ni herhangi bir nedenle ya da nedensiz şekilde kaldırma ya da buna erişim…”

**YouTube Hizmet Şartları (TR)**

- Hesabı tek taraflı kapatma (yuksek): “YouTube; (a) bu Sözleşme'yi esaslı şekilde veya üst üste ihlal etmeniz; (b) bir yasal şart ya da bir mahkeme e…”

**Dropbox Terms of Service**

- Tahkim / dava hakkından feragat (yuksek): “You may only resolve disputes with us on an individual basis, and may not bring a claim as a plaintiff or a cl…”
- Şartları tek taraflı değiştirme (orta): “We may revise these Terms to better reflect: changes to the law, new regulatory requirements, or improvements …”

## Belirsizlik gerekçeleri (ilk koşu)

- **Spotify Kullanım Koşulları (TR)**: Kural tabanlı tarayıcı, modelin raporlamadığı 33 olası madde buldu (aşağıda). · uyarılar: 2 iddia alıntısı doğrulanamadığı için rapordan çıkarıldı.
- **YouTube Hizmet Şartları (TR)**: Kural tabanlı tarayıcı, modelin raporlamadığı 9 olası madde buldu (aşağıda).
- **Netflix Kullanım Koşulları**: Kural tabanlı tarayıcı, modelin raporlamadığı 7 olası madde buldu (aşağıda).
- **Duolingo Terms and Conditions**: Kural tabanlı tarayıcı, modelin raporlamadığı 18 olası madde buldu (aşağıda).
- **Dropbox Terms of Service**: Kural tabanlı tarayıcı, modelin raporlamadığı 24 olası madde buldu (aşağıda).

## Yöntem ve sınırlar

- Eşleşme: tahmin edilen alıntının belgede bulunduğu aralık, altın maddenin cümlesiyle örtüşürse yakalandı sayılır (kategori ayrıca raporlanır).
- Yanlış alarm: doğrulanmış ama hiçbir altın (zorunlu ya da isteğe bağlı) maddeyle örtüşmeyen tahmin.
- Etiketler tek bir etiketleyiciden (AI ajanı) geldi; etiketleyiciler arası uyum ölçülmedi. Anahtar kelimeyle bulunamayan maddeler etiket setinde eksik olabilir.
- 5 belge küçük bir örneklem; oranlar yön göstericidir.
- Metinlerin tamamı telif nedeniyle depoya konmadı; `eval/cache/` yerelde üretilir.
