# İlmek — Kişiye Özel Kopyala-Yapıştır AI Promptları

> **KULLANIM KURALI:** Her kişi kendi AI aracına (Antigravity / Codex / Claude Pro / Claude) **önce `CONTRACT.md` dosyasının tamamını**, hemen altına **kendi bölümündeki promptu** yapıştırır.

---

## 1A) `@fatmaturkmen244-spec` (FE-1) — İlk 20 Dakika: Ortak Altyapı (`src/shared/`)

```text
[ÖNCE CONTRACT.md İÇERİĞİNİ BURAYA YAPIŞTIR]

ROLÜN: Frontend Mimari Lideri (FE-1) — Aşama 1: Proje İskeleti ve Ortak Katman.
TEKNİK YIĞIN: React + Vite + TypeScript + Tailwind CSS + lucide-react + dexie + lz-string + qrcode.react + html5-qrcode.

GÖREVİN: `frontend/` klasörünü kur ve SADECE `src/shared/` + `src/App.tsx` + PWA dosyalarını oluştur (`src/teacher/TeacherDashboard.tsx` için şimdilik yalnızca tek satırlık placeholder export bırak, @Melikeee-hub orayı dolduracak).

OLUŞTURACAKLARIN:
1. `public/manifest.webmanifest` ve `public/sw.js`: Uygulama çevrimdışı yenilendiğinde assetleri cache'ten açan Service Worker + `İlmek` PWA manifesti.
2. `src/shared/types/passport.ts`: Sözleşmedeki `LearningPassportV1`, `Competency`, `MicroTask`, `MicroTaskBundle`, `DiagnoseRequest/Response`, `HandoffResponse`, `ElifStageKey` TypeScript tipleri.
3. `src/shared/utils/qrCodec.ts`:
   - `computeChecksum(passportWithoutChecksum): string` (FNV-1a 8 hane hex)
   - `encodePassportToQR(passport): { qrString: string; length: number; truncated: boolean }` (`ILMEK1:` prefix + `lz-string` + son 3 not / son 8 görev kırpma + checksum)
   - `decodePassportFromQR(qrString): { ok: true; passport: LearningPassportV1; integrityValid: boolean } | { ok: false; error: string }`
4. `src/shared/db/localPassportDb.ts`: Dexie (`IndexedDB`) — `getActivePassport()`, `saveActivePassport()`, `getOfflineTasks()`, `saveOfflineTasks()`, `clearAllLocalData()`.
5. `src/shared/data/elifStages.ts`: Elif'in 4 aşamalı (`departure`, `onRoad`, `manisaArrival`, `returnHome`) demo pasaport verisi + 3 hazır çevrimdışı mikro görev (TR/KU/AR `audioText` örnekli) + 5 soruluk teşhis soru seti (`DIAGNOSTIC_QUESTIONS`).
6. `src/shared/api/client.ts`: `VITE_API_BASE_URL` (varsayılan `http://localhost:8000/api`) ve `VITE_USE_MOCK`. Backend kapalıysa/offline'sa hata fırlatma; yerel fallback dön ve `aiMode: "fallback"` işaretle.
7. `src/shared/components/`: `TopNav.tsx` (sekme + 4 aşamalı Elif test dropdown + canlı `navigator.onLine` rozeti), `StatusBadge.tsx`, `AiApprovalBadge.tsx`, `OfflineBanner.tsx`, `PassportSummaryCard.tsx`.
8. `src/App.tsx`: Aktif pasaport state'ini `IndexedDB`'den yöneten kök bileşen.

BİTİŞ KONTROLÜ: `npm run build` hatasız geçsin. Sonunda FE-2'nin `src/shared/` içinden import edeceği tüm export imzalarını özetle.
```

---

## 1B) `@fatmaturkmen244-spec` (FE-1) — 20. Dakika Sonrası: Çocuk PWA (`src/student/`)

```text
[ÖNCE CONTRACT.md İÇERİĞİNİ BURAYA YAPIŞTIR]

ROLÜN: Frontend Geliştiricisi (FE-1) — Aşama 2: Çocuk PWA Ekranları.
SINIR: SADECE `frontend/src/student/` içinde çalış (ve `App.tsx`'te `StudentHome`'u bağla). `src/teacher/` klasörüne DOKUNMA. Tüm tipleri, DB'yi, API istemcisini ve ortak bileşenleri `src/shared/` içinden import et.

GELİŞTİRECEĞİN EKRANLAR (`frontend/src/student/`):
1. `StudentHome.tsx`: Sıcak karşılama ekranı, büyük Dil/Ses Seçici (`Türkçe` | `Kurdî` | `العربية`), her kartta "Dinle" ses butonu, 3 büyük aksiyon (`min-h-[52px]`): "5 Soruluk Hızlı Keşif", "Bugünün 5 Dakikalık Görevleri" (+ "Yeni Çevrimdışı Paket İndir"), "Pasaport QR'ımı Göster" + altta "Verilerim Güvende (Aile Kontrolü)" linki.
2. `DiagnosticFlow.tsx`: `DIAGNOSTIC_QUESTIONS` üzerinden 5 kısa görsel/sesli soru. Doğruluk + süre (`responseTimeSec`) kaydeder. Bitince `apiClient.diagnoseAnswers` çağırır (offline ise yerel basit kuralla boşluk çıkarır), `competencies` taslak günceller (`requiresTeacherApproval: true`), `IndexedDB`'ye yazar. ASLA negatif/damgalayıcı skor gösterme.
3. `MicroTaskPlayer.tsx`: 5 dakikalık çevrimdışı görevi adım adım kartlarla oynatır (görsel ipucu + "Sesli Dinle" Web Speech API + fallback). Sonunda `miniCheck` sorusu sorar; bitince `completedTasks` ve `competencies` cihazda güncellenir ve güncel QR'ı açma butonu sunulur.
4. `StudentQrModal.tsx`: `encodePassportToQR` + `qrcode.react` ile tam ekran pasaport QR'ı + "Veri yalnızca bu cihazda" rozeti.
5. `PrivacySettingsModal.tsx`: KVKK bilgilendirme + onaylı "Cihazdaki Pasaport Verisini Sil" (`clearAllLocalData`).

BİTİŞ KONTROLÜ: Tarayıcı Offline modunda 5 soru teşhis + 1 mikro görev + güncel QR sıfır ağ hatasıyla çalışsın ve `npm run build` geçsin.
```

---

## 2) `@Melikeee-hub` (FE-2) — Öğretmen Estafet Panosu & QR (`src/teacher/`)

```text
[ÖNCE CONTRACT.md İÇERİĞİNİ BURAYA YAPIŞTIR]

ROLÜN: Frontend Geliştiricisi (FE-2) — Öğretmen Estafet Panosu ve Çevrimdışı QR Modülü.
SINIR: SADECE `frontend/src/teacher/` klasöründe dosya oluştur ve düzenle. `src/shared/` ve `src/student/` dosyalarını DEĞİŞTİRME. Tüm tipleri, `qrCodec.ts`, `localPassportDb.ts`, `apiClient` ve ortak bileşenleri `src/shared/` içinden import et.

TASARIM: Sözleşmedeki #FAF8F5 zemin, #1E5B4F öğretmen ana rengi, #FFFFFF kartlar, rounded-2xl tasarımına birebir uy.

GELİŞTİRECEĞİN DOSYALAR (`frontend/src/teacher/`):
1. `TeacherDashboard.tsx`:
   - Props: `{ passport: LearningPassportV1; onPassportChange: (next: LearningPassportV1) => void; onSwitchToStudent: () => void }`
   - Üstte Öğretmen Rol Seçici: "Göç Veren Öğretmen (Ayşe — Viranşehir)" ↔ "Karşılayan Öğretmen (Mehmet — Manisa)".
   - İki ana buton: "Pasaport QR Tara (Devral)" ve "Güncel Pasaport QR Üret".
   - Elif'in "İlk Gün Özeti" kartı + sol kolonda `CompetencyEditor` ve `ReturnDiffCard`, sağ kolonda `HandoffPanel`.
2. `CompetencyEditor.tsx`: Matematik ve Türkçe kazanımlarını listeler; öğretmen her konuyu tek tıkla (`Kazanıldı` | `Devam Ediyor` | `Destek Gerekli`) düzeltebilir.
3. `QrScannerModal.tsx`: `html5-qrcode` kamera QR tarayıcı + 2 ZORUNLU DEMO YEDEĞİ: (a) `ILMEK1:...` kodu yapıştırma / görsel yükleme, (b) "Elif'in Güncel QR'ını Simüle Et". `decodePassportFromQR` ile çözer, `integrityValid` rozetini gösterir.
4. `HandoffPanel.tsx`: Gözlem notu (maks 200 krk), "2 Satırlık Devir Özeti Oluştur (YZ)" (`apiClient.generateHandoffSummary`), `AiApprovalBadge` ile düzenlenebilir 2 satır kutusu, "Onayla ve Pasaporta Mühürle" (`approvedByTeacher = true`), ayrıca "Göç Öncesi Çevrimdışı Görev Paketi Hazırla" (`apiClient.generateMicroTasks` -> `localPassportDb.saveOfflineTasks`).
5. `QrGeneratorModal.tsx`: `encodePassportToQR` + `qrcode.react`, karakter sayacı (`.../1800`), "PNG İndir", "Kodu Kopyala", "Öğrenci Cihazına Aktar (Test Kısayolu)".
6. `ReturnDiffCard.tsx`: `baselineCompetencies` ile `competencies` farkını ve `completedTasks` sayısını yeşil "Göç Döneminde Kazanılanlar" kartında gösterir.

BİTİŞ KONTROLÜ: `npm run build` geçsin; çevrimdışı modda QR üret -> kopyala -> QR Tara ile oku akışı çalışsın.
```

---

## 3) `@nazlikaraagac` (BE-1) — Çekirdek Stateless API & Müfredat Grafı

```text
[ÖNCE CONTRACT.md İÇERİĞİNİ BURAYA YAPIŞTIR]

ROLÜN: Backend Çekirdek Mimarı (BE-1).
TEKNİK YIĞIN: Python 3.11+ + FastAPI + Pydantic v2 + uvicorn + pytest + httpx.
KRİTİK KURAL: Öğrenci veritabanı KURMA. Tüm endpoint'ler %100 STATELESS olacak. Kişisel veri loglama/diske yazma. Tüm JSON alan adları birebir `camelCase` olacak.

SADECE `backend/main.py`, `backend/requirements.txt`, `backend/app/core/`, `backend/app/routes/` ve `backend/tests/` klasörlerini oluştur (`backend/app/ai/` içine sadece geçici stub bırak, @duyareminezehra orayı dolduracak).

OLUŞTURACAKLARIN:
1. `backend/app/core/schemas.py`: Sözleşmedeki tüm `camelCase` Pydantic v2 modelleri.
2. `backend/app/core/curriculum_graph.py`: 3. sınıf Matematik (`MAT-3-01`..`MAT-3-05`) ve Türkçe (`TUR-3-01`..`TUR-3-05`) önkoşul grafı + `prioritize_gaps(competencies, detected_gap_ids)` deterministik önceliklendirme algoritması.
3. `backend/app/core/passport_protocol.py`: Frontend ile aynı FNV-1a 8 hane hex checksum doğrulama ve QR boyut kontrolü.
4. `backend/app/core/demo_seed.py`: Elif'in 4 aşamalı (`departure`, `onRoad`, `manisaArrival`, `returnHome`) eksiksiz test verisi.
5. `backend/app/core/ai_interface.py`: BE-2'nin implemente edeceği `AiEngineInterface` (`diagnose`, `generate_micro_tasks`, `generate_handoff_summary`, `get_mode`).
6. `backend/app/routes/api.py` + `backend/main.py`: Sözleşmedeki 6 endpoint, CORS ve 12 sn timeout + fallback koruması (asla 500 dönmesin).
7. `backend/tests/test_contract.py`: 6 endpoint'in `camelCase` alanlarını ve `requiresTeacherApproval == True` kuralını doğrulayan `pytest` testi.

BİTİŞ KONTROLÜ: `uvicorn main:app --reload --port 8000` ve `pytest` yeşil geçsin. Sonunda BE-2'nin dolduracağı `ai_interface.py` imzalarını 10 satırda özetle.
```

---

## 4) `@duyareminezehra` (BE-2) — Yapay Zekâ Motoru, Guardrail & Fallback

```text
[ÖNCE CONTRACT.md İÇERİĞİNİ BURAYA YAPIŞTIR]

ROLÜN: Yapay Zekâ Motoru Geliştiricisi (BE-2).
SINIR: SADECE `backend/app/ai/` klasörü içinde çalış. `backend/app/core/` ve `routes/` dosyalarına DOKUNMA. `backend/app/core/ai_interface.py` içindeki `AiEngineInterface` arayüzünü implemente et.

GELİŞTİRECEĞİN DOSYALAR (`backend/app/ai/`):
1. `prompts.py`: Strict JSON dönen 3 sistem promptu:
   - Teşhis Promptu (5 soru + süre + `priority_topics` -> kritik boşluklar ve yapıcı dil notu).
   - Mikro Görev Promptu (5–10 dk çevrimdışı 3 görev; `tr`, `ku`, `ar` dillerinde sıcak `audioText`; günlük nesnelerle anlatım, ASLA tarla işi/çocuk işçiliği örneği yok).
   - 2 Satırlık Devir Özeti Promptu (tam 2 kısa cümle, toplam <260 karakter).
2. `guardrail.py`: Yasaklı damgalayıcı kelimeleri ve çocuk işçiliği ifadelerini filtreler; `twoLineSummary` tam 2 elemanlı ve `requiresTeacherApproval = True` olmasını garanti eder.
3. `fallback_engine.py`: API anahtarı yokken veya internet/kota kesildiğinde çalışan kural tabanlı tam yedek motor (Matematik ve Türkçe için TR/KU/AR `audioText` içeren 3 kaliteli hazır mikro görev + teşhis + 2 satırlık özet).
4. `llm_service.py`: `IlemekAiService(AiEngineInterface)` — `.env` içinden `LLM_API_KEY`, `LLM_MODEL`, `LLM_PROVIDER` okur (`httpx` ile hafif çağrı); anahtar boşsa, JSON bozuksa veya guardrail reddederse sessizce `fallback_engine`'e düşer (`aiMode: "fallback"`).
5. `test_ai_manual.py`: Hem `fallback` hem `live` modda 3 fonksiyonu çalıştırıp JSON çıktılarını konsola basan test scripti.

BİTİŞ KONTROLÜ: `test_ai_manual.py` hem API anahtarıyla hem anahtarsız hatasız ve sözleşmeye %100 uygun JSON dönmeli.
```
