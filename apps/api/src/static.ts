// Üretimde apps/web/dist sunumu. /api dışındaki GET istekleri SPA için index.html'e düşer.
// Service worker ve index.html önbelleğe alınmaz ki yeni sürüm hemen gelsin.
import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { type Express } from 'express';

const NO_CACHE = new Set(['index.html', 'sw.js', 'registerSW.js', 'manifest.webmanifest']);

export function serveWeb(app: Express, dist: string): boolean {
  const index = path.join(dist, 'index.html');
  if (!existsSync(index)) return false;
  app.use(
    express.static(dist, {
      index: false,
      setHeaders: (res, file) => {
        const name = path.basename(file);
        if (NO_CACHE.has(name)) res.setHeader('Cache-Control', 'no-cache');
        else if (file.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }),
  );
  app.get(/^\/(?!api(?:\/|$)).*/, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(index);
  });
  return true;
}
