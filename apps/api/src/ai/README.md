# YZ hattı (K2)

Kaynak belgeler: `00-PROJE-BAGLAMI` bölüm 6-7, `02-SOZLESMELER` bölüm 5-7. Rotalar `src/routes/ai` ve
`src/routes/curriculum` içindedir; `registerAiRoutes` hepsini bağlar.

## Ayarlar

- `LLM_PROVIDER`: `gemini`, `openai`, `anthropic` veya `groq`. `LLM_MODEL` zorunlu, varsayılan model yok.
- `LLM_VERIFIER_MODEL` boşsa `LLM_MODEL` kullanılır; farklı model önerilir.
- `AI_MODE=live` anahtarsızsa hata döner, mock'a düşmez. Mock ve live önbellekleri ayrıdır.

Kalite raporu (repo kökünden): `pnpm --filter @ilmek/api exec tsx tools/eval/run.ts`

## K1'e notlar

1. `apps/api/package.json` içindeki `eval:ai` hâlâ yer tutucu. Şununla değişmeli: `tsx tools/eval/run.ts`.
2. `MiniCheck` içinde `passage` yok. Türkçe ve Fen kontrol sorusu adımlardaki metne dayanır;
   `TaskPlayer` (K3) soruyu gösterirken o metni de göstermeli.
3. `recent` listesinin sırası belgede yazmıyor; eskiden yeniye kabul edildi.
4. Devir özeti önbelleğe alınmıyor: 00 bölüm 7 sunucuda yalnızca harita ve paketlere izin veriyor.
5. Yeniden üretimler yüzünden ilk istek dakikalar sürebilir. Sunucu, vekil ve istemci zaman aşımı buna göre seçilmeli.

6. "Yeterli öğe" (00 bölüm 6, madde 7) şöyle yorumlandı: kitte konuların en az yarısının iki sorusu da, pakette en az
   3 görev doğrulandıysa içerik döner; doğrulanamayanlar hiç gönderilmez. Altında `VERIFICATION_FAILED`.

## Bilinen sınırlar

- Yeniden hesap, üç seçeneği de sayı olan ve kökünde nicelik geçen matematik sorularında zorunludur; diğerlerinde çözücüye güvenilir.
- `calc` ile soru metninin gerçekten aynı problemi anlattığını kod kanıtlayamaz; bunu çözücü denetler.
- Okunabilirlik sınırları ve görev planı (`task-plan.ts`) ekip varsayımıdır, pedagojik olarak doğrulanmalı.
- Kural listesi bilerek fazla eler; "savaş" gibi sözcükler masum bağlamda da reddedilir.
