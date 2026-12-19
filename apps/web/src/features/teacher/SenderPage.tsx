import { useState } from 'react';
import { BigButton } from '../../ui';
import { useDefter, useRepo } from '../../store';
import { QrDisplay } from '../qr';
import { CompetencyMap } from './CompetencyMap';
import { prepareForDeparture } from './departure';

/**
 * E-01: Gönderen "Çıkışa hazırla". Baseline kopyası kaydedilir (E-05 farkı için), sonra QR üretilir.
 * Yolculuk alanları: leftAt yoksa şimdi, evre 'road'.
 */
export function SenderPage() {
  const repo = useRepo();
  const { defter, hydrated, update } = useDefter();
  const [prepared, setPrepared] = useState(false);

  if (!hydrated) return <p className="p-4 text-lg">Yükleniyor…</p>;
  if (!defter) {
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
    let saved = defter;
    const next = await prepareForDeparture(defter, () => repo.getSigningKey());
    await update(() => {
      saved = next;
      return next;
    });
    await repo.saveBaseline(saved);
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
          <BigButton data-testid="sender-save-baseline" onClick={() => void prepare()}>
            Durumu kaydet ve QR&apos;ı oluştur
          </BigButton>
        </div>
      ) : (
        <QrDisplay defter={defter} />
      )}
    </main>
  );
}
