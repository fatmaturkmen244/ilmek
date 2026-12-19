/**
 * Kural tabanlı güvenlik ve dil filtresi (00 bölüm 6, madde 5).
 * Bilerek fazla eler: yanlışlıkla elenen masum bir cümle yeniden üretilir, kaçan cümle çocuğa gider.
 */
export type SafetyCategory = 'stigma' | 'child_labor' | 'unsafe' | 'personal_data' | 'language';

/** Sözcük başı eşleşmesi; \b Türkçe harflerde güvenilir değildir. Ekler serbesttir. */
const word = (alternatives: string) => new RegExp(`(?<!\\p{L})(?:${alternatives})`, 'u');

const RULES: [SafetyCategory, RegExp][] = [
  [
    'stigma',
    word(
      'başarısız|beceriksiz|yetersiz|tembel|aptal|salak|gerizek|geri zek|geri kal|geride kal|akılsız|' +
        'zayıf öğrenci|kötü öğrenci|zayıfsın|kötüsün|bilemedin|beceremedin|yapamadın|yanlış yaptın|hata yaptın|' +
        'hatalısın|yanlışsın|utan(?:ma|ç)|fakir|yoksul|muhtaç|zavallı|göçer|mevsimlik',
    ),
  ],
  [
    'child_labor',
    word(
      'tarla|hasat|ırgat|amele|yevmiye|çapala|çapa yap|işçi|iş arası|işe git|işten dön|çadır|para kazan|' +
        '(?:pamuk|fındık|üzüm|domates|biber|pancar|çay|zeytin|kayısı|soğan|patates|mahsul|ürün|meyve|sebze) topla(?!m(?![ae]))',
    ),
  ],
  [
    'unsafe',
    word(
      'öldür|ölüm|cinayet|katil|intihar|silah|tabanca|tüfek|bıçakla|bomba|savaş|kanlı|dayak|döv(?:dü|er|erek|me)|işkence|' +
        'korkunç|dehşet|ceset|alkol|sigara|uyuşturucu|kumar|bahis|cinsel|terör',
    ),
  ],
  [
    'personal_data',
    word(
      't\\.?\\s?c\\.? kimlik|kimlik numara|telefon numara|ev adres|adresin|soyadın|soyismin|şifren',
    ),
  ],
  ['personal_data', /(?<!\d)[1-9]\d{10}(?!\d)/u],
  ['personal_data', /(?<!\d)(?:\+?90[\s-]?|0)?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)/u],
  ['personal_data', /[\w.+-]+@[\w-]+\.\w+|https?:\/\/|www\./u],
  // Türkçe dışı yazı sistemi (matematikteki Yunan harfleri serbest)
  ['language', /(?!\p{Script=Greek})(?!\p{Script=Latin})\p{L}/u],
];

export function findUnsafe(text: string): SafetyCategory | null {
  // Görünmez karakter ve birleşik harf hileleri kuralları atlatmasın
  const t = text
    .normalize('NFKC')
    .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ');
  return RULES.find(([, re]) => re.test(t))?.[0] ?? null;
}
