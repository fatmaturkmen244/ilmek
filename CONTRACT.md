# ILMEK ORTAK SÖZLEŞME (SINGLE SOURCE OF TRUTH)

> **KURAL:** Bu dosyadaki JSON alan adları, endpoint URL'leri, QR formatı, renk kodları ve etik kurallar 4 ekip üyesi ve tüm AI araçları için bağlayıcıdır. Değişiklik gerekirse önce ekipçe bu dosya güncellenir.

## 1. Ürün Kimliği ve Kesin Yasaklar

- **Ürün Adı:** `İlmek` — *"Eğitimin ilmeği kaçmasın."*
- **Test Senaryosu:** Elif (3. sınıf), Şanlıurfa-Viranşehir (`Ayşe Öğretmen`) → Göç Dönemi (Çevrimdışı) → Manisa-Turgutlu (`Mehmet Öğretmen`) → Viranşehir Dönüş.

**KESİN YASAKLAR (ASLA EKLEME):**
1. **Merkezi öğrenci veritabanı, kullanıcı kaydı, login/şifre ekranı ASLA YAPMA.** Veri ailenin cihazında (`IndexedDB`) ve QR kodda taşınır. Backend tamamen **stateless (durumsuz)** çalışır.
2. **Genel amaçlı chatbot, ders videosu ekranı, klasik soru bankası ASLA EKLEME.**
3. **Etik Dil:** Çocuk işçiliğini normalleştiren (*"tarlada ders"*, *"iş arası ödev"*) veya çocuğu damgalayan (*"başarısız"*, *"geri"*, *"yetersiz"*) tek bir ifade YAZMA.
4. **Durum Etiketleri:** Sadece şu 3 etiket kullanılır:
   - `mastered` → **"Kazanıldı"**
   - `in_progress` → **"Devam Ediyor"**
   - `gap` → **"Destek Gerekli"**
5. **İnsan Onayı (Human-in-the-Loop):** Yapay zekâ teşhisi ve 2 satırlık devir özeti asla kesin hüküm gibi sunulmaz; her zaman `requiresTeacherApproval: true` alanı ve öğretmenin düzenleyip onaylama akışı bulunur.

---

## 2. Veri Şeması (`LearningPassportV1` — Tüm Alanlar `camelCase`)

Frontend (TypeScript) ve Backend (Pydantic v2) birebir aynı `camelCase` alan adlarını kullanır:

```json
{
  "schemaVersion": "1.0",
  "passportId": "P-ELIF-2026",
  "studentAlias": "Elif",
  "gradeLevel": 3,
  "languages": {
    "home": ["ku", "tr"],
    "preferredUiLang": "tr",
    "preferredAudioLang": "ku",
    "turkishSupportNeed": "medium"
  },
  "origin": {
    "province": "Şanlıurfa",
    "district": "Viranşehir",
    "teacherAlias": "Ayşe Öğretmen"
  },
  "destination": {
    "province": "Manisa",
    "district": "Turgutlu",
    "teacherAlias": "Mehmet Öğretmen"
  },
  "baselineCompetencies": [
    {
      "topicId": "MAT-3-01",
      "subject": "Matematik",
      "title": "Eldeli Toplama",
      "status": "mastered",
      "updatedAt": "2026-03-10"
    },
    {
      "topicId": "MAT-3-02",
      "subject": "Matematik",
      "title": "Onluk Bozarak Çıkarma",
      "status": "gap",
      "updatedAt": "2026-03-10"
    }
  ],
  "competencies": [
    {
      "topicId": "MAT-3-01",
      "subject": "Matematik",
      "title": "Eldeli Toplama",
      "status": "mastered",
      "updatedAt": "2026-03-10"
    },
    {
      "topicId": "MAT-3-02",
      "subject": "Matematik",
      "title": "Onluk Bozarak Çıkarma",
      "status": "gap",
      "updatedAt": "2026-03-10"
    },
    {
      "topicId": "TUR-3-01",
      "subject": "Türkçe",
      "title": "Kısa Metinde Ana Fikir",
      "status": "in_progress",
      "updatedAt": "2026-03-10"
    }
  ],
  "completedTasks": [
    {
      "taskId": "MT-MAT-02-1",
      "topicId": "MAT-3-02",
      "completedAt": "2026-04-02",
      "correctCount": 1,
      "totalCount": 1
    }
  ],
  "teacherNotes": [
    {
      "from": "Ayşe Öğretmen (Viranşehir)",
      "date": "2026-03-15",
      "text": "Görsel örneklerle hızlı kavrıyor, uzun metinlerde sesli anlatım rahatlatıyor."
    }
  ],
  "handoff": {
    "twoLineSummary": [
      "Elif eldeli toplamada güçlü; onluk bozarak çıkarmada öncelikli destek gerekiyor.",
      "Görsel ve sesli anlatımla hızlı ilerliyor; Kürtçe destekli 5 dakikalık görevlerde çok rahat."
    ],
    "requiresTeacherApproval": true,
    "approvedByTeacher": false,
    "approvedBy": null
  },
  "checksum": "a1b2c3d4",
  "updatedAt": "2026-04-02T10:00:00Z"
}
```

---

## 3. Çevrimdışı QR Protokolü (`ILMEK1:`)

- **Format:** `"ILMEK1:" + LZString.compressToEncodedURIComponent(JSON.stringify(passport))`
- **Boyut Koruması:** QR kamerada kolay okunsun diye encode öncesi `teacherNotes` son 3 kayıtla, `completedTasks` son 8 kayıtla sınırlanır (hedef uzunluk `< 1800` karakter).
- **Bütünlük Kontrolü (`checksum`):** `checksum` alanı hariç pasaport JSON'undan deterministik 8 haneli hex FNV-1a hash üretilir. Decode ederken çevrimdışı doğrulanır; bozuksa net hata mesajı gösterilir.
- **İnternetsiz Çalışma:** QR üretme ve okuma %100 istemci tarafında (Frontend) çalışır, sunucu gerektirmez.

---

## 4. Stateless API Sözleşmesi (`http://localhost:8000/api`)

| Method | Endpoint | Açıklama |
|---|---|---|
| `GET` | `/api/health` | `{ "status": "ok", "service": "ilmek-api", "aiMode": "live" \| "fallback" }` |
| `GET` | `/api/curriculum/topics?grade=3` | `{ "grade": 3, "topics": [{ "topicId", "subject", "title", "prerequisites": string[], "priority": 1\|2\|3 }] }` |
| `GET` | `/api/demo/elif-stages` | `{ "stages": { "departure": Passport, "onRoad": Passport, "manisaArrival": Passport, "returnHome": Passport } }` |
| `POST` | `/api/ai/diagnose` | Req: `{ "passport": Passport, "answers": [{ "questionId", "topicId", "isCorrect", "responseTimeSec" }] }` <br> Res: `{ "detectedGaps": string[], "priorityTopics": string[], "updatedCompetencies": Competency[], "languageSupportNote": string, "requiresTeacherApproval": true, "aiMode": "live"\|"fallback" }` |
| `POST` | `/api/ai/micro-tasks` | Req: `{ "passport": Passport, "targetTopicIds": string[], "count": 3, "audioLang": "tr"\|"ku"\|"ar" }` <br> Res: `{ "bundleId": string, "generatedAt": string, "tasks": [{ "taskId", "topicId", "subject", "title", "durationMin": 5, "audioLang": "tr"\|"ku"\|"ar", "audioText": string, "visualHint": string, "steps": string[], "miniCheck": { "question": string, "options": string[], "correctIndex": number }, "offlineReady": true }], "aiMode": "live"\|"fallback" }` |
| `POST` | `/api/ai/handoff-summary` | Req: `{ "passport": Passport, "direction": "departure"\|"return", "newTeacherNote": string }` <br> Res: `{ "twoLineSummary": [string, string], "requiresTeacherApproval": true, "aiMode": "live"\|"fallback" }` |

---

## 5. Ortak Tasarım Sistemi (FE-1 ve FE-2 Birebir Uyar)

- **Arka Plan:** `#FAF8F5` | **Kart:** `#FFFFFF` | **Kenarlık:** `#E7E2DA`
- **Ana Renk (Öğretmen):** `#1E5B4F` (hover `#16463D`)
- **Vurgu Rengi (Öğrenci):** `#E07A2F` (hover `#C66620`)
- **Metin:** Ana `#1F2933` | İkincil `#52606D`
- **Durum Rozetleri:**
  - `mastered`: arka plan `#E6F4EE`, metin `#1E5B4F` (`Kazanıldı`)
  - `in_progress`: arka plan `#FEF3E6`, metin `#B45309` (`Devam Ediyor`)
  - `gap`: arka plan `#FDECE8`, metin `#B93815` (`Destek Gerekli`)
- **Yazı Tipi & Şekil:** `Plus Jakarta Sans` (veya sistem fallback), kartlar `rounded-2xl border border-[#E7E2DA]`, butonlar `rounded-xl`. Çocuk arayüzünde buton yüksekliği minimum `52px`.
- **Tek Üst Çubuk (`TopNav`):** Solda `İlmek` logosu + *"Eğitimin ilmeği kaçmasın"*, ortada `[Öğretmen Panosu]` | `[Öğrenci Ekranı]` | `[Test: Elif Akışı]`, sağda canlı `[Çevrimiçi / Çevrimdışı]` rozeti.
