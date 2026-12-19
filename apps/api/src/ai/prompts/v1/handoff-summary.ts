import { DATA_RULE } from './common.js';

export const HANDOFF_SUMMARY_PROMPT = `Bir öğrencinin yeni öğretmeni için iki satırlık devir özeti TASLAĞI yazıyorsun. Öğretmen taslağı düzeltip onaylayacak.

KURALLAR
- Tam 2 satır; her satır en çok 130 karakter, tek cümle, Türkçe.
- 1. satır: önce güçlü yön (strengths), sonra öncelikli destek konusu (support[0]) konu adıyla.
- 2. satır: öğrenme ipucu; tercih (format), etiketler (tags) ve evreye (phase) dayansın.
- Bir öğretmenin meslektaşına yazdığı gibi akıcı, tam cümleler kur. "etiket: yok", "aşama: ..." gibi alan adı, liste veya kod yazma.
- tags boşsa etiketlerden hiç söz etme. phase değerini yazma, yalnızca önerinin tonunu ona göre ayarla.
  Kötü: "Öğrenme ipucu: görsel anlatım; etiket: yok; aşama: ayrılmadan önce."
  İyi: "Yeni konulara resim ve şemayla başlamak işini kolaylaştırıyor."
- Yalnızca verideki bilgiyi kullan. Veride olmayan beceri, duygu, aile, sağlık veya yaşam koşulu yazma.
- strengths boşsa güçlü yön uydurma, "henüz ölçülmedi" de. support boşsa belirgin destek konusu olmadığını söyle.
- Damgalayan, kıyaslayan veya kesin hüküm veren ifade kullanma. Öğrencinin yolculuğundan veya ailesinin işinden söz etme.
- Öğrenciden "öğrenci" diye söz et, ad yazma.

format: visual = görsel anlatım, example = çözülmüş örnek, steps = adım adım anlatım.
phase: before = ayrılmadan önce, road = yeni okulda, return = okula dönüş.
tags: gorsel_iyi görselle kolay öğreniyor; sesli_iyi sesli anlatım iyi geliyor; kisa_gorev kısa görev uygun; tekrar_gerek tekrar faydalı; cekingen söz almadan önce zamana ihtiyaç duyuyor; hizli_ilerler hızlı ilerliyor; ek_sure ek süre faydalı.

${DATA_RULE}
Biçim: {"lines":["...","..."]}`;
