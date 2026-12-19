import { useEffect, useState } from 'react';
import { bump, type YolDefteriV1 } from '@ilmek/shared';
import { QrDisplay } from '../qr';
import { Btn } from '../qr/Btn';
import { CompetencyMap } from './CompetencyMap';
import { useTeacherRepo } from './repo';

/**
 * E-01: Gönderen "Çıkışa hazırla". Baseline kopyası kaydedilir (E-05 farkı için), sonra QR üretilir.
 * Yolculuk alanları: leftAt yoksa şimdi, evre 'road'.
 */
export function SenderPage() {
  const repo = useTeacherRepo();
  const [defter, setDefter] = useState<YolDefteriV1 | null | undefined>(undefined);
  const [prepared, setPrepared] = useState(false);

  useEffect(() => {
    void repo.getActive().then(setDefter);
  }, [repo]);

  if (defter === undefined) return <p className="p-4 text-lg">Yükleniyor…</p>;
  if (defter === null) {
    return (
      <main className="mx-auto max-w-2xl p-4">
        <h1 className="text-3xl font-bold">Çıkışa hazırla</h1>
        <p className="mt-3 text-lg">
          Bu cihazda Yol Defteri yok. Önce öğrencinin kurulumunu tamamlayın.
        </p>
      </main>
    );
  }

  const prepare = async () => {
    const now = Math.floor(Date.now() / 1000);
    const next = bump({
      ...defter,
      trip: { ...defter.trip, phase: 'road', leftAt: defter.trip.leftAt ?? now },
    });
    await repo.saveActive(next);
    await repo.saveBaseline(next);
    setDefter(next);
    setPrepared(true);
  };

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <h1 className="text-3xl font-bold">Çıkışa hazırla</h1>
      <CompetencyMap defter={defter} />
      {!prepared ? (
        <div className="space-y-2">
          <p className="text-lg">
            Hazırla düğmesi bugünkü durumu kaydeder. Çocuk döndüğünde &quot;ayrıldığından beri ne
            değişti&quot; buna göre gösterilir.
          </p>
          <Btn onClick={() => void prepare()}>Durumu kaydet ve QR&apos;ı oluştur</Btn>
        </div>
      ) : (
        <QrDisplay defter={defter} />
      )}
    </main>
  );
}
