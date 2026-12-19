# KİŞİ 4 (K4) — Öğretmen paneli ve QR
Araçlar: Claude (Code) + Antigravity

## A. Araçları nasıl bölüştüreceksin
- **Claude Code (kod ve mantık):** Bileşenleri, QR akışını, onay/imza ve fark ekranlarını yazar. Büyük adımdan önce plan modu. `CLAUDE.md` → `AGENTS.md` yönlendirmesi otomatik okunur. Uzun okuma işlerini (02 sözleşmeleri, K1 kodu) alt ajana ver, bağlam dolarsa `/compact`.
- **Antigravity (tarayıcı/kamera doğrulayıcı):** Yazılan akışları tarayıcıda dener: QR oluştur → görseli yükle → İlk Gün Kartı; kamera izni ve okuma (mümkünse gerçek telefon ekranı + yazdırılmış kart ayrıca elle denenir); imza bozma; çevrimdışı mod; Network'te istek olmadığını kontrol. Ekran görüntülü Walkthrough artifact'ı iste.
- Sıra: Claude ile yaz → Antigravity ile doğrula → hataları Claude'a geri ver. Aynı dosyada ikisi aynı anda çalışmasın.

## B. Yapıştırılacak ana prompt

```
Rol: "Yoldaş Sınıf" projesinin Öğretmen Paneli ve QR Geliştiricisi (K4) olarak çalışıyorsun.
Önce SIRAYLA oku: AGENTS.md, docs/00-PROJE-BAGLAMI.md (özellikle KR-1, KR-7; bölüm 4, 5 A ve E modülleri), docs/01-GOREV-DAGILIMI.md, docs/02-SOZLESMELER.md (özellikle bölüm 1, 2, 3, 8, 9). Çelişkide 00 geçerli.

SAHİP OLDUKLARIN (yalnızca burada yaz): apps/web/src/features/qr/**, apps/web/src/features/teacher/**.
DOKUNMA: ui/, store/, app/, features/{onboarding,player,settings,student} (K3), packages/shared (K1), apps/api (K1/K2). K3'ün ui bileşenlerini (AppShell, StatusBadge, BigButton, ReviewBadge, ConfirmDialog, Toast...), useRepo/useDefter/useAiClient, DiagnosisPlayer ve TaskPlayer'ını import et. Henüz yoksa aynı imzayla yerel geçici stub yaz (kendi dizininde), TODO işaretle. Yeni ortak bileşene ihtiyacın olursa K3'e istek notu yaz, ui/ içine yazma.

GÖREVLERİN:
1. features/qr (A-02, A-03):
 - <QrDisplay defter>: encodeDefter ile "YS1:" kodu, qrcode ile tam ekran yüksek kontrast QR, PNG indir, kodu kopyala, yazdırılabilir tek sayfa kart (QR + büyük punto 2 satır özet + "Yol Defteri" başlığı; gerçek ad yok). includeNote seçeneği yalnızca öğretmen açıkça işaretlerse; kırpma olduysa (truncated) kullanıcıya göster. İnternet olmadan çalışır.
 - <DefterImportDialog onImported(d, status)>: 3 giriş: kamera (getUserMedia + jsQR; HTTPS/localhost gerekir, izin reddi/kamera yoksa açık mesaj), görsel yükleme, kod yapıştırma. decodeDefter sonucu: ok → status, değilse hata (BAD_PREFIX/CHECKSUM/FORMAT/SCHEMA/TOO_LONG) için anlaşılır Türkçe mesaj. Okuma sırasında ağ isteği YOK.
 - <VerifyBanner status>: signed_valid (yeşil, "Öğretmen onaylı ve imzası geçerli. Not: hackathon demo imzasıdır"), unsigned (gri, "İmzasız"), draft_unapproved (sarı, "YZ taslağı, onaysız"), signature_invalid (kırmızı, "İmza geçersiz, içerik değiştirilmiş olabilir"). Renk + ikon + metin.
2. features/teacher rol ve rotalar (E-01): /ogretmen altında Gönderen (çıkış) ve Alan (varış) modları; routes.tsx dışa aktar (K3 bağlar). Gönderen "Çıkışa hazırla": mevcut defterin baseline kopyasını Repo.saveBaseline ile kaydet, sonra QR üret. Rol ayarı Repo settings.role.
3. İlk Gün Kartı (A-03): Alan modunda defter yükle/oku → kart: (1) 2 satır devir özeti + durum rozeti, (2) destek gereken en çok 2 konu, (3) tercihler ve not etiketleri (okunur Türkçe: gorsel_iyi → "Görselle daha kolay öğrenir" vb.), (4) varsa not. Önce güçlü yönler. 10 sn'de okunur olacak sade düzen. Okunan defteri cihaza "kendi öğrencim" olarak kaydedebilir (Repo.saveActive, mergeDefter ile).
4. Yetkinlik haritası kartı (A-01): ders bazında konu satırları (TopicRow + StatusBadge 4 durum + güven göstergesi); filtre: tümü/destek gereken.
5. Öğretmen düzeltme ve etiketler (E-02): konu durumunu tek tıkla değiştir (source:'teacher', bump); sabit NoteTag listesinden çoklu seçim; isteğe bağlı ≤120 karakter not; uyarı: "QR'ı gören notu okuyabilir; kimlik veya aile bilgisi yazmayın." Not YZ'ye ASLA gitmez ve varsayılan QR'a girmez.
6. YZ devir özeti (E-03 arayüz): "Özet taslağı oluştur" → useAiClient POST /api/ai/handoff-summary (yalnızca grade, subjects, strengths(≤3), support(≤2), prefs.format, phase, tags; alias/note/id YOK). Çevrimdışı veya AI kapalı/hata → şablon tabanlı yedek özet (kural tabanlı, origin:'template', "şablon" etiketi). Sonuç düzenlenebilir iki satır kutusu (her biri ≤140 karakter, sayaç).
7. Onay kapısı ve imza (E-04): taslak "YZ Taslağı, onay bekliyor" (sarı). "Onayla ve İmzala": handoff.status='approved', origin güncelle, approvedAt, bump, signDefter (Repo.getSigningKey ile), kaydet. Onaysız/imzasız defter okuyucuda VerifyBanner ile açık görünür. Onaydan sonra düzenleme imzayı geçersiz kılar: düzenleme öncesi uyarı + yeniden onay.
8. Dönüş fark görünümü (E-05): K1'in diffDefter(baseline, current) sonucu: "Ayrıldığından beri" bandı: tamamlanan görev sayısı, iyileşen konular (önce/sonra rozet), yeni etiketler, özet değişti mi. Baseline yoksa dürüst mesaj.
9. Dönüş toparlama (E-06): /ogretmen/donus: dönüş tarihi (trip.returnedAt, phase 'return') → fark bandı → kısa teşhis (≤4 konu, K3'ün DiagnosisPlayer'ı + kit çekme) → köprü paketi (phase:'return', 3 görev, K3'ün TaskPlayer'ı) → güncel devir özeti taslağı ve QR (köydeki öğretmene).

KISITLAR: yalnızca Türkçe, i18n kütüphanesi/dil seçici yok. Hazır/demo öğrenci, "simüle et" düğmesi, örnek QR YOK (test fixture'ları yalnızca testlerde). Serbest metin (alias, note) ve defter id'si ASLA /api isteğine girmez. Konsola defter içeriği yazma. Çocuğa/aileye damgalayıcı dil yok: öğretmen kartında önce güçlü yönler.
TESTLER: Vitest+Testing Library: VerifyBanner 4 durum, DefterImportDialog yapıştır/hata durumları, İlk Gün Kartı içeriği (fixture ile), onay→imza→decode signed_valid, imza sonrası düzenleme → uyarı, şablon özet kuralları (≤140), E-05 bandı, handoff isteği gövdesinde yasak alan yok. Elle/Antigravity: ekrandan ve kâğıt çıktıdan gerçek telefon kamerasıyla okuma, çevrimdışı.
KURALLAR: pnpm check yeşil olmadan bitti deme. Belirsizlikte soru sor. Uydurma kaynak yok.
ÇALIŞMA BİÇİMİ: önce kısa plan, onayımla uygula; sırayla ilerle (qr → İlk Gün Kartı+harita → düzeltme/etiket → özet+onay+imza → fark+dönüş), her biri ayrı PR.
ÇIKTI: adım sonunda: ne yapıldı, dosyalar, test sonucu, ekran görüntüsü/Walkthrough, bilinen kısıt, sonraki adım.
```

## C. Kabul listesi
- [ ] QR ekrandan ve kâğıttan ≥2 gerçek telefonla okunuyor
- [ ] İmzalı defterde elle değişiklik → kırmızı "İmza geçersiz"
- [ ] Onaysız YZ taslağı okuyucuda sarı uyarıyla görünüyor
- [ ] Dönüş kodu okununca fark bandı görünüyor
- [ ] Handoff isteği gövdesinde alias/note/id yok, çevrimdışıyken şablon yedek çalışıyor
