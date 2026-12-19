import { HttpError } from '../middleware.js';

/**
 * İletiler sabit metinlerdir: istek gövdesi, sağlayıcı yanıtı veya anahtar buraya asla konmaz.
 * HTTP durum kodlarını ve yanıt biçimini K1'in `errorHandler`'ı belirler.
 */
export const aiOff = () => new HttpError('AI_OFF', 'Yapay zekâ özelliği şu anda kapalı.');
export const aiUnavailable = () =>
  new HttpError(
    'AI_UNAVAILABLE',
    'Yapay zekâ servisine şu anda ulaşılamıyor. Biraz sonra yeniden deneyin.',
    true,
  );
export const aiMisconfigured = () =>
  new HttpError('AI_UNAVAILABLE', 'Yapay zekâ servisi sunucuda yapılandırılmamış.');
export const verificationFailed = () =>
  new HttpError(
    'VERIFICATION_FAILED',
    'Yeterli sayıda doğrulanmış içerik hazırlanamadı. Yeniden deneyin.',
    true,
  );
export const badRequest = (message = 'İstek geçersiz.') => new HttpError('BAD_REQUEST', message);
