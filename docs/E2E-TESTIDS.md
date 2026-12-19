# E2E `data-testid` listesi (K1 ↔ K3, K4)

Bu liste, tam çevrimdışı + QR + imza e2e senaryolarının (`e2e/`, K1) arayüze bağlanacağı sabit kancalardır. Kurallar:

- Ad biçimi: İngilizce, `kebab-case`, `alan-öğe[-eylem]` (K3'ün mevcut adlarıyla aynı biçim). Dizinli öğelerde son ek: `grade-4`, `task-option-0`.
- Bir ad bir kez kullanılır (ekranda aynı anda tek öğe). Ad değiştirmek **K1'e haber vermeyi** gerektirir, çünkü e2e kırılır.
- `data-testid` yalnızca test kancasıdır: görünen metin, stil veya analitik için kullanılmaz.
- Durum taşıyan öğelerde durum ayrıca `data-status` özniteliğinde verilir (ör. `VerifyBanner`).

Durum sütunu: **var** = `main`'de mevcut, **eklenecek** = sahibi ekleyecek (ilk PR'larında).

## 1. Kabuk ve ortak (K3: `ui/`)

| testid | Öğe | Durum |
|---|---|---|
| `online-badge` | Çevrimiçi/çevrimdışı rozeti | var |
| `offline-banner` | Çevrimdışı bandı | var |
| `ai-mode-badge` | YZ: canlı/test/kapalı rozeti | var |
| `confirm-dialog-ok` / `confirm-dialog-cancel` | Onay penceresi düğmeleri | var |
| `nav-student` / `nav-teacher` | TopNav sekmeleri (Öğrenci / Öğretmen) | eklenecek |

## 2. Kurulum (K3: `features/onboarding/`)

| testid | Öğe | Durum |
|---|---|---|
| `onboarding-start` | Başla düğmesi (boş uygulama ilk ekranı) | var |
| `consent-checkbox`, `ai-enable-checkbox`, `consent-continue` | Rıza ekranı | var |
| `alias-input`, `alias-continue` | Rumuz | var |
| `grade-1` … `grade-8`, `grade-continue` | Sınıf | var |
| `subject-matematik`, `subject-turkce`, `subjects-continue` | Ders | var |
| `prefs-finish` | Tercihler ve kurulumu bitir | var |

## 3. Öğrenci: teşhis ve görev (K3: `features/student/`, `features/player/`)

| testid | Öğe | Durum |
|---|---|---|
| `home-start-diagnosis` | Ana ekran teşhis kısayolu | eklenecek |
| `home-start-task` | Ana ekran "Göreve başla" | eklenecek |
| `generate-kit-button` | Teşhis kiti hazırla (çevrimiçi) | var |
| `diagnosis-player`, `diagnosis-stem`, `diagnosis-option-0..2`, `diagnosis-listen`, `diagnosis-complete` | Teşhis oynatıcı | var |
| `prepare-pack-button` | Görev paketi hazırla (çevrimiçi) | var |
| `task-player`, `task-step-text`, `task-next-step`, `task-check-stem`, `task-option-0..2`, `task-listen`, `task-flag-button`, `task-complete` | Görev oynatıcı | var |
| `return-start-button`, `return-confirm-button` | Dönüş başlat | var |

## 4. Ayarlar ve veri (K3: `features/settings/`)

| testid | Öğe | Durum |
|---|---|---|
| `toggle-consent`, `toggle-ai` | Rıza ve YZ anahtarları | var |
| `settings-export-qr` | Yedek QR göster | var |
| `settings-import-qr` | Yedekten geri yükle | var |
| `clear-all-button` | Cihazdaki veriyi sil (ardından `confirm-dialog-ok`) | var |

## 5. QR (K4: `features/qr/`)

| testid | Öğe | Durum |
|---|---|---|
| `qr-display` | `QrDisplay` kök öğesi | eklenecek |
| `qr-image` | QR görseli (`img`) | eklenecek |
| `qr-code-text` | `ILM1:` kod metni (okunabilir, kopyalanan metin) | eklenecek |
| `qr-fullscreen`, `qr-download`, `qr-copy`, `qr-print` | QR eylemleri | eklenecek |
| `qr-import-dialog` | `DefterImportDialog` kök öğesi | eklenecek |
| `qr-import-tab-camera`, `qr-import-tab-image`, `qr-import-tab-paste` | Giriş yolu sekmeleri | eklenecek |
| `qr-import-file` | Görsel yükleme `input[type=file]` | eklenecek |
| `qr-import-paste` | Kod yapıştırma `textarea` | eklenecek |
| `qr-import-submit` | Kodu oku düğmesi | eklenecek |
| `qr-import-error` | Bozuk kod hata metni (`data-error` = `BAD_CHECKSUM` vb.) | eklenecek |
| `verify-banner` | Doğrulama bandı, `data-status` = `signed_valid` \| `unsigned` \| `draft_unapproved` \| `signature_invalid` | eklenecek (`data-status` var) |
| `verify-post-sign-progress` | "Onaydan sonra yeni görev" notu (`hasPostSignProgress`) | eklenecek |

## 6. Öğretmen (K4: `features/teacher/`)

| testid | Öğe | Durum |
|---|---|---|
| `teacher-role-sender`, `teacher-role-receiver` | Rol seçici (E-01) | eklenecek |
| `sender-save-baseline` | "Durumu kaydet ve QR'ı oluştur" | eklenecek |
| `handoff-generate` | YZ devir özeti taslağı iste (E-03) | eklenecek |
| `handoff-line-1`, `handoff-line-2` | Düzenlenebilir özet satırları | eklenecek |
| `handoff-approve-sign` | "Onayla ve İmzala" (E-04) | eklenecek |
| `handoff-status` | Taslak/onaylı rozeti, `data-status` = `draft` \| `approved` | eklenecek |
| `first-day-card` | İlk Gün Kartı kökü (A-03) | eklenecek |
| `receiver-save` | Okunan defteri kaydet | eklenecek |
| `diff-band` | Dönüş fark bandı (E-05) | eklenecek |
| `topic-state-<topicId>` | Konu durumu düzeltme (E-02), `data-state` | eklenecek |

## 7. Bağlanacak e2e senaryoları (K1, arayüz PR'larından sonra)

1. **Çevrimdışı oynatma:** kurulum (`onboarding-*`) → `generate-kit-button` (mock) → `context.setOffline(true)` → sayfa yenile → `diagnosis-*` ile kit çöz → `prepare-pack-button` öncesi çevrimiçi → çevrimdışı `task-*` → sonuç ana ekranda.
2. **QR döngüsü:** `settings-export-qr` → `qr-code-text` oku → `clear-all-button` + `confirm-dialog-ok` → `settings-import-qr` → `qr-import-paste` + `qr-import-submit` → defter aynen geri gelir.
3. **İmza:** öğretmen `handoff-approve-sign` → kod → bir karakter boz → `verify-banner[data-status=signature_invalid]`; öğrenci görev yapar → `signed_valid` + `verify-post-sign-progress`.
4. **Bozuk QR:** CRC bozulmuş kod → `qr-import-error[data-error=BAD_CHECKSUM]`.
5. **Ağ izleme:** YZ kapalıyken `/api` isteği yok; açıkken istek gövdelerinde `alias`, `note`, defter `id` yok.
