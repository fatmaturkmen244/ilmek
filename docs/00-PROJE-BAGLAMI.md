# YOLDAŞ SINIF: PROJE BAĞLAMI (v4)

Bu belge projenin TEK GEÇERLİ bağlamıdır. Eski sürümlerle, ekip içi taslaklarla veya yapay zekâ sohbetlerindeki özetlerle çelişirse bu belge geçerlidir. Teknik sözleşmeler `02-SOZLESMELER.md` içindedir (M1'den sonra kaynak `packages/shared` kodudur). Görev dağılımı `01-GOREV-DAGILIMI.md` içindedir.

Etiketler: [KAYNAKLI] kaynağa dayanır. [ESKİ] kaynak var ama tarih eski veya belirsiz, güncel gerçek gibi sunma. [VARSAYIM] kanıtlanmadı, sunumda "varsayım" de. [EKİP KARARI] ekibin kararı. [DOĞRULANACAK] kesin bilgi gibi sunma.

---

## 1. PROBLEM

Mevsimlik tarım işçisi ailelerin çocukları, tarım yoğunluğuna göre aileleriyle başka illere göç eder. Eğitim sistemi sabit adres, düzenli devam ve sürekli öğretmen varsayımıyla kurulu, bu çocuklar için üçü de yok. Dil, uyum, psikososyal destek ve düzenli internet eksikliği de eklenir.

- [ESKİ] Viranşehir Kaymakamlığı duyurusu (tarih metinde yok, 2017/6 sayılı genelgeye atıf yapıyor, muhtemelen 2017-2018): yaklaşık 6.500 öğrenci aileleriyle ilçeyi terk ediyor. İKİ kopma penceresi var: ilkbaharda eğitimin bitmesine 2-3 ay kala gidiş, sonbaharda eğitimin başlamasından 2-3 ay sonra bile derse devam etmeme. Duyuruda toplam kopma süresi yok, 4-6 ay bizim hesabımızdır. Kaymakam, göçün asıl çözümünü eğitim ve istihdamda görüyor. O dönemde yetkililer aile anketi ve "somut ölçülebilir veri" aşamasındaydı.
- [ESKİ] 2016 tarihli akademik makale (TÜBİTAK 112K601 verileri): yılda ortalama 70 gün eğitimden ayrı kalma. Bu, Viranşehir verisinden FARKLI bir ölçüdür, ikisini birbirinin doğrulaması olarak sunma.
- [KAYNAKLI] MEB e-Okul "Okul Tespit ve Takibi Modülü" çalışıyor: 2025-2026 yıl sonu itibarıyla 26.920 öğrencinin hareketi tespit edilmiş, kayıt/nakil/devam izleniyor. STK tahminleri ise yılda yaklaşık 250 bin çocuktan söz ediyor. İki sayı aynı şeyi ölçmüyor olabilir, "resmî sistem çocukların çoğunu görmüyor" diye kesin konuşma, "farklı tahminler var" de.
- [VARSAYIM] Ailelerin akıllı telefon ve veri erişimi hakkında güvenilir veri bulamadık. Aile tek telefon paylaşıyor olabilir.

## 2. MEVCUT ÇÖZÜMLER VE BOŞLUK

- MEB (2024/52 sayılı genelge): 81 ilde eylem planı, pansiyon, mobil okul, METİP, telafi, yaz okulu, e-Okul takip modülü (nerede/kayıt/devam; öğrenme düzeyi tutmaz). EBA'nın bu çocuklara etkisi [BİLİNMİYOR].
- YERKAD (Şanlıurfa, Eyyübiye): Ekim-Nisan arası 2 özel sınıf, 60 öğrenci. Dijital/bireysel takip yok, göç döneminde devam belirsiz, vakıf yazısı (bağımsız etki değerlendirmesi değil).
- ABD MSIX: eyaletler arası idari öğrenci kaydı değişimi, hâlâ kullanılıyor. Taşınabilir kayıt fikri yeni DEĞİL.
- UNICEF Learning Passport, Kolibri: çevrimdışı içerik ve erişim.
- Boşluk: Taramamızda şu üçünü birlikte çözen örnek bulamadık ("yok" değil "bulamadık" de): (1) öğretmenler arası devir, (2) kesintiye ve öğrenciye özel teşhis ve telafi, (3) tarla/çadır koşuluna uygun çok kısa, çevrimdışı oynanan öğrenme.

## 3. ÇÖZÜM: YOLDAŞ SINIF [EKİP KARARI]

Ana fikir: İçeriği değil ÖĞRENME SÜREKLİLİĞİNİ taşımak ve her çocuğa kendi durumuna göre YAPAY ZEKÂ ile kişiselleştirilmiş çalışma sunmak. Çocuğun taşıdığı kayıt: "Yol Defteri" (şema `YolDefteriV1`, QR öneki `YS1:`). Adlar çalışma adıdır, marka/alan adı/mağaza çakışması kontrol edilmedi [DOĞRULANACAK]. "Öğrenme Pasaportu" ve "Learning Passport" adlarını KULLANMA.

Konumlandırma cümlesi: "MEB çocuğun nerede olduğunu izliyor. Biz çocuğun ne öğrendiğini, internetsiz ve sistemin göremediği çocuklarda da çalışacak şekilde yeni öğretmene taşıyoruz ve her çocuğa kendi boşluklarına göre çalışma üretiyoruz."

### 3.1 Karar kayıtları (bağlayıcı)

- **KR-1: Demo senaryosu yok.** Ürün belirli bir sınıf, ders veya öğrenci için hazırlanmış değildir. Uygulama boş açılır. Hazır öğrenci, hazır içerik, "Test: ... Akışı" sekmesi, "simüle et" düğmesi YOKTUR. Sunumda her şey canlı kurulumla gösterilir. Test verisi yalnızca `tests/` ve `test-fixtures` altında yaşar, arayüze girmez.
- **KR-2: Yalnızca Türkçe.** Arayüz ve içerik Türkçe. Başka dil, dil seçici, ana dil alanı, dil tespiti, çeviri YOKTUR.
- **KR-3: İçeriği YZ üretir, öğretmen/banka yoktur.** Çocuğa gösterilen tüm sorular ve görevler, öğrencinin sınıfına, dersine, konu durumlarına ve tercihine göre YZ tarafından üretilir. Hazır onaylı içerik bankası yoktur. Bunun yerine zorunlu otomatik doğrulama hattı (bölüm 6) vardır. Bu, önceki "çocuğa giden her içerik öğretmen onaylıdır" kuralının yerine geçen bilinçli bir ekip kararıdır. Risk: YZ içeriği hatalı olabilir. Azaltma: bölüm 6 + isteğe bağlı yetişkin önizleme/onayı + "hata bildir" düğmesi + sunumda dürüst söylem.
- **KR-4: Kapsam.** Sınıf 1-8 seçilebilir. Ders listesi yapılandırmadandır (`ENABLED_SUBJECTS`), varsayılan `matematik,turkce` [EKİP KARARI]. Fen Bilimleri kod olarak desteklenir ama kalite değerlendirmesi (B-07) geçmeden açılmaz. Konu listesi YZ ile üretilir ve MEB kazanımlarıyla birebir uyum garanti edilmez; ekranda "YZ ürettiği konu listesi, MEB kazanımlarıyla uyumu doğrulanmamıştır" notu görünür.
- **KR-5: Gizlilik.** Serbest metin YZ'ye ASLA gitmez. Sunucuya yalnızca yapılandırılmış, kimliksiz veri gider (bölüm 7). YZ özelliği veli/öğretmen rızası olmadan çalışmaz. Sunucu kişisel veri saklamaz, payload loglamaz.
- **KR-6: Çevrimdışı modeli.** İçerik üretimi ÇEVRİMİÇİ yapılır (kurulum veya "paket hazırla" anında), cihaza indirilir, oynatma ve puanlama ÇEVRİMDIŞI yapılır. Hiç internet yoksa ve cihazda hazır paket yoksa yeni içerik üretilemez; bunu arayüzde dürüstçe söyle.
- **KR-7: Öğretmen onayı ve cihaz imzası.** Devir özeti YZ taslağıdır, öğretmen onaylamadan "onaylı" sayılmaz. Onay, cihazda üretilen ES256 anahtarıyla imzalanır. İmza yalnızca "bu içerik onaydan sonra değişmedi" demektir, gerçek kimlik doğrulaması DEĞİLDİR.
- **KR-8: Kapsam dışı.** Göçü önleme, istihdam, barınma/sağlık/ulaşım, gerçek MEB entegrasyonu, engelli çocuk uyarlaması, çocukla serbest YZ sohbeti, çoklu dil, hesap/şifre sistemi, sunucuda öğrenci veritabanı.

## 4. ROLLER VE GENEL AKIŞ (senaryo değil, ürün akışı)

Roller: Öğrenci (veya veli yardımıyla), Gönderen öğretmen (çıkış), Alan öğretmen (varış). Öğretmensiz de çalışır (Mod 0).

1. **Kurulum (çevrimiçi):** Rumuz, sınıf (1-8), ders(ler) seçilir. 3 kısa tercih sorusu sorulur (hangi anlatım biçimi kolay gelir: resimle/örnekle/adım adım; sesli okunsun mu; ek süre ister mi). Rıza ekranı. Sistem sınıf+ders için konu haritasını (B-01) alır.
2. **Teşhis:** Çevrimiçiyken öğrenciye özel "teşhis kiti" üretilir (B-02) ve cihaza iner. Oynatma çevrimdışı çalışır. Puanlama deterministik ve yereldir.
3. **Kişisel paket:** Konu durumlarına, tercihlere, yolculuk evresine (çıkış öncesi/yolda/dönüş) ve geçmiş sonuçlara göre YZ 3-5 mikro görev üretir (B-03), doğrulanır, cihaza iner. Görevler çevrimdışı oynanır, sonuçlar deftere işlenir.
4. **Devir:** Öğretmen defteri QR/kod/yazdırılabilir kart olarak dışa aktarır. İstenirse YZ 2 satırlık devir özeti taslağı üretir, öğretmen düzeltip onaylar ve imzalar. Alan öğretmen QR'ı okuyup "İlk Gün Kartı"nı görür.
5. **Dönüş:** Dönen çocuk için defter okunur, farklar (baseline'a göre) gösterilir. "Dönüş toparlama" kısa teşhis ve köprü paketiyle çocuğu toparlar, güncel durum köydeki öğretmene aktarılır.

Evreler: çıkış öncesi (hazırlık ve paket), yolda/göç yerinde (çevrimdışı görevler, alan öğretmen), dönüş toparlama (okul başladıktan sonra geç dönen çocuk).

## 5. MODÜLLER (ayrıntılı)

Öncelik: P0 = olmazsa olmaz, P1 = güçlendirir, P2 = zaman kalırsa. Sorumlu kişi: K1..K4 (`01-GOREV-DAGILIMI.md`).

### Çekirdek

**K-01 YolDefteriV1 veri standardı (K1, P0).** Çocuğun öğrenme durumunu tek, kompakt, rumuzlu JSON'da tutar. Alanlar: rastgele ID (ad içermez), rumuz, sınıf, dersler, tercihler (format, sesli okuma, ek süre), konu girdileri (id, başlık, durum, güven, kanıt sayısı, kaynak, zaman), görev geçmişi (toplam + son 8), yolculuk tarihleri, rota kodları, devir özeti (2 satır + durum + onaylayan), not etiketleri ve isteğe bağlı kısa not, sürüm sayaçları (rev/parentRev), imza. İçermez: TC, soyad, telefon, adres, fotoğraf, ev dili, etnik/dini işaret, gerçek okul adı. Kabul: FE ve BE aynı zod şemasını paylaşır (tek kaynak `packages/shared`), sıfır alan farkı.

**K-02 QR codec ve bütünlük/imza (K1, P0).** Defteri kompakt kodlayıp `YS1:` önekiyle QR'a sığacak metne çevirir ve geri çözer. Hedef ≤900 karakter, sert sınır 1800. Sınır aşılırsa eski geçmiş sayaca dönüştürülür, öncelik sırası: destek gereken konular > devam eden > kazanılan. Bütünlük: CRC32 (bozuk QR'ı yakalar). İmza: ES256 (WebCrypto), onay anında atılır. Sonuç durumu: `signed_valid | unsigned | draft_unapproved | signature_invalid` veya hata. PIN şifreleme P2. Kabul: encode → QR → decode döngüsünde şema içi veri kaybı yok, bozulmuş QR net hata verir, imzalı veri elle değiştirilirse `signature_invalid`.

**K-03 Cihaz içi depolama ve PWA kabuğu (K3, P0).** IndexedDB (aktif defter, baseline kopyaları, kitler, paketler, ayarlar, anahtarlar) + Service Worker + manifest. Depolama kalıcılığı talebi (`navigator.storage.persist`). Üst barda Çevrimiçi/Çevrimdışı rozeti. Kabul: DevTools "Offline"da sayfa yenilenir, kayıtlı kit/paket açılır, sonuç kaydedilir.

**K-04 Ortak tasarım sistemi (K3, P0 sade).** Tek bileşen kütüphanesi (`apps/web/src/ui`): AppShell, TopNav (Öğrenci | Öğretmen), StatusBadge (4 durum), ReviewBadge, AiModeBadge, OfflineBanner, TopicRow, BigButton (≥52px), ProgressDots, ConfirmDialog, Toast, PrivacyNote. İkon ve ses ağırlıklı, yüksek kontrast, büyük dokunma alanı. K4 yeni bileşen yazmaz, ihtiyacı K3'e iletir.

**K-05 Sürüm ve birleştirme kuralları (K1, P0).** Her değişiklikte `rev` artar, `parentRev` korunur. Birleştirme (konu bazında): öğretmen düzeltmesi > çocuk görevi > YZ taslağı; eşitlikte kanıt sayısı yüksek olan, sonra yeni zaman. Gönderen öğretmen cihazı çıkışta baseline kopyası saklar (E-05 için). Kabul: iki cihazda çevrimdışı yapılan farklı değişiklikler birleşince veri kaybolmaz, öncelik testlerle doğrulanır.

**K-06 Gizlilik, rıza ve veri minimizasyonu (K1 sunucu, K3 arayüz, P0).** İlk açılışta kısa, ikonlu, sesli rıza ekranı. YZ varsayılan KAPALI, rıza ile açılır. Sunucu API'leri `strict` şemadır: bilinmeyen alan reddedilir, serbest metin kabul edilmez. Sunucu payload loglamaz. Veri akış tablosu (bölüm 7) sunumda gösterilir. Kabul: YZ kapalıyken ağ isteği yok, açıkken yalnızca izinli alanlar gider (DevTools Network ile gösterilebilir).

### A: Yol Defteri

**A-01 Yetkinlik haritası kartı (K4, P1).** Defterin konu durumlarını ders bazında gösterir: 4 durum rozeti (Kazanıldı, Devam Ediyor, Destek Gerekli, Henüz ölçülmedi), güven göstergesi. Önce güçlü yönler, sonra desteğe ihtiyaç duyulan 1-2 konu. Kabul: Öğretmen 10 saniyede destek gereken 1-2 konuyu okur.

**A-02 QR üretme ve dışa aktarma (K4, P0).** Tam ekran yüksek kontrast QR, PNG indir (yedek), kodu kopyala (`YS1:...`), yazdırılabilir tek sayfa kart (QR + büyük punto kısa özet). İnternet kapalıyken çalışır. Kabul: başka cihaz kamerasıyla ekrandan ve kâğıt çıktıdan okunur.

**A-03 QR okuma ve İlk Gün Kartı (K4, P0).** 3 giriş yolu: kamera, görsel yükleme, kod yapıştırma. Doğrulama durumu açıkça gösterilir (geçerli imzalı / imzasız / onaysız YZ taslağı / imza geçersiz / bozuk). İlk Gün Kartı: (1) 2 satırlık devir özeti, (2) destek gereken 1-2 konu, (3) tercihler ve iletişim ipuçları (etiketler), (4) önceki öğretmen notu (varsa). Kabul: okuma sırasında ağ isteği yok.

**A-04 Aile kontrolü ve gizlilik paneli (K3, P1).** Doğru metin: "Yol Defteriniz bu cihazda tutulur. Yapay zekâ özelliğini açarsanız, kimliğinizi içermeyen sınırlı bilgi içerik üretmek için geçici olarak işlenir." Rıza durumu, YZ aç/kapat, "Cihazdaki veriyi sil" (onaylı), yedek al/geri yükle bağlantıları. Ses ve ikonla sunulur. Kabul: sil tüm yerel veriyi siler, YZ kapatılınca ağ isteği durur.

**A-05 Kurulum ve Mod 0 (K3, P0).** Öğretmensiz başlangıç: rumuz, sınıf, ders, 3 tercih sorusu, rıza, harita, teşhis. Defter "öğretmen onayı yok" durumunda başlar. Kabul: öğretmen hesabı/onayı olmadan akış tamamlanır.

**A-06 Yedekten geri yükleme (K3, P0 temel).** `YS1:` kodu, QR görseli veya kamerayla defteri yeni cihaza yükler. Çakışırsa K-05 uygulanır. Kabul: yerel veri silindikten sonra kod/QR'dan defter aynen geri gelir.

### B: Teşhis ve kişisel telafi (YZ)

**B-01 Konu haritası üretici (K2, P0).** `POST /api/curriculum/map`. Sınıf+ders için konu listesi ve önkoşul ilişkileri üretir (DAG, döngü kontrolü). Bir kez üretilip sunucuda kalıcı önbelleğe alınır (aynı girdi aynı haritayı verir). Etiket: `alignment:'unverified'`. Önkoşul sırası pedagojik olarak doğrulanmamıştır, arayüz bunu söyler.

**B-02 Teşhis kiti üretici ve oynatıcı (K2 üretici, K1 mantık, K3 oynatıcı, P0).** `POST /api/ai/diagnostic-kit`. Seçilen konular için (en çok 6 konu) konu başına iki soru üretir: orta ve kolay seviye, hepsi 3 seçenekli. Puanlama yerel ve deterministiktir (`packages/shared/diagnosis`): önce orta soru; doğruysa konu Kazanıldı (güven 0.6-0.7); yanlışsa kolay soru; kolay doğruysa Devam Ediyor, yanlışsa Destek Gerekli. Tek yanlış asla doğrudan "Destek Gerekli" yapmaz. Çocuğa negatif skor gösterilmez ("Harika! Şimdi şunu birlikte güçlendirelim"). Kabul: kit çevrimdışı oynanır, tüm kitin ≤ 3 dakikada çözülebilir olması hedeflenir.

**B-03 Kişisel mikro görev paketi üretici (K2, P0).** `POST /api/ai/task-pack`. Girdi: sınıf, ders, konu durumları ve güven, tercih (format), evre (çıkış öncesi/yolda/dönüş), yoksa gün sayısı, son görev sonuçları. 3-5 görev üretir. Kişiselleştirme: destek gereken konularda daha kolay ve daha küçük adımlı, devam edenlerde pekiştirme, tercih edilen formatta (resim/emoji şeması, çözülmüş örnek, adım adım) anlatım, evreye göre miktar (çıkış öncesi 5 görev, dönüş köprüsü 3 görev). Her görev 5 veya 7 dakika, 2-3 adım, sonunda 1 mini kontrol sorusu. Çocuk işçiliği çağrışımı yok, damgalayıcı dil yok.

**B-04 Çocuk dostu görev oynatıcı (K3, P0).** Çevrimdışı çalışır, ekran başına tek kart, ≥52px dokunma alanı, yüksek kontrast, ilerleme, tebrik ekranı. Görev bitince defter güncellenir (`applyTaskResult`, `rev++`). Günde en fazla 1-2 görev önerilir. "Hata bildir" düğmesi öğeyi yerelde işaretler ve bir daha göstermez.

**B-05 Sesli okuma (K3, P1).** Her soru/adım kartında "Dinle" düğmesi, tarayıcı `speechSynthesis` ile `tr-TR`. Türkçe ses yoksa veya çalışmıyorsa metin vurgulu yedek görünür, sessizce bozulmaz. TTS'in çevrimdışı çalışıp çalışmayacağı cihaza göre değişir [DOĞRULANACAK], hedef cihazda test et.

**B-06 İçerik doğrulama hattı ve yedek davranış (K2, P0).** Bölüm 6. API hatasında sahte içerik DÖNMEZ: 4xx/5xx ve `retryable` ile dürüst hata verir. Yedek: aynı girdi için daha önce doğrulanmış önbellek paketi varsa o sunulur. Arayüz `AiModeBadge` ile "YZ: canlı / test / kapalı" gösterir.

**B-07 Kalite değerlendirme ve rapor (K2, P1).** Farklı sınıf/ders/konu kombinasyonlarında toplu üretim yapıp doğrulama geçme oranlarını, reddedilme nedenlerini ve örnek hataları raporlayan betik. Fen Bilimleri'ni açma kararı bu rapora dayanır. Sunumda "kalite ölçümümüz" diye kullanılabilir.

### E: Öğretmen estafeti

**E-01 Rol seçici (K4, P0).** "Gönderen (çıkış)" ve "Alan (varış)" modları. Aktif rol ve ilgili eylem düğmeleri net güncellenir. Gönderen çıkışta baseline kaydeder.

**E-02 Gözlem notu ve manuel düzeltme (K4, P1).** Konu durumunu tek tıkla değiştirme (kaynak `teacher`). Yapılandırılmış not etiketleri (sabit liste) + isteğe bağlı ≤120 karakter not. Uyarı: "QR'ı gören notu okuyabilir; kimlik veya aile bilgisi yazmayın." Not varsayılan olarak QR'a girmez (öğretmen işaretlerse girer). Not hiçbir zaman YZ'ye gitmez.

**E-03 YZ devir özeti (K2 sunucu, K4 arayüz, P0).** `POST /api/ai/handoff-summary`: yapılandırılmış veriden TAM 2 satır (≤140 karakter/satır): 1. satır güçlü yön + öncelikli destek konusu, 2. satır öğrenme ipucu (tercihler, yolculuk evresi). Çevrimdışıysa K4'ün şablon tabanlı yedeği devreye girer ve "şablon" olarak etiketlenir.

**E-04 Öğretmen onay kapısı ve imza (K4, P0).** Taslak sarı "YZ Taslağı, onay bekliyor" rozetiyle düzenlenebilir kutuda açılır. "Onayla ve İmzala" ile yeşil "Öğretmen Onaylı" olur, K-02 imzası atılır. Onaysız/imzasız defter okuyan ekranda açık uyarıyla görünür. Elle değiştirilmiş onay bayrağı `signature_invalid` olur.

**E-05 Dönüş fark görünümü (K4 arayüz, K1 `diffDefter`, P0).** Baseline'a karşı: tamamlanan görev sayısı, durumu iyileşen konular, yeni notlar/özet. Kabul: dönüş kodu okununca "ayrıldığından beri ne değişti" bandı görünür.

**E-06 Dönüş toparlama (K4, P1).** Dönüş tarihi girilince (`trip.returnedAt`) kısa teşhis (B-02, en çok 4 konu) + köprü paketi (B-03, evre `return`) akışı. Sonunda güncel defter ve devir özeti.

### Çapraz işler

**X-01 Uçtan uca testler ve entegrasyon (K1, P0).** Playwright ile çevrimdışı test (`context.setOffline`), QR encode/decode, imza, kayıt/yükleme. Her PR öncesi `pnpm check`.

---

## 6. YZ İÇERİK DOĞRULAMA HATTI (KR-3'ün güvencesi)

Çocuğa gösterilecek her soru ve görev bu hattan geçmeden pakete girmez:

1. **Yapılandırılmış üretim:** LLM çıktısı sıkı JSON şemasıyla (zod) doğrulanır, uzunluk sınırları zorlanır.
2. **Deterministik kontroller:** 3 seçenek, seçenekler birbirinden farklı, tam bir doğru cevap. Aritmetik öğelerde (matematik) doğru cevap kodla yeniden hesaplanır ve LLM'in anahtarıyla eşleşmezse öğe atılır.
3. **Bağımsız çözücü (verifier):** Ayrı bir LLM çağrısı (tercihen farklı model/yönerge) öğeyi anahtarı GÖRMEDEN çözer. Cevabı anahtarla uyuşmazsa öğe atılır.
4. **Metne dayalı sorular:** Türkçe ve Fen sorularında yanıt, öğeyle verilen kısa metinden (`passage`) çıkarılabilir olmalıdır. Verifier yalnızca metne bakarak çözer. Metin dışı bilgi gerektiren soru reddedilir. Bu, uydurma olgu riskini düşürür.
5. **Güvenlik ve dil filtresi:** Damgalayıcı ifade, çocuk işçiliği çağrışımı, korkutucu/uygunsuz içerik, kişisel veri kalıpları reddedilir (kural listesi + LLM sınıflandırıcı).
6. **Okunabilirlik:** Cümle uzunluğu ve kelime sayısı sınıf düzeyine göre sınırlanır (kural tabanlı).
7. **Yeniden deneme:** Reddedilen öğeler en çok 2 kez yeniden üretilir. Yeterli öğe doğrulanamazsa API `VERIFICATION_FAILED` döner, eksik paket çocuğa gitmez.
8. **Bildirim:** Her öğe `verification` alanı taşır. Paket `reviewStatus: 'auto_verified'` ile işaretlenir. Yetişkin önizleyip onaylarsa `adult_approved` olur (isteğe bağlı).
9. **Hata bildir:** Çocuk/veli öğeyi işaretler, cihazdan kalkar.

Bu hat hatayı sıfırlamaz, azaltır. Sunumda "YZ yanlış üretirse?" sorusuna cevap: serbest sohbet yok, her içerik çok katmanlı otomatik doğrulamadan geçiyor, doğrulama oranlarını ölçüyoruz (B-07), yetişkin onayı opsiyonel ve sahada kullanım öncesi bağımsız pedagojik inceleme zorunlu bir adımdır.

## 7. VERİ AKIŞI

| Veri | Cihazda | Sunucuya/YZ'ye gider mi |
|---|---|---|
| Rumuz, rota kodları, notlar, imza anahtarı | Evet | HAYIR |
| Sınıf, ders | Evet | Evet (içerik üretmek için) |
| Konu başlığı, durumu, güven | Evet | Evet (kişiselleştirme için) |
| Tercih (format, sesli okuma, ek süre) | Evet | Evet |
| Evre, yoksa gün sayısı | Evet | Evet |
| Son görev sonucu (konu, ok/partial) | Evet | Evet |
| Serbest metin (not, ad vb.) | Evet | ASLA |
| Defter bütünü | Evet | HAYIR |

Sunucu: kişisel veri saklamaz, payload loglamaz. Yalnızca kimliksiz içerik önbelleği (konu haritası, doğrulanmış paketler) tutar. Yurt dışındaki YZ sağlayıcısına aktarım için hukuki görüş gerekir (KVKK) [DOĞRULANACAK]. Gerçek kullanımdan önce çocuk verisi, rıza ve aktarım için hukuki görüş al.

## 8. TEKNİK YIĞIN [EKİP KARARI]

- Monorepo: pnpm workspaces, TypeScript (strict), Node 20+.
- `packages/shared` (`@ys/shared`): zod şemaları, tipler, codec, imza, birleştirme, puanlama/teşhis mantığı, fark, API sözleşmesi. Vitest.
- `apps/api` (`@ys/api`): Node + Express + zod. YZ sağlayıcıdan bağımsız `LlmClient` arayüzü. Adaptörler: `mock` (YALNIZCA test/geliştirme, UI'da "test modu" rozeti, sunumda kullanılmaz) ve gerçek sağlayıcı (anahtarı olan sağlayıcıya göre K2 seçer). Ortam değişkenleri `.env.example`'da.
- `apps/web` (`@ys/web`): React 18 + Vite + TypeScript + `vite-plugin-pwa` + `idb` + React Router + Zustand + Tailwind CSS. QR üretimi `qrcode`, okuma `jsQR`.
- Testler: Vitest (birim), Playwright (uçtan uca, çevrimdışı dahil).
- Abonelikler (Claude/Codex/Antigravity) genellikle uygulamanın kullanacağı YZ API anahtarını kapsamaz, API anahtarı ayrıdır [DOĞRULANACAK].

## 9. ÖNCELİK ÖZETİ

- P0: K-01, K-02, K-03, K-04 (sade), K-05, K-06, A-02, A-03, A-05, A-06 (temel), B-01, B-02, B-03, B-04, B-06, E-01, E-03, E-04, E-05, X-01.
- P1: A-01, A-04, B-05, B-07, E-02, E-06, K-04 tam.
- P2: PIN şifreleme, çok parçalı QR, matematik için parametrik yedek üretici, Fen Bilimleri'ni açma.

## 10. ETİK VE PİTCH

Etik: Görevler çalışma saatleri dışında (akşam), 5-7 dakika, günde en fazla 1-2. Çocuk işçiliği çağrışımı yok. Negatif skor yok. Damgalama yok: Yol Defteri göçer/mobil tüm öğrenciler için genel bir araç gibi tasarlanır, öğretmen kartında önce güçlü yönler. Ekip ve yapay zekâ hukuk danışmanı değildir.

SÖYLENEBİLİR: "Taşınabilir kayıt fikri dünyada denendi. Özgün olan: öğrenciye özel YZ ile üretilmiş ve çok katmanlı doğrulanmış çalışma + çevrimdışı oynatma + öğretmenler arası imzalı devir + dönüş toparlamayı da kapsayan üç evre + Türkiye bağlamı." "MEB nerede olduğunu izliyor, biz ne öğrendiğini taşıyoruz." "Öğretmen olmadan da çalışır." "Her içerik otomatik doğrulama hattından geçer ve doğrulama oranlarını ölçüyoruz."

SÖYLENEMEZ: "Dünyada/Türkiye'de ilk." "Hiç çözüm yok." "YZ içeriği hatasızdır." "MEB müfredatıyla birebir uyumlu." "MEB ile entegre." "Veri hiçbir yere gitmez." "İmza kimlik doğrular." "Göçü/çocuk işçiliğini önlüyoruz." "Etkisi kanıtlandı." "6.500 çocuk şu anda..."

Zor sorular (kısa cevap yönü): MEB zaten izliyor → farkımız ne öğrendi + sistem dışı çocuk + çevrimdışı. Telefonu yoksa → [VARSAYIM], kâğıt kart/öğretmen cihazı. YZ yanlış üretirse → bölüm 6, B-07 ölçümü, yetişkin onayı opsiyonel. Müfredata uyum → doğrulanmadı, konu haritası MEB kazanım paketiyle beslenebilir, ürün mimarisi buna açık. Veri güvenliği → bölüm 7. Etki ölçümü → devir süresi, ilk hafta uyum, görev tamamlama, dönüş toparlama süresi, pilot yok. Finansman → [EKİP KARARI bekliyor]. Pilot kanalı → İlçe Milli Eğitim Müdürlüğü, Hayata Destek gibi paydaşlar olası, görüşme yapılmadı [VARSAYIM].

## 11. DOĞRULANACAKLAR VE AÇIK RİSKLER

1. Viranşehir duyurusunun tarihi, 6.500'ün güncelliği.
2. Ailelerin telefon/veri erişimi.
3. Proje ve kayıt adlarının çakışması.
4. YZ ürettiği konu haritasının ve soruların müfredata/pedagojiye uygunluğu (B-07 ölçer ama bağımsız pedagojik inceleme yerine geçmez).
5. Türkçe TTS'in hedef cihazlarda (çevrimdışı dahil) çalışması.
6. QR okunabilirliği: en az 2 gerçek telefonla, ekrandan ve kâğıt baskıdan.
7. Hukuki görüş: KVKK, çocuk verisi, yurt dışı aktarım.
8. Canlı sunumda YZ gecikmesi/kesintisi: sunumdan önce gerçek bir kurulum yapıp önbelleği ısıt, yine de canlı üretim serbest. İnternet/YZ kesilirse arayüz dürüstçe söyler.
9. Taşınabilir kayıt konusunda Türkiye'de benzer çalışma olup olmadığı (taramamız sınırlı).

## 12. YAPAY ZEKÂ AJANI DAVRANIŞ KURALLARI

1. Bu belgeye ve `02-SOZLESMELER.md`'ye sadık kal. Sahiplik dışına çıkma (`01-GOREV-DAGILIMI.md`). Çelişki veya eksik bilgi varsa uygulamadan önce kısa soru sor veya itirazını yaz.
2. Kaynak, istatistik, mevzuat uydurma. Emin değilsen "doğrulanmalı" de.
3. Demo senaryosu, hazır öğrenci/içerik, ikinci dil, onaylı banka eklemek YASAK (KR-1, KR-2, KR-3).
4. Çocuğa dönük metinde negatif ifade, damgalama, çocuk emeği çağrışımı kullanma.
5. Her değişiklikte test yaz, `pnpm check` geçmeden bitti deme.
6. Gizlilik ihlali oluşturabilecek her şeyi (serbest metin → sunucu, alias → sunucu, loglama) reddet ve uyar.
7. Yanıtların Türkçe, net, uygulanabilir olsun.
