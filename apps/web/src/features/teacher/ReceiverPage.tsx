import { useState } from 'react';
import type { VerifyStatus, YolDefteriV1 } from '@ilmek/shared';
import { DefterImportDialog, VerifyBanner, type ImportInfo } from '../qr';
import { Btn } from '../qr/Btn';
import { CompetencyMap } from './CompetencyMap';
import { FirstDayCard } from './FirstDayCard';
import { planReceive } from './receive';
import { useTeacherRepo } from './repo';

interface Loaded {
  defter: YolDefteriV1;
  status: VerifyStatus;
  info: ImportInfo;
}

/** E-01/A-03: Alan öğretmen defteri okur, İlk Gün Kartını görür, isterse cihaza kaydeder. */
export function ReceiverPage() {
  const repo = useTeacherRepo();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [saved, setSaved] = useState<'idle' | 'saved' | 'confirm'>('idle');

  const save = async (force = false) => {
    if (!loaded) return;
    const plan = planReceive(await repo.getActive(), loaded.defter);
    if (plan.kind === 'replace_needs_confirm' && !force) {
      setSaved('confirm');
      return;
    }
    await repo.saveActive(plan.defter);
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
              <Btn onClick={() => void save(true)}>Evet, değiştir</Btn>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Btn onClick={() => void save()} disabled={saved === 'saved'}>
              Bu öğrenciyi kaydet
            </Btn>
            <Btn variant="secondary" onClick={() => setLoaded(null)}>
              Başka kod oku
            </Btn>
          </div>
        </>
      )}
    </main>
  );
}
