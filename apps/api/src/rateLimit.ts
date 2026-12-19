// Bellek içi sabit pencere hız sınırı (IP başına dakikada N istek). IP yalnızca pencere süresince
// sayaç anahtarı olarak bellekte tutulur, loglanmaz ve diske yazılmaz.
import type { RequestHandler } from 'express';
import { HttpError } from './middleware.js';

export interface RateLimitOptions {
  perMinute: number;
  windowMs?: number;
  now?: () => number;
}

export function rateLimit({
  perMinute,
  windowMs = 60_000,
  now = Date.now,
}: RateLimitOptions): RequestHandler {
  let windowStart = now();
  let counts = new Map<string, number>();
  return (req, _res, next) => {
    const t = now();
    if (t - windowStart >= windowMs) {
      windowStart = t;
      counts = new Map();
    }
    const key = req.ip ?? 'unknown';
    const n = (counts.get(key) ?? 0) + 1;
    counts.set(key, n);
    if (n > perMinute) {
      next(new HttpError('RATE_LIMITED', 'Çok fazla istek. Biraz sonra tekrar deneyin.', true));
      return;
    }
    next();
  };
}
