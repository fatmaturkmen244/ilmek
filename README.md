# İlmek

> "Eğitimin ilmeği kaçmasın." `docs/` altındaki belgelerde ürünün eski çalışma adı "Yoldaş Sınıf" geçer; ürünün adı İlmek'tir. Kod içindeki `@ys/*`, `YS1:`, `X-YS-Consent` ve `YolDefteriV1` adları sözleşmenin parçasıdır, ekip kararı olmadan değişmez.

Göçer mevsimlik tarım işçisi çocuklarının öğrenme sürekliliğini taşıyan, YZ ile kişiselleştirilmiş, çevrimdışı çalışan Türkçe PWA + Node API.

Başlamadan önce: [`AGENTS.md`](AGENTS.md), [`docs/00-PROJE-BAGLAMI.md`](docs/00-PROJE-BAGLAMI.md), [`docs/02-SOZLESMELER.md`](docs/02-SOZLESMELER.md), [`docs/01-GOREV-DAGILIMI.md`](docs/01-GOREV-DAGILIMI.md), kendi `docs/prompts/KISI-N.md` dosyan.

## Komutlar

```bash
pnpm install
pnpm dev        # api (:8787) + web (:5173, /api proxy)
pnpm check      # typecheck + lint + format:check + test + build
pnpm e2e        # Playwright (önce: pnpm exec playwright install chromium)
```

Ortam değişkenleri için `.env.example` dosyasını `apps/api/.env` olarak kopyalayın (repoya girmez).

## Dizinler ve sahiplik

| Dizin | Sahip |
|---|---|
| `packages/shared` (`@ys/shared`): zod şemaları, tipler, codec, merge, diagnosis, API sözleşmesi | K1 |
| `apps/api/src/{server,middleware,config,main}.ts`, `routes/{health,index}.ts`, `e2e/`, `.github/`, kök yapılandırma, `docs/` | K1 |
| `apps/api/src/ai/**`, `routes/ai/**`, `routes/curriculum/**`, `tools/eval/**` | K2 |
| `apps/web/src/{app,store,ui,pwa}/**`, `features/{onboarding,player,settings,student}/**`, `index.html`, `vite.config.ts`, `public/` | K3 |
| `apps/web/src/features/{teacher,qr}/**` | K4 |
