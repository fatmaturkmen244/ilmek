// Ara katmanlar (K1). M0: hata biçimi ve rıza başlığı. M2'de: strict doğrulama, logger, hız sınırı.
import type { ErrorRequestHandler, RequestHandler } from 'express';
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

/** Hata yanıtı her zaman ApiError biçimindedir. İstek gövdesi asla loglanmaz. */
export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(STATUS[err.code]).json(errorBody(err.code, err.message, err.retryable));
    return;
  }
  const status = (err as { status?: number }).status;
  if (status === 413 || status === 400) {
    res.status(400).json(errorBody('BAD_REQUEST', 'Geçersiz istek.'));
    return;
  }
  res.status(503).json(errorBody('AI_UNAVAILABLE', 'Sunucu hatası.', true));
};
