// 02 bölüm 6: title/strengths/support alanları yalnızca harf, rakam, boşluk ve .,-()/:% içerir.
import { z } from 'zod';

export const SAFE_TITLE_RE = /^[\p{L}\p{N} .,\-()/:%]+$/u;

/** Sunucuya giden kısa başlık alanları için şema yardımcısı. Serbest metni engeller. */
export function safeTitle(max: number) {
  return z.string().trim().min(1).max(max).regex(SAFE_TITLE_RE, 'UNSAFE_TITLE');
}
