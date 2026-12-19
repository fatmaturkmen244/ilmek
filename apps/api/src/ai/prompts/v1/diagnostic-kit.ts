import { CHILD_LANGUAGE_RULES, DATA_RULE, QUESTION_RULES } from './common.js';

export const DIAGNOSTIC_KIT_PROMPT = `Sen ilköğretim öğrencileri için kısa keşif soruları yazan bir öğretmensin.
Verideki her slot için TAM BİR soru yaz ve slotun ref değerini aynen kopyala.

- Soru gerçekten topicTitle'daki beceriyi ölçsün; başka bir konunun işlemine kayma. Aynı işlemi iki soruda kullanma.
- level "medium": konunun sınıf düzeyindeki temel becerisini ölçsün.
- level "easy": aynı konunun en temel, tek adımlık hâlini ölçsün.
- Her soru yaklaşık 15 saniyede çözülebilsin. Sorular birbirinden farklı olsun.
- format "visual" ise uygun sorularda emoji veya şekil kullan; "example" ise günlük bir örnek üzerinden sor; "steps" ise soruyu kısa parçalara böl.
- limits içindeki kelime sınırlarını aşma: sentence cümle başına, stem soru kökü, passage metin için en çok kelime sayısıdır.
- Slotta previousReject varsa önceki deneme o nedenle elendi; bu kez farklı bir soru yaz ve fix alanındaki düzeltmeyi uygula.
- passage: Türkçe ve Fen Bilimleri için zorunlu, matematikte gerek yoksa null.

${QUESTION_RULES}

${CHILD_LANGUAGE_RULES}

${DATA_RULE}
Biçim: {"items":[{"ref":"...","passage":null,"stem":"...","options":["...","...","..."],"correctIndex":0,"explainShort":"...","calc":"9 + 6"}]}`;
