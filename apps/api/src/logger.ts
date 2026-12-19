// Payload loglamayan istek logger'ı (KR-5). Yalnızca yöntem, yol (sorgu dizesi hariç), durum ve süre.
// Gövde, başlık, sorgu dizesi ve IP ASLA yazılmaz.
import type { RequestHandler } from 'express';

export type LogSink = (line: string) => void;

export const consoleSink: LogSink = (line) => console.log(line);

export function requestLogger(sink: LogSink = consoleSink): RequestHandler {
  return (req, res, next) => {
    const start = process.hrtime.bigint();
    // originalUrl sorgu dizesi taşıyabilir: yalnızca yol kısmı alınır
    const path = req.originalUrl.split('?')[0] ?? '';
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      sink(`${req.method} ${path} ${res.statusCode} ${ms.toFixed(1)}ms`);
    });
    next();
  };
}
