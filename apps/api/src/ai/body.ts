import type { z } from 'zod';
import { badRequest } from './errors.js';

/** zod hata ayrıntısı gelen değeri içerebilir; bu yüzden yanıta ve loga taşınmaz. */
export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw badRequest();
  return parsed.data;
}
