import { useEffect, useState } from 'react';
import type { VerifyStatus, YolDefteriV1 } from '@ilmek/shared';
import { DefterImportDialog, VerifyBanner, type ImportInfo } from '../qr';
import { BigButton } from '../../ui';
import { useDefter, useRepo } from '../../store';
import { CompetencyMap } from './CompetencyMap';
import { DiffBand } from './DiffBand';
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
  const repo = useRepo();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [baseline, setBaseline] = useState<YolDefteriV1 | null | undefined>(undefined);

  const loadedId = loaded?.defter.id;
  useEffect(() => {
    if (!loadedId) return;
    let live = true;
    void repo.getBaseline(loadedId).then((b) => live && setBaseline(b));
    return () => {
      live = false;
    };
  }, [repo, loadedId]);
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
            setBaseline(undefined);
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
          {/* E-05: bu cihazda çıkış kaydı varsa (gönderen öğretmen), ya da dönüş kodu ise fark bandı */}
          {(baseline || loaded.defter.trip.returnedAt) && baseline !== undefined && (
            <DiffBand baseline={baseline} current={loaded.defter} />
          )}
          <FirstDayCard defter={loaded.defter} verifyStatus={loaded.status} />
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
            <BigButton
              data-testid="receiver-save"
              onClick={() => void save()}
              disabled={saved === 'saved'}
            >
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
