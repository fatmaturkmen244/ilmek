// Ara katmanlar (K1): hata biçimi, rıza başlığı, strict gövde doğrulama, güvenlik başlıkları, CORS.
import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { z } from 'zod';
import { CONSENT_HEADER, type ApiError, type ApiErrorCode } from '@ilmek/shared';

const STATUS: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  NO_CONSENT: 403,
  RATE_LIMITED: 429,
  AI_OFF: 503,
  AI_UNAVAILABLE: 503,
  VERIFICATION_FAILED: 422,
};

export class HttpError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly retryable = false,
  ) {
    super(message);
  }
}

export function errorBody(code: ApiErrorCode, message: string, retryable = false): ApiError {
  return { error: { code, retryable, message } };
}

/** /api/ai/* ve /api/curriculum/* için: X-Ilmek-Consent: 1 yoksa 403 NO_CONSENT. */
export const requireConsent: RequestHandler = (req, res, next) => {
  if (req.get(CONSENT_HEADER) !== '1') {
    res.status(STATUS.NO_CONSENT).json(errorBody('NO_CONSENT', 'Rıza başlığı eksik.'));
    return;
  }
  next();
};

/**
 * Gövdeyi strict zod şemasıyla doğrular; geçerliyse `req.body` ayrıştırılmış değerle değişir.
 * Hata mesajı gelen değeri ve alan içeriğini tekrar etmez (gizlilik): yalnızca alan yolları.
 * K2 rotaları: `router.post('/ai/task-pack', validateBody(TaskPackRequestSchema), handler)`.
 */
export function validateBody<T>(schema: z.ZodType<T>): RequestHandler {
  return (req, _res, next) => {
    const r = schema.safeParse(req.body);
    if (!r.success) {
      const paths = [...new Set(r.error.issues.map((i) => i.path.join('.') || '(gövde)'))].slice(
        0,
        5,
      );
      next(new HttpError('BAD_REQUEST', `Geçersiz alan: ${paths.join(', ')}`));
      return;
    }
    req.body = r.data;
    next();
  };
}

/** JSON dışı içerik türüyle gövdeli istek: 400. */
export const requireJson: RequestHandler = (req, _res, next) => {
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS';
  if (hasBody && req.headers['content-length'] !== '0' && !req.is('application/json')) {
    next(new HttpError('BAD_REQUEST', 'İçerik türü application/json olmalı.'));
    return;
  }
  next();
};

export const securityHeaders: RequestHandler = (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
};

/** Yalnızca geliştirmede: tek izinli kaynak için CORS. */
export function devCors(origin: string): RequestHandler {
  return (req, res, next) => {
    if (req.get('Origin') === origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', `Content-Type, ${CONSENT_HEADER}`);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  };
}

/** Bilinmeyen /api yolu: 404, ApiError biçiminde (sözleşmede NOT_FOUND kodu yok). */
export const apiNotFound: RequestHandler = (_req, res) => {
  res.status(404).json(errorBody('BAD_REQUEST', 'Bilinmeyen uç nokta.'));
};

/** Hata yanıtı her zaman ApiError biçimindedir. İstek gövdesi asla loglanmaz. */
export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(STATUS[err.code]).json(errorBody(err.code, err.message, err.retryable));
    return;
  }
  const status = (err as { status?: number }).status;
  if (status === 413) {
    res.status(413).json(errorBody('BAD_REQUEST', 'İstek gövdesi çok büyük.'));
    return;
  }
  if (status === 400 || status === 415) {
    res.status(400).json(errorBody('BAD_REQUEST', 'Geçersiz istek.'));
    return;
  }
  res.status(503).json(errorBody('AI_UNAVAILABLE', 'Sunucu hatası.', true));
};
