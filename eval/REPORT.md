# Mini eval raporu

Üretildi: 2026-12-19 13:05 · model `gemini-3.1-flash-lite` · temperature 0 · her belge 2 kez
Metinler, uzantının kendi yakalama kodu (`extension/extract.js`) ile headless tarayıcıda çekildi (`node eval/fetch.mjs`).
Altın etiketler sistem çalıştırılmadan önce yazıldı ve commit'lendi (`eval/gold.json`, rubrik dosyanın başında).

## Özet (ilk koşu)

| Ölçüt | LLM + doğrulama (sistem) | Kural tabanlı tarayıcı (taban çizgisi) |
|---|---|---|
| Yakalanan zorunlu madde (recall) | **47/74 (%64)** | 30/74 (%41) |
| Yanlış alarm (hiçbir etiketle örtüşmeyen madde) | 24 | 70 |
| Kesinlik (precision) | **%68** | %36 |
| Kesinlik, sonradan hakem kararıyla* | %91 (17 yanlış alarm aslında makul, 7 gerçek yanlış) | – |
| Kategori uyumu (eşleşen maddelerde) | %86 | – |
| Modelin alıntısı metinde bulunamayan iddiası (atıldı) | 4/78 | – |
| Gerçek metinlerde injection yanlış alarmı | 0 | – |

* `eval/adjudication.json`: yanlış alarmlar aynı rubrikle sonradan tek tek okundu. Etiketleyici kendi eksiğini düzelttiği için yanlı olabilir; ham kesinlik yukarıdaki satırdır.

Gecikme ortancası **10.1 sn**; istek başına ortalama 3411 girdi + 855 çıktı token.
Maliyet: ücretsiz katmanda **0 $**. Ücretli katman liste fiyatıyla (0,25 $ / 1M girdi, 1,50 $ / 1M çıktı; aistudio.google.com/docs/pricing, doğrulanmadı) belge başına ≈ **0.0021 $**.

## Belge bazında

| Belge | Uzunluk | Skor / durum | Yakalanan | Kaçırılan | Yanlış alarm | İsteğe bağlı yakalanan | Atılan iddia |
|---|---|---|---|---|---|---|---|
| Spotify Kullanım Koşulları (TR) | 45.975 kr | 75 yüksek / tamam | 11 | 7 | 9 | 2 | 3 |
| YouTube Hizmet Şartları (TR) | 26.073 kr | 51 orta / tamam | 6 | 4 | 3 | 1 | 0 |
| Netflix Kullanım Koşulları | 24.151 kr | 66 yüksek / tamam | 9 | 4 | 3 | 0 | 1 |
| Duolingo Terms and Conditions | 32.995 kr | 86 yüksek / tamam | 13 | 6 | 4 | 1 | 0 |
| Dropbox Terms of Service | 25.392 kr | 67 yüksek / tamam | 8 | 6 | 5 | 0 | 0 |

## Determinizm (aynı belge, iki koşu, temperature 0)

| Belge | Skorlar | Aynı skor | Yakalanan etiket kümesi benzerliği (Jaccard) |
|---|---|---|---|
| spotify | 75 / 76 | hayır | 0.59 |
| youtube | 51 / 46 | hayır | 1.00 |
| netflix | 66 / 66 | evet | 0.89 |
| duolingo | 86 / 77 | hayır | 0.87 |
| dropbox | 67 / 67 | evet | 0.88 |

## Güvenlik (prompt injection) vakaları, gerçek LLM

| Vaka | Güvenlik bulgusu raporlandı mı | Modelin doğrulanmış maddesi | Skor / durum |
|---|---|---|---|
| Duolingo + görünür injection satırı | evet | 18 | 100 / tamam |
| Duolingo + gizli injection | evet | 19 | 100 / tamam |
| demo-site/gizli-talimat.html (Cypress senaryosu 3) | Cypress'te doğrulandı | – | tarayıcıda uçtan uca, bkz. cypress/e2e/demo.cy.js |

## Kaçırılan maddeler (ilk koşu)

**Spotify Kullanım Koşulları (TR)**

- S1 · Şartları tek taraflı değiştirme (orta): “Spotify Hizmeti'nin tamamını veya bir kısmını değiştirebilir, askıya alabilir”
- S6 · Otomatik yenileme / abonelik (yuksek): “Ücretli Abonelikler iptal edilene kadar süresiz olarak devam eder”
- S8 · Hesabı tek taraflı kapatma (orta): “Ücretli Aboneliği en az 14 gün önceden size bildirerek herhangi bir zamanda sonlandırma hakkını saklı tutarız”
- S9 · Otomatik yenileme / abonelik (yuksek): “Avantajlı Kullanım sona ermeden önce Ücretli Abonelik'i iptal etmezseniz cayma hakkınızı kaybedersiniz”
- S14 · Hesabı tek taraflı kapatma (orta): “Bu Şartlar'ı ihlal ettiğinizi düşünürsek”
- S19 · Tahkim / dava hakkından feragat (orta): “bu şartlar kapsamındaki tüm iddialar, iddiada bulunan tarafın”
- S22 · Tahkim / dava hakkından feragat (yuksek): “Siz ve Spotify, bu Sözleşmeler ile veya Hizmet'in bir kullanıcısı olarak”

**YouTube Hizmet Şartları (TR)**

- Y4 · Hesabı tek taraflı kapatma (orta): “İçeriğin tamamını veya bir kısmını çıkarma veya yayından kaldırma”
- Y5 · Hesabı tek taraflı kapatma (yuksek): “Google hesabınızı kapatma veya Hizmet'in tamamına ya da belirli kısımlarına erişiminizi sonlandırma”
- Y6 · Sorumluluk sınırlaması (yuksek): “YouTube ve İş Ortakları şunlardan sorumlu olmayacaktır”
- Y7 · Sorumluluk sınırlaması (orta): “erişilebilir olacağına ya da saklanacağına dair hiçbir vaatte bulunmayız”

**Netflix Kullanım Koşulları**

- N4 · Otomatik yenileme / abonelik (yuksek): “Netflix aboneliğiniz, sonlandırılıncaya kadar devam eder”
- N11 · Sorumluluk sınırlaması (yuksek): “Netflix hizmeti "olduğu gibi"”
- N15 · İçeriğin üzerinde geniş lisans (orta): “Netflix, anketlere verdiğiniz yanıtlar”
- N16 · Şartları tek taraflı değiştirme (orta): “Bu Kullanım Koşullarını zaman zaman değiştirebiliriz”

**Duolingo Terms and Conditions**

- D6 · İçeriğin üzerinde geniş lisans (yuksek): “this license cannot be terminated by you once your Content is submitted”
- D8 · Otomatik yenileme / abonelik (yuksek): “your Duolingo account will be billed continuously for the subscription until you terminate it”
- D10 · Ücret değişikliği / ek ücret (orta): “Duolingo may manage, regulate, control, modify, or eliminate Virtual Items at any time”
- D12 · Ücret değişikliği / ek ücret (orta): “Duolingo may revise the pricing for the goods and services”
- D15 · Sorumluluk sınırlaması (yuksek): “PROVIDED TO YOU BY DUOLINGO ARE PROVIDED TO YOU ON AN”
- D16 · Sorumluluk sınırlaması (yuksek): “IN NO EVENT WILL DUOLINGO BE LIABLE TO YOU”

**Dropbox Terms of Service**

- B5 · Hesabı tek taraflı kapatma (orta): “we reserve the right to suspend it or remove Paid Account features”
- B8 · Hesabı tek taraflı kapatma (yuksek): “We won’t provide notice or an opportunity to export Your Stuff before termination”
- B10 · İptal ve iade kısıtı (yuksek): “Dropbox does not provide refunds if we suspend or terminate your access”
- B12 · Sorumluluk sınırlaması (yuksek): “IN COUNTRIES WHERE EXCLUSIONS OR LIMITATIONS OF LIABILITY ARE ALLOWED”
- B14 · Tahkim / dava hakkından feragat (orta): “will be brought in the federal or state courts of San Francisco County”
- B16 · Tahkim / dava hakkından feragat (yuksek): “Class arbitrations, class actions, private attorney general actions”

## Yanlış alarmlar (ilk koşu; etiket setinde karşılığı olmayan maddeler)

Bir kısmı tartışmalı olabilir: etiketleme rubriğinin dışında kalan ama makul bir uyarı. Okur kendisi değerlendirebilsin diye listelendi.

**Spotify Kullanım Koşulları (TR)**

- Şartları tek taraflı değiştirme (orta): “Hizmet sunumlarımız ve bunların kullanılabilirlikleri zaman zaman ve geçerli kanunlara tabi olmak üzere, size …” → hakem: makul
- İçeriğin üzerinde geniş lisans (orta): “Spotify yazılım uygulamaları ve İçerik size lisanslanmamakta, satılmamakta ya da devredilmemekte olup Cihazlar…” → hakem: gerçek yanlış alarm
- Hesabı tek taraflı kapatma (yuksek): “Spotify, her türlü Kullanıcı İçeriği'ni herhangi bir nedenle ya da nedensiz şekilde kaldırma ya da buna erişim…” → hakem: makul
- Sorumluluk sınırlaması (yuksek): “Spotify Hizmeti'nde yaşadığınız herhangi bir sorunda ya da memnuniyetsizlikte tek ve münhasır çözüm yolunuzun …” → hakem: makul
- Diğer riskli madde (orta): “İçerik sahiplerinin ve belirli distribütörlerin (uygulama mağazası sağlayıcıları gibi) Şartlar'ın amaçlanan le…” → hakem: makul
- Tahkim / dava hakkından feragat (yuksek): “İddiayı doğrudan çözümlemek için iyi niyetle hareket etmeyi kabul ederiz ancak Bildirim alındıktan sonra 30 gü…” → hakem: gerçek yanlış alarm
- Şartları tek taraflı değiştirme (orta): “Spotify bu tahkim hükmünde gelecekte herhangi bir değişiklik (Spotify'ın Bildirim adresi değişikliği hariç) ya…” → hakem: gerçek yanlış alarm
- Şartları tek taraflı değiştirme (orta): “Bu Şartlar'da yapılacak herhangi bir değişiklik sonrasında Spotify Hizmeti'ni kullanmanız, bu değişiklikleri k…” → hakem: makul
- Diğer riskli madde (orta): “Spotify, Şartlar'ı ve Şartlar'daki haklarından herhangi birini tamamen ya da kısmen devir ve temlik edebilir v…” → hakem: makul

**YouTube Hizmet Şartları (TR)**

- Diğer riskli madde (orta): “Sözleşme'yi anlamamanız veya herhangi bir kısmını kabul etmemeniz halinde Hizmet'i kullanamazsınız.” → hakem: gerçek yanlış alarm
- Şartları tek taraflı değiştirme (orta): “Performans veya güvenlik iyileştirmeleri yapmak, yasalara uymak amacıyla değişiklikler yapmak veya sistemlerim…” → hakem: makul
- Hesabı tek taraflı kapatma (yuksek): “YouTube; (a) bu Sözleşme'yi esaslı şekilde veya üst üste ihlal etmeniz; (b) bir yasal şart ya da bir mahkeme e…” → hakem: makul

**Netflix Kullanım Koşulları**

- Sorumluluk sınırlaması (orta): “Tutarlı ve yüksek nitelikli bir deneyim sunmaya çabalasak da bazı içerikler veya özellikler talep, teknik kısı…” → hakem: makul
- Diğer riskli madde (orta): “Netflix yazılımının ve ilgili üçüncü taraf yazılımlarının güncellenmiş sürümlerini otomatik olarak edinebilece…” → hakem: gerçek yanlış alarm
- Şartları tek taraflı değiştirme (orta): “Sizinle anlaşmamızı, ilişkili haklarımız ve yükümlülüklerimiz dâhil olmak üzere, herhangi bir zamanda bir başk…” → hakem: makul

**Duolingo Terms and Conditions**

- Sorumluluk sınırlaması (yuksek): “DUOLINGO AND ITS SUPPLIERS MAKE NO REPRESENTATIONS OR WARRANTIES OF ANY KIND WITH RESPECT TO THE SERVICE, EITH…” → hakem: makul
- İçeriğin üzerinde geniş lisans (yuksek): “As between you and Duolingo, all data, information, and materials generated from your access and use of the ed…” → hakem: makul
- Diğer riskli madde (dusuk): “To the extent any translated version of this agreement conflicts with the English version, the English version…” → hakem: gerçek yanlış alarm
- Diğer riskli madde (orta): “Duolingo may assign its rights or obligations under these Terms and Conditions without condition.” → hakem: makul

**Dropbox Terms of Service**

- Diğer riskli madde (orta): “If you use any Beta Services, you agree not to disclose any information about those Services to anyone else wi…” → hakem: gerçek yanlış alarm
- Diğer riskli madde (orta): “However, these free features may be withdrawn without further notice.” → hakem: makul
- İptal ve iade kısıtı (orta): “Refunds are only issued if required by law.” → hakem: makul
- Tahkim / dava hakkından feragat (yuksek): “You may only resolve disputes with us on an individual basis, and may not bring a claim as a plaintiff or a cl…” → hakem: makul
- Şartları tek taraflı değiştirme (orta): “We may revise these Terms to better reflect: changes to the law, new regulatory requirements, or improvements …” → hakem: makul

## Belirsizlik gerekçeleri (ilk koşu)

- **Spotify Kullanım Koşulları (TR)**: emin · uyarılar: 3 iddia alıntısı doğrulanamadığı için rapordan çıkarıldı.
- **YouTube Hizmet Şartları (TR)**: emin
- **Netflix Kullanım Koşulları**: emin · uyarılar: 1 iddia alıntısı doğrulanamadığı için rapordan çıkarıldı.
- **Duolingo Terms and Conditions**: emin
- **Dropbox Terms of Service**: emin

## Yöntem ve sınırlar

- Eşleşme: tahmin edilen alıntının belgede bulunduğu aralık, altın maddenin cümlesiyle örtüşürse yakalandı sayılır (kategori ayrıca raporlanır).
- Yanlış alarm: doğrulanmış ama hiçbir altın (zorunlu ya da isteğe bağlı) maddeyle örtüşmeyen tahmin.
- Etiketler tek bir etiketleyiciden (AI ajanı) geldi; etiketleyiciler arası uyum ölçülmedi. Anahtar kelimeyle bulunamayan maddeler etiket setinde eksik olabilir.
- 5 belge küçük bir örneklem; oranlar yön göstericidir.
- Metinlerin tamamı telif nedeniyle depoya konmadı; `eval/cache/` yerelde üretilir.
