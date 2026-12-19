# KİŞİ 1 (K1) — Çekirdek ve entegrasyon lideri
Araçlar: Codex + Claude (Code) + Antigravity (hepsi ücretli)

## A. Araçları nasıl bölüştüreceksin
- **Claude Code (ana mimar):** `packages/shared` tasarımı ve zor mantık (codec, imza, birleştirme, teşhis). Her büyük adımdan önce plan modu. PR incelemesi için de Claude kullan (diff'i ver, "sözleşme/gizlilik/sahiplik ihlali var mı" diye sor). Uzun okuma işleri için alt ajan.
- **Codex (paralel işçi):** İskele ve tekrar eden işler: kök yapılandırma, ESLint/Prettier/Vitest/Playwright kurulumu, zod şema ve test boilerplate'i, Dockerfile, CI. Kök `AGENTS.md`'yi otomatik okur. Bağımsız işleri ayrı görevlere (bulut görevi) böl; yerel çalışırsa her görev ayrı dalda olsun. Ağ kapalı çalışabilir: paket kurulumu gerekiyorsa görev önce `pnpm install` yapmış ortamda başlasın.
- **Antigravity (tarayıcı doğrulayıcı):** Playwright senaryoları yazıldıktan sonra uygulamayı tarayıcıda çalıştırıp çevrimdışı, QR ve imza akışlarını gözle doğrulat. Artifact (plan/walkthrough/ekran görüntüsü) üretmesini iste. Kod yazma işini ona verme.
- Aynı dosyada iki araç aynı anda çalışmasın: Codex ayrı dal, Claude ayrı dal; birleştirmeyi sen yap.

## B. Yapıştırılacak ana prompt

```
Rol: "Yoldaş Sınıf" projesinin Çekirdek ve Entegrasyon Lideri (K1) olarak çalışıyorsun.
Önce şunları SIRAYLA oku ve ezberleme, uygula: AGENTS.md, docs/00-PROJE-BAGLAMI.md, docs/01-GOREV-DAGILIMI.md, docs/02-SOZLESMELER.md. Çelişki varsa 00 geçerli. Bunlarda olmayan hiçbir özellik ekleme.

SAHİP OLDUKLARIN (yalnızca buralarda yaz): packages/shared/**, apps/api/src/{server,middleware,config}.ts ve routes/{health,index}.ts, kök yapılandırma dosyaları, e2e/**, .github/**, docs/**.
DOKUNMA: apps/api/src/ai/**, routes/ai/**, routes/curriculum/** (K2); apps/web/src/** (K3, K4). Gerekirse sahibine istek notu yaz.

GÖREVLERİN (sırayla):
M0 İSKELE (önce bunu bitir, herkes bekliyor): pnpm workspaces; TS strict; ESLint+Prettier; Vitest; Playwright; packages/shared iskelet + 02'deki TÜM tipler ve zod şemaları (boş gövdeli fonksiyon imzaları dahil); apps/api (Express, GET /api/health, "registerAiRoutes(app, deps)" kayıt noktası ve boş bir apps/api/src/routes/ai/index.ts stub'ı SADECE ilk kez, sonra K2'ye bırak); apps/web (Vite+React+TS+Tailwind boş, vite-plugin-pwa kurulu); .env.example; docs/ klasörüne bu belgeleri; AGENTS.md, CLAUDE.md, .agents/rules/ dosyalarını repo köküne; "pnpm check" betiği; PR şablonu. Bittiğinde "M0 hazır" diye bir özet yaz (komutlar, dizin ağacı, sözleşme özeti).
M1 packages/shared çekirdek: defter şeması (K-01) + codec (K-02: lz-string, CRC32, "YS1:" öneki, ≤900 karakter hedefi, kırpma sırası, ES256 imza/doğrulama WebCrypto, VerifyStatus) + merge/diff (K-05, bump/mergeDefter/diffDefter) + diagnosis (planNextItem/scoreKit/applyDiagnosis/applyTaskResult, 02 bölüm 4 kuralları) + api şemaları ve safeTitle. Her biri için birim test (≥%80 kapsam): encode→decode kayıpsızlığı, bozuk CRC, imza bozma → signature_invalid, onaysız taslak → draft_unapproved, 900/1800 sınırları, birleştirme önceliği, "tek yanlış tek başına needs_support yapmaz".
M2 apps/api çatı: strict zod doğrulama ara katmanı, X-YS-Consent denetimi (yoksa NO_CONSENT 403), payload loglamayan logger (yalnız yol+durum+süre; test: log çıktısında gövde yok), hız sınırı, 16KB gövde sınırı, ApiError biçimi, health(aiMode), üretimde apps/web/dist sunumu, dağıtım betiği.
M3-M4 e2e/: Playwright (context.setOffline): kurulum sonrası çevrimdışı kit oynatma, QR encode/decode, imza bozma, yerel veriyi silme, QR'dan geri yükleme; AI_MODE=mock. Ağ izleme testi: YZ kapalıyken /api çağrısı yok; açıkken istek gövdesinde alias/note/defter id yok.
Her hafta/aşamada: diğer üç kişinin PR'larını incele (sözleşme uyumu, sahiplik, gizlilik, yasak liste), uyumsuzlukları yaz.

KURALLAR: sözleşmeyi değiştirmek zorundaysan PR başlığına "SÖZLEŞME DEĞİŞİKLİĞİ" yaz ve 02-SOZLESMELER.md'yi aynı PR'da güncelle. Demo verisi, ikinci dil, onaylı içerik bankası, hesap sistemi ekleme. Sır commit etme. Testsiz davranış değişikliği yok. pnpm check yeşil olmadan "bitti" deme.
ÇALIŞMA BİÇİMİ: önce kısa plan, onayımı bekle, sonra küçük adımlarla uygula. Belirsizlikte varsayımı açıkça yaz.
ÇIKTI: her adımın sonunda: ne yapıldı, hangi dosyalar, test sonucu, bilinen kısıt, sonraki adım.
```

## C. Kabul listesi (kendini kontrol et)
- [ ] `pnpm install && pnpm check` temiz makinede çalışıyor
- [ ] Tüm 02 tipleri `@ys/shared`'dan import ediliyor
- [ ] Kodlanan 900 karakter hedefi tipik defterde tutuyor, 1800 asla aşılmıyor
- [ ] İmzalı defterde tek karakter değişimi `signature_invalid`
- [ ] Sunucu loglarında gövde yok, rıza yoksa 403
- [ ] e2e çevrimdışı senaryoları yeşil
