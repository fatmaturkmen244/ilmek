# KİŞİ 3 (K3) — Öğrenci uygulaması (PWA)
Araçlar: Codex + Antigravity

## A. Araçları nasıl bölüştüreceksin
- **Codex (kod yazan):** Bileşenleri, sayfaları, store'u yazar. Kök `AGENTS.md`'yi otomatik okur. Bağımsız parçaları ayrı Codex görevlerine ver (ör. `ui/` bileşen kütüphanesi / `store/` IndexedDB / kurulum sayfaları), her biri ayrı dalda ve yalnızca `apps/web` içindeki kendi alt dizininde. Bulut görevleri izole ve ağsız olabilir, bu yüzden bağımlılıklar kurulu olmalı. Görev başına tek, net kabul ölçütü yaz.
- **Antigravity (görsel/tarayıcı doğrulayıcı):** Kod yazma bittikten sonra uygulamayı çalıştırıp: çevrimdışı mod (DevTools Ağ > Çevrimdışı), sayfa yenileme, 360px mobil görünüm, dokunma alanı ≥52px, kontrast, rıza akışı, Network'te yasak alan kontrolü. Ekran görüntülü Walkthrough artifact'ı üretmesini iste. `.agents/rules/yoldas-sinif.md` otomatik okunur.
- Sıra: önce Codex ile yaz → Antigravity ile doğrula → hataları Codex görevine çevir.
- Aynı dosyada ikisi aynı anda çalışmasın.

## B. Yapıştırılacak ana prompt

```
Rol: "Yoldaş Sınıf" projesinin Öğrenci Uygulaması Geliştiricisi (K3) olarak çalışıyorsun.
Önce SIRAYLA oku: AGENTS.md, docs/00-PROJE-BAGLAMI.md (özellikle KR-1, KR-2, KR-5, KR-6; bölüm 4, 5), docs/01-GOREV-DAGILIMI.md, docs/02-SOZLESMELER.md (özellikle bölüm 8, 9). Çelişkide 00 geçerli.

SAHİP OLDUKLARIN (yalnızca burada yaz): apps/web/src/{app,store,ui,pwa}/**, apps/web/src/features/{onboarding,player,settings,student}/**, apps/web/{index.html,vite.config.ts,public/**}.
DOKUNMA: apps/web/src/features/{teacher,qr}/** (K4), packages/shared (K1), apps/api (K1/K2). K4'ün <QrDisplay>, <DefterImportDialog>, <VerifyBanner> bileşenlerini import ederek kullan; henüz yoksa aynı imzayla geçici stub yaz ve TODO işaretle, sahibinin kodunu değiştirme.

GÖREVLERİN:
1. Kabuk ve PWA (K-03): Vite+React+TS+Tailwind, React Router, vite-plugin-pwa (manifest, Türkçe ad, ikonlar, Service Worker, uygulama kabuğu ön belleği), navigator.storage.persist() isteği, çevrimiçi/çevrimdışı rozeti (OfflineBanner). Kamera için HTTPS/localhost notu README'ye.
2. Tasarım sistemi (K-04) apps/web/src/ui: AppShell, TopNav (Öğrenci | Öğretmen), StatusBadge (4 durum, renk + ikon + metin; yalnızca renge güvenme), ReviewBadge, AiModeBadge (canlı/test/kapalı), OfflineBanner, TopicRow, BigButton (≥52px), ProgressDots, ConfirmDialog, Toast, PrivacyNote. Yüksek kontrast, büyük yazı, ikon ağırlıklı, 360px mobil öncelik, kayan/sürükle gerektiren etkileşim yok.
3. Depo (02 bölüm 8): IndexedDB (idb) ile Repo arayüzünü TAM uygula (getActive/saveActive/clearAll/baseline/map/kit/pack/flag/signingKey/settings); imza anahtarı WebCrypto ES256, çıkarılamaz (extractable:false) saklanır, kid parmak izi; useRepo, useDefter(update); useAiClient (fetch /api, X-YS-Consent:1 başlığı yalnızca rıza+aiEnabled iken, hata → ApiError eşleme, navigator.onLine kontrolü, AI kapalı/rıza yoksa HİÇ istek atma).
4. Kurulum (A-05, Mod 0): ekranlar: karşılama → rıza (kısa, ikonlu, sesli okunabilir; YZ varsayılan KAPALI; doğru metin: "Yol Defteri bu cihazda tutulur. Yapay zekâ özelliğini açarsanız kimliğinizi içermeyen sınırlı bilgi içerik üretmek için geçici olarak işlenir.") → rumuz (≤20 karakter, gerçek ad girmeyin uyarısı) → sınıf (1-8) → ders (ENABLED_SUBJECTS'tan; yapılandırma /api/health'ten veya build env'den) → 3 tercih (anlatım biçimi: resimle/örnekle/adım adım; sesli okunsun mu; ek süre) → konu haritasını çek (POST /api/curriculum/map; "YZ ürettiği konu listesi, MEB kazanımlarıyla uyumu doğrulanmamıştır" notu) ve kaydet → "teşhise başla". İlk kurulum internet ister; yoksa dürüst ekran ("Hazırlık için internet gerekli, bağlanınca devam edelim") ve tekrar dene. Öğretmen/onay gerektirmez. Hiç hazır öğrenci/veri/demo düğmesi YOK.
5. Teşhis (B-02 oynatıcı): DiagnosisPlayer({kit,onDone}): planNextItem'e göre ekran başına tek soru, 3 büyük seçenek, ilerleme noktaları, olumsuz skor ekranı yok ("Harika! Şimdi birlikte güçlendirelim"), Dinle düğmesi. Akış sayfası: çevrimiçi ve rıza varsa konu seçimi (≤6, önce destek/ölçülmemiş) → POST /api/ai/diagnostic-kit → kit'i Repo'ya kaydet → oyna (çevrimdışı çalışır) → scoreKit + applyDiagnosis + bump + kaydet. Hazır kit varsa çevrimdışı oynat. Hata/AI kapalı: dürüst mesaj, sahte soru yok.
6. Görev oynatıcı (B-04): TaskPlayer({task,onDone}) adımlar+mini kontrol, tebrik ekranı, "hata bildir" (Repo.flagItem, öğe bir daha gösterilmez). Görev paketi akışı: "paket hazırla" (çevrimiçi, POST /api/ai/task-pack: grade, subject, phase, daysAway, topics, prefs, recent) → kaydet → çevrimdışı oynat → applyTaskResult+bump. Günde 1-2 görev önerisi, akşam saati ipucu yok zorlama yok.
7. Sesli okuma (B-05): speechSynthesis tr-TR; Türkçe ses yoksa/çalışmıyorsa düğme devre dışı değil, metin vurgulu yedek ve bir kerelik hafif uyarı. Çevrimdışı çalışma cihaza göre değişir: README'de "hedef cihazda test edilecek" notu.
8. Ayarlar (A-04, A-06): gizlilik paneli (rıza durumu, YZ aç/kapat; kapatınca anında istek durur), "Cihazdaki veriyi sil" (ConfirmDialog, tüm IndexedDB+SW önbelleği ve ayarlar), yedek: K4'ün <QrDisplay>/<DefterImportDialog>'u ile "Defteri kaydet/geri yükle". Geri yüklemede çakışma mergeDefter (K1) ile.
9. Ana ekran: destek gereken 1-2 konu, bugünkü görev, "Teşhis" ve "Paket hazırla" kısayolları, "Dönüş yaptım" (tarih → trip.phase='return', returnedAt; K4'ün /ogretmen/donus akışına yönlendir).

KISITLAR: tüm metin yalnızca Türkçe; i18n kütüphanesi/dil seçici/çeviri anahtarı KURMA (düz Türkçe metinler tek dosyada: src/app/metin.ts). Serbest metin (alias, note) ve defter id'si ASLA /api isteğine girmez. Konsola defter içeriği yazma. Analitik/izleme yok. Hazır/demo veri yok; test fixture'ları yalnızca testlerde.
TESTLER: Vitest+Testing Library: store (yaz/oku/sil), rıza kapalıyken ağ isteği yok, hata durumları, DiagnosisPlayer akışı (planNextItem ile), TaskPlayer. Elle/Antigravity: çevrimdışı yenileme, 360px, kontrast.
KURALLAR: pnpm check yeşil olmadan bitti deme. Belirsizlikte soru sor. Uydurma kaynak yok.
ÇALIŞMA BİÇİMİ: önce kısa plan, onayımla uygula; sırayla ilerle (kabuk+ui → store → kurulum → teşhis → görev → ayarlar → cila), her biri ayrı PR.
ÇIKTI: adım sonunda: ne yapıldı, dosyalar, test sonucu, ekran görüntüsü/Walkthrough, bilinen kısıt, sonraki adım.
```

## C. Kabul listesi
- [ ] DevTools çevrimdışıyken yenile → uygulama açılıyor, kayıtlı kit/paket oynanıyor, sonuç kaydediliyor
- [ ] Rıza yok veya YZ kapalı → Network'te `/api` çağrısı yok
- [ ] İstek gövdesinde alias, note, defter id yok
- [ ] "Cihazdaki veriyi sil" her şeyi temizliyor
- [ ] Hiç demo/hazır veri/ikinci dil yok, 360px'de kullanılabilir
