// K4: öğretmen paneli Türkçe metinleri (düz Türkçe, KR-2).
import type { NoteTag } from '@ilmek/shared';

export const NOTE_TAG_TEXT: Record<NoteTag, string> = {
  gorsel_iyi: 'Görselle daha kolay öğrenir',
  sesli_iyi: 'Sesli anlatım iyi gelir',
  kisa_gorev: 'Kısa görevler daha iyi',
  tekrar_gerek: 'Tekrar yapmak gerekir',
  cekingen: 'Başlangıçta çekingen olabilir',
  hizli_ilerler: 'Hızlı ilerler',
  ek_sure: 'Ek süre iyi gelir',
};

export const SUBJECT_TEXT = {
  matematik: 'Matematik',
  turkce: 'Türkçe',
  fen: 'Fen Bilimleri',
} as const;

export const PHASE_TEXT = {
  before: 'Çıkış öncesi',
  road: 'Yolda / göç yerinde',
  return: 'Dönüş',
} as const;

export function confidenceText(c: number): string {
  if (c >= 0.7) return 'yüksek';
  if (c >= 0.5) return 'orta';
  return 'düşük';
}
