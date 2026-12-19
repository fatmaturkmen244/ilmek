# SUNUM KONTROL LİSTESİ (M5)

Kaynak: `docs/00-PROJE-BAGLAMI.md` bölüm 10-11. Çelişkide 00 geçerlidir. Bu liste sunum günü ve öncesindeki provada işaretlenir.

## 1. Sunumdan 1 gün önce: teknik hazırlık

- [ ] `main` üzerinde `pnpm install && pnpm check` temiz makinede yeşil; `pnpm e2e` yeşil.
- [ ] Üretim kurulumu: `pnpm start` (veya Docker) ile tek adreste API + PWA açılıyor; `/api/health` `aiMode: "live"` dönüyor (**mock değil**, KR-3; mock yalnızca test içindir).
- [ ] YZ anahtarı sunucunun ortam değişkeninde, repoda/ekranda/slaytta görünmüyor.
- [ ] `ENABLED_SUBJECTS=matematik,turkce` (Fen, B-07 raporu yeterli değilse kapalı).
- [ ] Önbelleği ısıt: sunumda kullanılacak sınıf+ders için bir kez gerçek kurulum yapıp konu haritasını ürettir (00 §11.8). Hazır öğrenci kaydı **bırakma**: cihaz verisini sonra sil (KR-1).
- [ ] B-07 kalite raporu (`docs/AI-KALITE-RAPORU.md`) güncel; doğrulama geçme oranı rakamları rapordan alınacak, uydurulmayacak.

## 2. Canlı kurulum provası (en az 1 kez, sunum cihazlarıyla)

Uygulama **boş açılır**; her şey canlı kurulur (KR-1). Süre tut.

- [ ] Öğrenci cihazında: rumuz (gerçek ad değil), sınıf, ders, 3 tercih sorusu, rıza ekranı.
- [ ] Konu haritası gelir; "YZ ürettiği konu listesi, MEB kazanımlarıyla uyumu doğrulanmamıştır" notu görünür.
- [ ] Teşhis kiti üretilir ve iner; **interneti kapat**, kit çevrimdışı çözülür (≤3 dk hedef).
- [ ] İnternet açıkken görev paketi hazırlanır; **interneti kapat**, bir görev oynanır, defter güncellenir.
- [ ] Gönderen öğretmen: YZ devir özeti taslağı (sarı rozet) → düzelt → "Onayla ve İmzala" (yeşil).
- [ ] QR tam ekran gösterilir.
- [ ] Alan öğretmen: QR okunur, İlk Gün Kartı ve doğrulama bandı (`signed_valid`) görünür.
- [ ] Öğrenci imzadan sonra görev yaparsa bant "öğretmen onaylı + sonrasında yeni görev" der.
- [ ] Dönüş: fark bandı (tamamlanan görev, iyileşen konular) görünür.
- [ ] Ayarlar → "Cihazdaki veriyi sil" → yedek koddan geri yükleme çalışır.
- [ ] Provanın sonunda tüm cihazlarda veriyi sil (sunuma hazır öğrenci kalmasın).

## 3. QR okunabilirlik testi (00 §11.6)

En az **2 farklı gerçek telefonla**, her biri için:

| Test | Telefon 1 | Telefon 2 |
|---|---|---|
| Ekrandan okuma (tam ekran QR, parlaklık yüksek) | [ ] | [ ] |
| Kâğıt baskıdan okuma (yazdırılabilir kart) | [ ] | [ ] |
| Tipik dolu defter (≈12 konu, 8 görev), kod ≤900 karakter | [ ] | [ ] |
| Kod yapıştırma yedeği (kamera çalışmazsa) | [ ] | [ ] |
| Okuma sırasında ağ isteği yok (DevTools/uçak modu) | [ ] | [ ] |

Okunamayan durum varsa not al: telefon modeli, ışık, mesafe, kod uzunluğu.

## 4. Gizlilik gösterimi (K-06, 00 §7)

- [ ] YZ kapalıyken DevTools Network'te `/api` isteği yok.
- [ ] YZ açıkken istek gövdesinde rumuz, not, defter id, tarih, rota yok; yalnızca sınıf, ders, konu başlığı/durumu, tercih, evre.
- [ ] Sunucu logunda yalnızca yöntem/yol/durum/süre var, gövde yok.
- [ ] Veri akış tablosu (00 §7) slaytta.

## 5. Kesinti planı (00 §11.8)

- [ ] İnternet veya YZ kesilirse arayüz bunu **dürüstçe** söyler (sahte içerik yok, KR-3). Sunucu bunu söyler, biz de söyleriz: "YZ şu an yanıt vermiyor; cihazda inmiş paket çevrimdışı oynanıyor."
- [ ] Cihazda önceden inmiş kit/paket ile çevrimdışı akış gösterilebilir (canlı kurulumun parçası olarak, hazır veri değil).
- [ ] Yedek: telefon hotspot'u.

## 6. SÖYLENEBİLİR (00 §10)

- "Taşınabilir kayıt fikri dünyada denendi. Özgün olan: öğrenciye özel YZ ile üretilmiş ve çok katmanlı doğrulanmış çalışma + çevrimdışı oynatma + öğretmenler arası imzalı devir + dönüş toparlamayı da kapsayan üç evre + Türkiye bağlamı."
- "MEB nerede olduğunu izliyor, biz ne öğrendiğini taşıyoruz."
- "Öğretmen olmadan da çalışır."
- "Her içerik otomatik doğrulama hattından geçer ve doğrulama oranlarını ölçüyoruz."

## 7. SÖYLENEMEZ (00 §10) — slayt ve konuşmada tara

- [ ] "Dünyada/Türkiye'de ilk."
- [ ] "Hiç çözüm yok." (yerine: "taramamızda üçünü birlikte çözen örnek bulamadık")
- [ ] "YZ içeriği hatasızdır."
- [ ] "MEB müfredatıyla birebir uyumlu." / "MEB ile entegre."
- [ ] "Veri hiçbir yere gitmez." (yerine: "kimliksiz, sınırlı veri içerik üretmek için geçici işlenir")
- [ ] "İmza kimlik doğrular." (yerine: "imza yalnızca onaylı devir bloğunun sonradan değişmediğini gösterir")
- [ ] "Göçü/çocuk işçiliğini önlüyoruz."
- [ ] "Etkisi kanıtlandı."
- [ ] "6.500 çocuk şu anda..." (Viranşehir verisi [ESKİ]; 26.920 ile STK tahmini aynı şeyi ölçmeyebilir: "farklı tahminler var")
- [ ] "Öğrenme Pasaportu" / "Learning Passport" adı.

## 8. Zor sorulara kısa cevap yönü (00 §10)

| Soru | Yön |
|---|---|
| MEB zaten izliyor | Fark: ne öğrendiği + sistem dışı çocuk + çevrimdışı. |
| Telefonu yoksa | [VARSAYIM] Kâğıt kart / öğretmen cihazı. |
| YZ yanlış üretirse | 00 §6 doğrulama hattı, B-07 ölçümü, yetişkin onayı opsiyonel, saha öncesi bağımsız pedagojik inceleme. |
| Müfredata uyum | Doğrulanmadı; konu haritası MEB kazanım paketiyle beslenebilir, mimari açık. |
| Veri güvenliği | 00 §7 tablo; sunucu kişisel veri saklamaz, payload loglamaz. |
| Etki ölçümü | Devir süresi, ilk hafta uyum, görev tamamlama, dönüş toparlama süresi; pilot yok. |
| Finansman | [EKİP KARARI bekliyor]. |
| Pilot kanalı | İlçe MEM, Hayata Destek gibi paydaşlar olası; görüşme yapılmadı [VARSAYIM]. |

## 9. Bilinen kısıtlar (dürüstçe söylenecek, 00 §11)

1. Viranşehir duyurusunun tarihi ve 6.500'ün güncelliği doğrulanmadı.
2. Ailelerin telefon/veri erişimi bilinmiyor.
3. Proje ve kayıt adlarının (İlmek, Yol Defteri, `ILM1:`) çakışması kontrol edilmedi.
4. YZ konu haritası ve soruların müfredat/pedagoji uygunluğu bağımsız incelenmedi (B-07 ölçer, yerine geçmez).
5. Türkçe TTS'in hedef cihazlarda (çevrimdışı dahil) çalışması cihaza bağlı.
6. QR okunabilirliği yalnızca §3'teki telefonlarla denendi.
7. Hukuki görüş alınmadı: KVKK, çocuk verisi, yurt dışı YZ aktarımı.
8. Canlı YZ gecikme/kesinti riski (§5).
9. Türkiye'de benzer taşınabilir kayıt çalışması taraması sınırlı.
10. Teknik: imza kimlik doğrulamaz; konu/görev ilerlemesi imza kapsamı dışındadır (yalnızca devir bloğu imzalı). Hız sınırı tek sunucu süreci içindir. Docker imajı CI'da derlenmiyor.

## 10. Etik kontrol (00 §10)

- [ ] Görev önerileri akşam, 5-7 dakika, günde en fazla 1-2.
- [ ] Ekranlarda negatif skor, damgalayıcı ifade, çocuk emeği çağrışımı yok.
- [ ] Öğretmen kartında önce güçlü yönler.
- [ ] Slaytlarda gerçek çocuk verisi/fotoğrafı yok.
