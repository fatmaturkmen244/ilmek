import { useState } from 'react';
import type { VerifyStatus, YolDefteriV1 } from '@ilmek/shared';
import { DefterImportDialog, VerifyBanner, type ImportInfo } from '../qr';
import { BigButton } from '../../ui';
import { useDefter } from '../../store';
import { CompetencyMap } from './CompetencyMap';
import { FirstDayCard } from './FirstDayCard';
import { planReceive } from './receive';

interface Loaded {
  defter: YolDefteriV1;
  status: VerifyStatus;
  info: ImportInfo;
}

/** E-01/A-03: Alan öğretmen defteri okur, İlk Gün Kartını görür, isterse cihaza kaydeder. */
export function ReceiverPage() {
  const { defter: existing, replace } = useDefter();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [saved, setSaved] = useState<'idle' | 'saved' | 'confirm'>('idle');

  const save = async (force = false) => {
    if (!loaded) return;
    const plan = planReceive(existing, loaded.defter);
    if (plan.kind === 'replace_needs_confirm' && !force) {
      setSaved('confirm');
      return;
    }
    await replace(plan.defter);
    setSaved('saved');
  };

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <h1 className="text-3xl font-bold">Defteri oku</h1>
      {!loaded ? (
        <DefterImportDialog
          onImported={(defter, status, info) => {
            setLoaded({ defter, status, info });
            setSaved('idle');
          }}
        />
      ) : (
        <>
          <VerifyBanner
            status={loaded.status}
            hasPostSignProgress={loaded.info.hasPostSignProgress}
          />
          <FirstDayCard defter={loaded.defter} />
          <CompetencyMap defter={loaded.defter} />

          {saved === 'saved' && (
            <p role="status" className="text-lg font-semibold text-green-900">
              Bu cihaza kaydedildi ✓
            </p>
          )}
          {saved === 'confirm' && (
            <div
              role="alert"
              className="space-y-2 rounded-lg border-2 border-amber-600 bg-amber-50 p-4"
            >
              <p className="text-lg">
                Bu cihazdaki başka bir defterin yerine geçecek. Emin misiniz?
              </p>
              <BigButton onClick={() => void save(true)}>Evet, değiştir</BigButton>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <BigButton onClick={() => void save()} disabled={saved === 'saved'}>
              Bu öğrenciyi kaydet
            </BigButton>
            <BigButton variant="secondary" onClick={() => setLoaded(null)}>
              Başka kod oku
            </BigButton>
          </div>
        </>
      )}
    </main>
  );
}
