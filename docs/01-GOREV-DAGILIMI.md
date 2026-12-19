# 01: 4 KİŞİLİK GÖREV DAĞILIMI (v4)

Kaynaklar: `00-PROJE-BAGLAMI.md` (ne yapıyoruz), `02-SOZLESMELER.md` (arayüzler). Bu belge: kim neyi yapar, nerede çalışır, ne zaman biter.

## 1. Özet tablo

| Kişi | Araçlar | Rol | Sahip olduğu dizinler | Modüller |
|---|---|---|---|---|
| K1 | Codex + Claude + Antigravity | Çekirdek ve entegrasyon lideri | `packages/shared/**`, `apps/api/src/{server,middleware,config,routes/health,routes/index}.ts`, kök yapılandırma, `e2e/**`, `.github/**`, belge dosyaları | K-01, K-02, K-05, K-06 (sunucu), B-02 mantığı, E-05 `diffDefter`, X-01, M0 iskele, PR incelemesi |
| K2 | Yalnızca Claude | YZ hattı | `apps/api/src/ai/**`, `apps/api/src/routes/ai/**`, `apps/api/src/routes/curriculum/**`, `apps/api/tools/eval/**` | B-01, B-02 üretici, B-03, E-03 sunucu, B-06, B-07 |
| K3 | Codex + Antigravity | Öğrenci uygulaması | `apps/web/src/{app,store,ui,pwa}/**`, `apps/web/src/features/{onboarding,player,settings,student}/**`, `apps/web/{index.html,vite.config.ts,public/**}` | K-03, K-04, K-06 (arayüz), A-04, A-05, A-06 (arayüz), B-02 oynatıcı, B-04, B-05 |
| K4 | Claude + Antigravity | Öğretmen paneli ve QR | `apps/web/src/features/{teacher,qr}/**` | A-01, A-02, A-03, E-01, E-02, E-03 arayüz, E-04, E-05 arayüz, E-06 |

Bir dosya yalnızca sahibine aittir. Başkasının alanında değişiklik gerekiyorsa: (1) sahibine kısa istek yaz, (2) küçük, kritik düzeltmeyse PR'ı açıp sahibini inceleyici ata. Sessizce başka alana dokunma.

## 2. Her kişinin teslimleri (kapsam, tam ve kapalı)

### K1: Çekirdek ve entegrasyon
1. **M0 iskele (ilk 1-2 saatte, herkesi bekletir):** pnpm workspaces, TypeScript strict, ESLint, Prettier, Vitest, Playwright, `packages/shared` boş iskelet + tüm tipler (02'den), `apps/api` (Express, `/api/health`, rota kayıt noktası `registerAiRoutes` boş), `apps/web` (Vite+React+Tailwind boş), `.env.example`, kök `AGENTS.md`, `CLAUDE.md`, `.agents/rules/`, `.gitignore`, `pnpm check` betiği, dal koruması/PR şablonu. Sonra herkese duyur.
2. `packages/shared`: zod şemaları, `defter/`, `codec/` (lz-string, CRC32, ES256 imza/doğrulama, kırpma), `merge/` (bump, mergeDefter, diffDefter), `diagnosis/` (planNextItem, scoreKit, applyDiagnosis, applyTaskResult), `api/` (istek/yanıt zod şemaları, `safeTitle`), `constants`. Birim testler (≥%80).
3. `apps/api` çatı: `server.ts`, strict doğrulama ara katmanı, rıza başlığı denetimi, payload loglamayan logger (yalnız yol+durum+süre), hız sınırı, gövde boyutu sınırı, hata biçimi `ApiError`, `health` (aiMode), CORS (geliştirme için), üretimde statik dosya (`apps/web/dist`) sunumu, Dockerfile veya tek komutla dağıtım betiği.
4. `e2e/`: Playwright senaryoları (çevrimdışı kurulum sonrası kit oynatma, QR döngüsü, imza bozma, sil, geri yükle). Senaryolar sahte veriyle ve `AI_MODE=mock`.
5. PR incelemesi, sözleşme değişikliği yönetimi, sürüm/etiketleme, son entegrasyon ve prova (`docs/SUNUM-KONTROL.md`).

### K2: YZ hattı
1. `LlmClient` arayüzü, `mock` ve gerçek adaptör (sağlayıcı seçimi K2'nin önerisi, ekip onayıyla), JSON şema zorlama, yeniden deneme, zaman aşımı.
2. `POST /api/curriculum/map` (B-01): üretim, DAG/döngü kontrolü, `alignment:'unverified'`, kalıcı önbellek (`CACHE_DIR`).
3. `POST /api/ai/diagnostic-kit` (B-02 üretici): ≤6 konu için konu başına medium+easy soru.
4. `POST /api/ai/task-pack` (B-03): kişiselleştirme kuralları (format, evre, durum, son sonuçlar).
5. `POST /api/ai/handoff-summary` (E-03 sunucu): tam 2 satır.
6. `verify/` doğrulama hattı (B-06, bölüm 6 maddeleri 1-8): şema, yeniden hesap, bağımsız çözücü, metne dayalılık, güvenlik/damga filtresi, okunabilirlik, yeniden deneme, `VERIFICATION_FAILED`. Doğrulanmış paketlerin önbelleği.
7. `tools/eval` (B-07): toplu üretim ve rapor betiği (`pnpm eval:ai`), çıktı `docs/AI-KALITE-RAPORU.md`.
8. Prompt şablonları `apps/api/src/ai/prompts/` altında sürümlü dosyalar. Testler mock LLM ile (ağ yok).

### K3: Öğrenci uygulaması
1. Uygulama kabuğu, yönlendirme, PWA (vite-plugin-pwa, manifest, SW, önbellek stratejisi, `storage.persist`), çevrimdışı rozeti.
2. Tasarım sistemi `ui/` (02 bölüm 9 listesi), Tailwind teması, yüksek kontrast, ≥52px.
3. `store/` (IndexedDB, `Repo`, `useDefter`, `useAiClient`).
4. Kurulum akışı (A-05): rumuz, sınıf, ders, 3 tercih, rıza (sesli/ikonlu), konu haritası çekme, "teşhise başla".
5. `DiagnosisPlayer` ve teşhis akışı sayfası (kit çek/kaydet/oyna/uygula), `TaskPlayer` ve görev listesi (paket çek/oyna), sesli okuma (B-05), "hata bildir".
6. Ayarlar: gizlilik paneli (A-04), YZ aç/kapat, yerel veriyi sil, yedek (K4'ün `QrDisplay` ve `DefterImportDialog` bileşenleriyle, A-06).
7. Öğrenci ana ekranı: destek gereken konu, bugünkü görev, "Dönüş yaptım" (tarih girişi, E-06 akışını K4 sayfasına yönlendirir).

### K4: Öğretmen paneli ve QR
1. `features/qr/`: `QrDisplay` (QR, PNG indir, kodu kopyala, yazdırma kartı), `DefterImportDialog` (kamera/görsel/yapıştır, jsQR), `VerifyBanner`.
2. `features/teacher/`: rol seçici, defter açma ve İlk Gün Kartı, yetkinlik haritası kartı, konu durumu düzeltme ve not etiketleri (E-02), YZ devir özeti kutusu (E-03 arayüz, şablon yedeği), onay ve imza (E-04), baseline kaydı (gönderen, çıkış), dönüş fark bandı (E-05), dönüş toparlama akışı (E-06; K3'ün `DiagnosisPlayer` ve `TaskPlayer`'ını kullanır).
3. Birim testleri (Vitest + Testing Library), Demo verisi YASAK; testlerde yalnızca fixture kullan.

## 3. Bağımlılık ve sıra

```
M0 (K1) ──► herkes başlar
M1: K1 shared çekirdek (şema, codec, merge, diagnosis)   | K2 LlmClient+mock+map   | K3 kabuk+ui+store  | K4 qr/ bileşenleri (mock defter ile)
M2: K1 api çatı + health | K2 kit+task-pack+verify | K3 kurulum+teşhis oynatıcı | K4 İlk Gün Kartı+harita kartı
M3: K2 handoff+eval | K3 görev oynatıcı+ayarlar+TTS | K4 onay/imza+fark bandı+E-02
M4: Entegrasyon: K1 e2e + gerçek LLM ile uçtan uca, hata ayıklama; K4 E-06; K3 cilalama
M5: Prova, sunum kontrol listesi, bilinen kısıtlar sayfası
```

M1 çıkış koşulu: `pnpm check` yeşil, `@ilmek/shared` yayımlanmış tipler ve `Repo` arayüzü. Başkasına bağımlı olunan iş bitmediyse mock/stub ile ilerle, sözleşmeye uy.

## 4. Git ve çalışma kuralları

- Tek repo, `main` korumalı. Dal adı: `k1/…`, `k2/…`, `k3/…`, `k4/…`. Küçük PR'lar, her PR tek modül. Commit mesajı: `K2: B-03 task-pack üretici (+test)`.
- PR incelemesi: K1 hepsini inceler; K1'in PR'ını K2 inceler. Bağlantılı PR'lar karşılıklı etiketlenir.
- AI araçları aynı dosyaya aynı anda yazmaz: her kişi kendi dizininde çalışır. Yan yana aynı kişinin birden çok aracı varsa farklı dal/worktree kullanır.
- Sırlar: `.env` yok, API anahtarı komutla veya sohbetle paylaşılmaz.
- Her ajan oturumu: önce `AGENTS.md` + `00` + `02` + kendi `prompts/KISI-N.md` okunur, plan çıkarılır, sonra kod.
- Bitti tanımı (DoD): kabul ölçütü karşılandı, test var, `pnpm check` yeşil, ağ/gizlilik kuralı ihlali yok, demo verisi/ikinci dil/onaylı banka yok, PR açıklamasında "ne/nasıl test edildi/bilinen kısıt".

## 5. Kapsam dışı (hepsi için)

Çoklu dil, demo senaryosu, hazır içerik, hesap/şifre sistemi, sunucuda öğrenci DB, çocukla serbest YZ sohbeti, gerçek MEB/e-Okul entegrasyonu, ödeme, analitik/izleme, PIN şifreleme (P2), çok parçalı QR (P2). Yeni özellik fikri bir PR olarak değil, önce K1'e not olarak gelir.
