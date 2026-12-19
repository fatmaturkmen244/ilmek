// K4: öğretmen paneli Türkçe metinleri (düz Türkçe, KR-2).
import type { NoteTag, TopicState } from '@ilmek/shared';

export const NOTE_TAG_TEXT: Record<NoteTag, string> = {
  gorsel_iyi: 'Görselle daha kolay öğrenir',
  sesli_iyi: 'Sesli anlatım iyi gelir',
  kisa_gorev: 'Kısa görevler daha iyi',
  tekrar_gerek: 'Tekrar yapmak gerekir',
  cekingen: 'Başlangıçta çekingen olabilir',
  hizli_ilerler: 'Hızlı ilerler',
  ek_sure: 'Ek süre iyi gelir',
};

export const STATE_TEXT: Record<TopicState, { label: string; icon: string; cls: string }> = {
  mastered: { label: 'Kazanıldı', icon: '✓', cls: 'border-green-700 bg-green-50 text-green-950' },
  in_progress: {
    label: 'Devam ediyor',
    icon: '◐',
    cls: 'border-blue-700 bg-blue-50 text-blue-950',
  },
  needs_support: {
    label: 'Destek gerekli',
    icon: '!',
    cls: 'border-amber-600 bg-amber-50 text-amber-950',
  },
  not_measured: {
    label: 'Henüz ölçülmedi',
    icon: '–',
    cls: 'border-slate-500 bg-slate-100 text-slate-900',
  },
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
