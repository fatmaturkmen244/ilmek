import { bump, hasPostSignProgress, signDefter, type YolDefteriV1 } from '@ilmek/shared';

/**
 * "Çıkışa hazırla": evre 'road' ve leftAt yazılır, sürüm artar.
 * İmza yalnızca onaylı devir bloğunu kapsar (trip kapsam dışı), bu yüzden bu işlem onayı bozmaz.
 * Ancak bump updatedAt'i imza zamanından sonraya iter ve okuyucuda sahte
 * "onaydan sonra yeni görev" notu çıkar. Çocuk imzadan sonra gerçekten görev yapmadıysa aynı
 * anahtarla yeniden imzalanır; yaptıysa uyarı doğru olduğu için olduğu gibi kalır.
 */
export async function prepareForDeparture(
  d: YolDefteriV1,
  getKey: () => Promise<{ pair: CryptoKeyPair; kid: string }>,
  now: number = Math.floor(Date.now() / 1000),
): Promise<YolDefteriV1> {
  const hadValidSignatureWithoutProgress =
    d.sig !== undefined && d.handoff.status === 'approved' && !hasPostSignProgress(d);
  const next = bump(
    { ...d, trip: { ...d.trip, phase: 'road', leftAt: d.trip.leftAt ?? now } },
    now,
  );
  if (!hadValidSignatureWithoutProgress) return next;
  try {
    const key = await getKey();
    if (key.kid !== d.sig?.kid) return next;
    return await signDefter(next, key.pair, key.kid, now);
  } catch {
    return next;
  }
}
