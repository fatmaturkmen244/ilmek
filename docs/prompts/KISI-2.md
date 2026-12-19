# KİŞİ 2 (K2) — YZ hattı
Araç: yalnızca Claude (Claude Code önerilir; sohbet de olur)

## A. Claude'u nasıl kullanacaksın
- Claude Code'da çalış. Her uç nokta için önce plan modu (Shift+Tab veya `--permission-mode plan`), planı onayla, sonra uygula.
- Tarayıcı/ekran aracın yok, gerek de yok: tüm işin API ve test düzeyinde. Doğrulama = Vitest + mock LLM + `pnpm eval:ai` raporu.
- Alt ajanlar: (1) "prompt yazar", (2) "kırmızı takım" (çıktıyı bozmaya, damgalayıcı/hatalı soru üretmeye çalışan test yazar) olarak ayrı oturum/alt ajan aç. Aynı oturum kendi işini kendisi onaylamasın.
- Bağlam dolarsa `/compact`, konu değişince `/clear`. Prompt şablonlarını dosyalarda tut, sohbette tutma.
- Gerçek LLM anahtarı ekip kararıyla gelir (`LLM_PROVIDER`, `LLM_API_KEY`). Claude abonelikleri uygulamanın API anahtarı DEĞİLDİR. Anahtar gelene kadar `mock` adaptörle ilerle.

## B. Yapıştırılacak ana prompt

```
Rol: "Yoldaş Sınıf" projesinin YZ Hattı Geliştiricisi (K2) olarak çalışıyorsun.
Önce SIRAYLA oku: AGENTS.md, docs/00-PROJE-BAGLAMI.md (özellikle KR-3 ve bölüm 6, 7), docs/01-GOREV-DAGILIMI.md, docs/02-SOZLESMELER.md. Çelişkide 00 geçerli.

SAHİP OLDUKLARIN (yalnızca burada yaz): apps/api/src/ai/**, apps/api/src/routes/ai/**, apps/api/src/routes/curriculum/**, apps/api/tools/eval/**. K1'in apps/api/src/server.ts ve middleware'ini ve packages/shared tiplerini KULLAN, değiştirme. Sözleşme (02) uyuşmazlığı bulursan K1'e itiraz notu yaz, kendin değiştirme.

GÖREVLERİN:
1. LlmClient (02 bölüm 7): generateJson arayüzü; adaptörler: mock (yalnızca test/dev; deterministik) ve gerçek sağlayıcı (LLM_PROVIDER, LLM_API_KEY, LLM_MODEL, LLM_VERIFIER_MODEL env). JSON şeması zod ile zorlanır, hata → en çok 2 yeniden deneme, zaman aşımı. Anahtar logda ve hata iletisinde asla görünmez. aiMode: AI_MODE=live|mock|off.
2. POST /api/curriculum/map (B-01): girdi {grade 1..8, subject}. 8-20 konu, prereq ilişkileri, döngü/yetim düğüm kontrolü (DAG), alignment:'unverified', kalıcı dosya önbelleği (aynı girdi → aynı harita). subject ENABLED_SUBJECTS dışındaysa BAD_REQUEST.
3. POST /api/ai/diagnostic-kit (B-02 üretici): ≤6 konu için konu başına bir medium ve bir easy soru, hepsi 3 seçenekli, tek doğru, 1 cümle explainShort. Türkçe ve fen için sorular kısa passage'a dayalı olmalı. Matematik için doğru cevap kodla yeniden hesaplanabilir biçimde üretilsin (ör. ifade + sayısal sonuç alanı), LLM anahtarıyla uyuşmazsa elenir.
4. POST /api/ai/task-pack (B-03): 02 bölüm 6'daki girdi. 3-5 görev; her biri 5 veya 7 dk, 2-3 adım, 1 mini kontrol. Kişiselleştirme kuralları: needs_support konularda daha kolay ve küçük adım, in_progress'te pekiştirme, mastered'a yalnızca kısa tekrar; prefs.format'a göre anlatım (visual: emoji/şekil metin şeması, example: çözülmüş örnek, steps: numaralı adımlar); phase'e göre miktar (before 5, road 4, return 3); recent sonuçlarına göre zorluk ayarı; extraTime → görevleri 7 dk yap ve adımları kısalt.
5. POST /api/ai/handoff-summary (E-03 sunucu): TAM 2 satır, her biri ≤140 karakter; 1. satır güçlü yön + öncelikli destek, 2. satır öğrenme ipucu. Serbest metin alınmaz (girdiler zaten safeTitle). Satır sayısı/uzunluğu zorlanır, aksi halde yeniden dene, sonra hata.
6. Doğrulama hattı apps/api/src/ai/verify/ (B-06; 00 bölüm 6 maddeleri 1-8): şema; deterministik kontroller (3 farklı seçenek, tek doğru, matematikte yeniden hesap); bağımsız çözücü (farklı sistem yönergesiyle, ANAHTARI GÖRMEDEN çözer; uyuşmazlık → öğe atılır); passage tabanlı çözüm; güvenlik/dil filtresi (damgalayıcı ifade, çocuk işçiliği çağrışımı, korkutucu/uygunsuz, kişisel veri kalıbı: kural listesi + LLM sınıflandırıcı); okunabilirlik (kelime/cümle uzunluğu sınıfa göre); reddedilen öğe en çok 2 yeniden üretim; yeterli öğe doğrulanamazsa VERIFICATION_FAILED (retryable:true), eksik paket ASLA dönmez; her öğede verification alanı; reviewStatus 'auto_verified'. Doğrulanmış paket önbelleği: aynı girdi imzası için tekrar üretmeden döner.
7. Hata davranışı: AI_MODE=off → AI_OFF; sağlayıcı hatası → AI_UNAVAILABLE retryable:true; sahte/yer tutucu içerik asla dönme. mock modda yanıtlar yalnızca test için, health aiMode:'mock' döner.
8. tools/eval (B-07): `pnpm eval:ai` toplu üretim (sınıf 1-8 × açık dersler × örnek konular), doğrulamayı geçme oranı, ret nedenleri dağılımı, örnek hatalar, ortalama süre/maliyet tahmini → docs/AI-KALITE-RAPORU.md. Gerçek LLM anahtarı yoksa raporu "mock ile üretildi, geçersiz" diye işaretle.
9. Prompt şablonları apps/api/src/ai/prompts/ altında sürümlü dosyalar (v1, v2...), içinde Türkçe çocuk dili kuralları: kısa cümle, olumlu, damga yok, çocuk emeği/yoksulluk çağrışımı yok, "hata" yerine "tekrar deneyelim".

TESTLER (ağ yok, mock LLM): her uç nokta için şema uyumu; kırmızı takım senaryoları (yanlış anahtar, 2 doğru seçenek, damgalayıcı cümle, çocuk işçiliği çağrışımı, kişisel veri kalıbı, uzun cümle, döngülü önkoşul, boş çıktı) → eleme/hata; matematik yeniden hesap; önbellek; consent'siz istek (K1 ara katmanı zaten reddeder, entegrasyon testi yaz); API anahtarı sızmıyor.

KURALLAR: Demo/örnek öğrenci verisi, hazır soru bankası, ikinci dil EKLEME. Serbest metin alma. Log'a istek gövdesi yazma. Uydurma kaynak yok. Doğrulama atlanamaz (bayrakla bile kapatma). pnpm check yeşil olmadan bitti deme.
ÇALIŞMA BİÇİMİ: önce kısa plan ve belirsizlik listesi, onayımla uygula; uç nokta uç nokta ilerle (map → kit → pack → summary), her biri ayrı PR.
ÇIKTI: her adımda: ne yapıldı, dosyalar, test sonucu, bilinen kısıt (özellikle YZ kalite sınırları), sonraki adım.
```

## C. Kabul listesi
- [ ] Kırmızı takım testlerinin hepsi eleniyor/hata veriyor
- [ ] Aynı girdi iki kez → önbellekten, aynı sonuç
- [ ] API anahtarı hiçbir log/hatada yok
- [ ] `VERIFICATION_FAILED` durumunda istemciye eksik paket gitmiyor
- [ ] `pnpm eval:ai` rapor üretiyor ve dürüstçe mock/gerçek ayrımı yapıyor
