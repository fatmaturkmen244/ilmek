# AGENTS.md — Yoldaş Sınıf (tüm ajanlar için ortak kurallar)

Önce oku: `docs/00-PROJE-BAGLAMI.md`, `docs/02-SOZLESMELER.md`, `docs/01-GOREV-DAGILIMI.md`. Çelişkide 00 geçerlidir. Kişisel görev promptun `docs/prompts/KISI-N.md` içindedir.

## Proje
Göçer mevsimlik tarım işçisi çocuklarının öğrenme sürekliliğini taşıyan, YZ ile kişiselleştirilmiş, çevrimdışı çalışan Türkçe PWA + Node API. Monorepo (pnpm): `packages/shared`, `apps/api`, `apps/web`.

## Komutlar
- `pnpm install` · `pnpm dev` (api+web) · `pnpm check` (typecheck+lint+test+build) · `pnpm e2e` · `pnpm eval:ai`
- Bitirmeden önce `pnpm check` yeşil olmalı.

## Değişmez kurallar
1. YASAK: demo senaryosu/hazır öğrenci/hazır içerik, ikinci dil veya dil seçici, onaylı içerik bankası, hesap/şifre, sunucuda öğrenci verisi, çocukla serbest YZ sohbeti, analitik/izleme.
2. Gizlilik: serbest metin (alias, note) ve defter bütünü sunucuya/YZ'ye ASLA gitmez. Sunucu payload loglamaz. Gerçek çocuk verisi kullanma. API anahtarı repoya girmez.
3. Çocuğa gösterilen her YZ içeriği doğrulama hattından geçer (00 bölüm 6). Hata durumunda sahte içerik uydurma, dürüst hata ver.
4. Çocuğa dönük metin: Türkçe, kısa, olumlu, damgalamayan, çocuk işçiliği çağrışımı olmayan.
5. Kimlik/ad/TC/adres/telefon alanı yok. `Öğrenme Pasaportu` adı kullanma.
6. Sahiplik: yalnızca kendi dizininde değişiklik yap (`docs/01-GOREV-DAGILIMI.md`). Sözleşme (`packages/shared`) değişikliği K1 onayı ister.
7. Kaynak/istatistik/mevzuat uydurma. Emin olmadığın bilgiyi "doğrulanmalı" diye işaretle.
8. Tip: TypeScript strict, `any` yok, zod ile sınır doğrulama. Testsiz davranış değişikliği yok.

## Çalışma biçimi
- Önce plan (kısa), sonra küçük adımlarla uygula. Belirsizlik varsa uygulamadan önce soru sor veya varsayımı yaz.
- Küçük PR, açıklamada: ne, nasıl test edildi, bilinen kısıt.
- Dil: kod/tanımlayıcılar İngilizce olabilir, arayüz metni ve belge Türkçe.
