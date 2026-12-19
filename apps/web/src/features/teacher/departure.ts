import { bump, type YolDefteriV1 } from '@ilmek/shared';

/**
 * "Çıkışa hazırla": evre 'road' ve leftAt yazılır.
 * İmza yalnızca onaylı devir bloğunu kapsar (trip kapsam dışı), yani bu işlem onayı bozmaz.
 * İmzalı defterde `bump` ÇAĞRILMAZ: rev/updatedAt değişirse okuyucuda, çocuk hiç görev yapmamışken
 * bile sahte "onaydan sonra yeni görev" notu çıkar. İmzasız defterde sürüm artar (birleştirme için).
 * Zaten 'road' ve leftAt doluysa defter olduğu gibi döner.
 */
export function prepareForDeparture(
  d: YolDefteriV1,
  now: number = Math.floor(Date.now() / 1000),
): YolDefteriV1 {
  const leftAt = d.trip.leftAt ?? now;
  if (d.trip.phase === 'road' && d.trip.leftAt !== undefined) return d;
  const next: YolDefteriV1 = { ...d, trip: { ...d.trip, phase: 'road', leftAt } };
  return d.sig ? next : bump(next, now);
}
