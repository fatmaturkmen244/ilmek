// Ortak sabitler (00 bölüm 5, 02 bölüm 1-6).
export const QR_PREFIX = 'ILM1:' as const;
export const QR_TARGET_CHARS = 900;
export const QR_HARD_LIMIT_CHARS = 1800;

export const GRADE_MIN = 1;
export const GRADE_MAX = 8;

export const ALL_SUBJECTS = ['matematik', 'turkce', 'fen'] as const;
/** KR-4: varsayılan açık dersler. Sunucu ENABLED_SUBJECTS ile geçersiz kılar. */
export const DEFAULT_ENABLED_SUBJECTS = ['matematik', 'turkce'] as const;

export const NOTE_TAGS = [
  'gorsel_iyi',
  'sesli_iyi',
  'kisa_gorev',
  'tekrar_gerek',
  'cekingen',
  'hizli_ilerler',
  'ek_sure',
] as const;

export const LIMITS = {
  defterIdMin: 12,
  aliasMax: 20,
  topicIdMax: 40,
  topicTitleMax: 60,
  topicsMax: 60,
  recentTasksMax: 8,
  handoffLineMax: 140,
  noteMax: 120,
  evidenceMax: 255,
  diagTopicsMax: 6,
  taskPackTopicsMax: 12,
  strengthsMax: 3,
  supportMax: 2,
  requestBodyBytes: 16 * 1024,
} as const;

export const CONSENT_HEADER = 'X-Ilmek-Consent' as const;
