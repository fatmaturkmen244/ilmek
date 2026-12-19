# İlmek — 4 Kişilik Görev Listesi (Checklist)

## Başlama Sırası
- **0. Dakika:** `@fatmaturkmen244-spec` (FE-1) ve `@nazlikaraagac` (BE-1) ilk 20 dakikada temel iskeleti pushlar.
- **20. Dakika:** `@Melikeee-hub` (FE-2) ve `@duyareminezehra` (BE-2) `git pull` alır; 4 kişi paralel kodlar.
- **Ortak Kural:** Kimse kendi klasörü dışındaki dosyalara dokunmaz. Veritabanı ve login ekranı yapılmaz.

---

## 1) `@fatmaturkmen244-spec` — FE-1 (Ortak Altyapı + Çocuk PWA + Entegrasyon)
**Klasörler:** `frontend/src/shared/`, `frontend/src/student/`, `frontend/src/App.tsx`

### Adım 1 (İlk 20 dk — Pushla):
- [ ] React + Vite + TypeScript + Tailwind kurulumunu ve PWA dosyalarını (`manifest.webmanifest`, `sw.js`) oluştur.
- [ ] `src/shared/types/passport.ts` — `LearningPassportV1` ve API tiplerini yaz.
- [ ] `src/shared/utils/qrCodec.ts` — Çevrimdışı `ILMEK1:` QR encode/decode (`lz-string`), 1800 karakter sınırı ve FNV-1a checksum yaz.
- [ ] `src/shared/db/localPassportDb.ts` — `IndexedDB` (Dexie) ile pasaport ve çevrimdışı mikro görev deposunu yaz.
- [ ] `src/shared/api/client.ts` — Backend kapalıysa/offline'sa otomatik yerel fallback dönen API istemcisini yaz.
- [ ] `src/shared/data/elifStages.ts` — Elif'in 4 aşamalı test verisi, 5 teşhis sorusu ve 3 hazır çevrimdışı mikro görevi yaz.
- [ ] `src/shared/components/` — `TopNav`, `StatusBadge`, `AiApprovalBadge`, `OfflineBanner`, `PassportSummaryCard`.
- [ ] Pushla ve `@Melikeee-hub`'a haber ver.

### Adım 2 (Çocuk PWA Ekranları):
- [ ] `StudentHome.tsx` — Elif karşılama ekranı, dil/ses seçici (`TR / KU / AR`), çevrimdışı görev listesi ve "Yeni Paket İndir".
- [ ] `DiagnosticFlow.tsx` — 5 soruluk görsel/sesli hızlı teşhis (negatif skor yok, yapıcı geri bildirim).
- [ ] `MicroTaskPlayer.tsx` — 5–10 dk adım adım çevrimdışı görev oynatıcı + "Sesli Dinle" + pasaport/QR güncelleme.
- [ ] `StudentQrModal.tsx` & `PrivacySettingsModal.tsx` — Tam ekran QR + "Veri yalnızca bu cihazda" + veriyi silme (KVKK).

**Bitti Şartı:** Offline modda Elif 5 soruluk teşhis + 1 mikro görevi çözüp güncellenmiş QR'ını gösterebilmeli.

---

## 2) `@Melikeee-hub` — FE-2 (Öğretmen Estafet Panosu & QR)
**Klasör:** `frontend/src/teacher/`

- [ ] `@fatmaturkmen244-spec` `src/shared/`'ı pushlayınca `git pull` al.
- [ ] `TeacherDashboard.tsx` — Öğretmen rol seçici (*Ayşe Öğretmen — Viranşehir* ↔ *Mehmet Öğretmen — Manisa*), "QR Tara" / "QR Üret" butonları ve Elif'in İlk Gün Özeti kartı.
- [ ] `CompetencyEditor.tsx` — Matematik/Türkçe yetkinlik haritası; öğretmen her konuyu tek tıkla düzeltebilsin.
- [ ] `QrScannerModal.tsx` — Çevrimdışı kamera QR okuyucu + **2 yedek** (`ILMEK1:...` yapıştır/görsel yükle + "Elif QR Simüle Et").
- [ ] `HandoffPanel.tsx` — Öğretmen notu (maks 200 krk), "2 Satırlık Devir Özeti Oluştur (YZ)", *"Yapay Zekâ Taslağı"* düzenleme + **"Onayla ve Pasaporta Mühürle"** + **"Göç Öncesi Çevrimdışı Görev Paketi Hazırla"**.
- [ ] `QrGeneratorModal.tsx` — Güncel pasaport QR'ı, karakter sayacı (`.../1800`), PNG indir, kodu kopyala, öğrenci cihazına aktar.
- [ ] `ReturnDiffCard.tsx` — Viranşehir dönüşünde **"Göç Döneminde Kazanılanlar"** fark kartı.

**Bitti Şartı:** İnternetsiz QR üret → kodu kopyala → QR Tara ile oku → Elif'in profili, onaylı 2 satırlık özet ve dönüş fark kartı açılmalı.

---

## 3) `@nazlikaraagac` — BE-1 (Çekirdek Stateless API, Müfredat Grafı & Seed)
**Klasörler:** `backend/main.py`, `backend/app/core/`, `backend/app/routes/`, `backend/tests/`

### Adım 1 (İlk 20 dk — Pushla):
- [ ] FastAPI proje iskeleti ve `requirements.txt` (veritabanı yok!).
- [ ] `app/core/schemas.py` — Sözleşmedeki tüm `camelCase` Pydantic v2 modelleri.
- [ ] `app/core/ai_interface.py` — BE-2'nin dolduracağı `AiEngineInterface` arayüzü + geçici stub.
- [ ] Pushla ve `@duyareminezehra`'ya haber ver.

### Adım 2:
- [ ] `app/core/curriculum_graph.py` — 3. sınıf Matematik (5 konu) & Türkçe (5 konu) önkoşul grafı + `prioritize_gaps` algoritması.
- [ ] `app/core/passport_protocol.py` — FNV-1a checksum ve QR boyut doğrulama yardımcısı.
- [ ] `app/core/demo_seed.py` — Elif'in 4 aşamalı (`departure`, `onRoad`, `manisaArrival`, `returnHome`) test verileri.
- [ ] `app/routes/api.py` & `main.py` — 6 endpoint, CORS ve 12 sn timeout/fallback koruması.
- [ ] `tests/test_contract.py` — 6 endpoint'i doğrulayan `pytest` kontrat testi.

**Bitti Şartı:** `uvicorn main:app --port 8000` çalışmalı ve `pytest` yeşil geçmeli.

---

## 4) `@duyareminezehra` — BE-2 (Yapay Zekâ Motoru, Guardrail & Fallback)
**Klasör:** `backend/app/ai/`

- [ ] `@nazlikaraagac` `ai_interface.py`'yi pushlayınca `git pull` al.
- [ ] `prompts.py` — Strict JSON dönen 3 sistem promptu (teşhis, TR/KU/AR sesli 3 mikro görev, tam 2 satırlık devir özeti).
- [ ] `guardrail.py` — Etik/damgasız dil filtresi + `requiresTeacherApproval = True` ve 2 satır kontrolü.
- [ ] `fallback_engine.py` — API anahtarı yokken veya internet/kota kesildiğinde çalışan kural tabanlı tam yedek motor (TR/KU/AR hazır mikro görevler dahil).
- [ ] `llm_service.py` — `AiEngineInterface`'i implemente eden `IlemekAiService` (`.env` `LLM_API_KEY`, hata anında otomatik fallback).
- [ ] `test_ai_manual.py` — Hem `live` hem `fallback` modunu konsolda test eden script.

**Bitti Şartı:** `test_ai_manual.py` API anahtarıyla ve anahtarsız sözleşmeye %100 uygun JSON dönmeli.

---

## Son 45 Dakika — Birleştirme ve Elif Testi
- [ ] BE-1 + BE-2: `api.py` içine `IlemekAiService` bağlanır, `pytest` geçer.
- [ ] FE-1 + FE-2: `App.tsx` içine `TeacherDashboard` bağlanır, `.env`'de `VITE_USE_MOCK=false` yapılır.
- [ ] 4 Aşamalı Elif Testi:
  1. Viranşehir öğretmeni not ekler → 2 satırlık YZ özetini düzenleyip onaylar → çevrimdışı paket iner → QR üretilir.
  2. **İnternet kapatılır.** Elif 5 soru teşhis + 1 sesli mikro görevi tamamlar → QR cihazda güncellenir.
  3. Manisa öğretmeni QR'ı internetsiz okur → İlk Gün Kartı açılır.
  4. Dönüş QR'ı Viranşehir öğretmenine okutulur → **"Göç Döneminde Kazanılanlar"** fark kartı doğrulanır.
