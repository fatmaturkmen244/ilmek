# İlmek

> **"Eğitimin ilmeği kaçmasın."**

Mevsimlik tarım işçisi ailelerin çocukları yıl içinde il değiştirdiğinde yalnızca ders içeriğinden değil, eğitimin hafızasından ve öğretmen sürekliliğinden kopuyor. **İlmek**, içerik dağıtmak yerine **öğrenme sürekliliğini** taşır:

- **Modül A — Öğrenme Pasaportu:** Çocuğun yetkinlik haritası ve dil rahatlığı merkezi bir sunucuda toplanmaz; ailenin cihazında (`IndexedDB`) saklanır ve internetsiz QR kod (`ILMEK1:`) ile taşınır.
- **Modül B — Yapay Zekâ Kesinti Teşhisi ve Çevrimdışı Mikro Telafi:** 5 kısa soruyla kritik müfredat boşlukları tespit edilir; 5–10 dakikalık, ana dil (`TR / KU / AR`) ve sesli destekli çevrimdışı mikro görevler üretilir.
- **Modül C — Öğretmen Estafet Panosu:** Göç veren ve karşılayan öğretmenler arasında **2 satırlık yapay zekâ devir özeti** (zorunlu öğretmen onaylı) ve dönüşte kazanım geri akışı sağlar.

## Ekip ve Klasör Sahipliği

Kimse kendi klasörü dışındaki dosyalara doğrudan değişiklik yapmaz (Git çakışmasını önlemek için):

| Kişi | GitHub | Rol | Sorumlu Klasörler |
|---|---|---|---|
| **Sen (4. Kişi)** | `@fatmaturkmen244-spec` | **FE-1** — Ortak Altyapı + Çocuk PWA + Entegrasyon | `frontend/src/shared/`, `frontend/src/student/`, `frontend/src/App.tsx` |
| **1. Kişi** | `@Melikeee-hub` | **FE-2** — Öğretmen Estafet Panosu & QR | `frontend/src/teacher/` |
| **3. Kişi** | `@nazlikaraagac` | **BE-1** — Çekirdek Stateless API & Müfredat Grafı | `backend/main.py`, `backend/app/core/`, `backend/app/routes/`, `backend/tests/` |
| **2. Kişi** | `@duyareminezehra` | **BE-2** — Yapay Zekâ Motoru, Guardrail & Fallback | `backend/app/ai/` |

## Başlamadan Önce Oku

1. **`CONTRACT.md`** — Tüm veri şemaları (`camelCase`), QR formatı, API sözleşmesi, tasarım renkleri ve etik yasaklar. **Her AI sohbetinin en başına yapıştırılır.**
2. **`TASKS.md`** — 4 kişi için net kontrol listesi ve son 45 dk Elif test akışı.
3. **`PROMPTS.md`** — Her kişinin kendi AI aracına kopyalayıp yapıştıracağı hazır promptlar.

## Çalışma Sırası

1. **0. Dakika:** `@fatmaturkmen244-spec` (`frontend/src/shared/`) ve `@nazlikaraagac` (`backend/app/core/`) ilk iskeleti oluşturup `main` dalına pushlar.
2. **20. Dakika:** `@Melikeee-hub` ve `@duyareminezehra` `git pull` alır; 4 kişi kendi klasöründe (tercihen kendi branch'inde: `feat/fe-student`, `feat/fe-teacher`, `feat/be-core`, `feat/be-ai`) paralel geliştirir.
3. **Final:** Elif test senaryosu (Viranşehir → Göç Dönemi Çevrimdışı → Manisa İlk Gün → Viranşehir Dönüş) uçtan uca doğrulanır.
