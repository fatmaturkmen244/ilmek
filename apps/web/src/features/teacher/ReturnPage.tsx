import { useEffect, useState } from 'react';
import {
  applyDiagnosis,
  applyTaskResult,
  bump,
  scoreKit,
  type DiagAnswer,
  type DiagKit,
  type MicroTask,
  type Subject,
  type TaskPack,
  type TaskResult,
  type YolDefteriV1,
} from '@ilmek/shared';
import { API_HATA_METIN } from '../../app/metin';
import { useOnlineStatus } from '../../pwa/useOnlineStatus';
import { AiClientError, useAiClient, useDefter, useRepo, useSettings } from '../../store';
import { BigButton } from '../../ui';
import { DiagnosisPlayer, TaskPlayer } from '../player';
import { DiffBand } from './DiffBand';
import { SUBJECT_TEXT } from './labels';
import { daysAway, packTopics, pickReturnTopics } from './returnFlow';
import { TLink } from './TLink';
import { useTeacherAccess } from './unlock';

type Step = 'start' | 'diag' | 'bridge';

/**
 * E-06: dönüş toparlama. Dönüş tarihi → fark bandı → kısa teşhis (≤4 konu) → köprü paketi (3 görev)
 * → güncel devir özeti ve QR. Teşhis ve paket üretimi çevrimiçi ve YZ izni ister; yoksa dürüst mesaj.
 */
export function ReturnPage() {
  const { canSign } = useTeacherAccess();
  const repo = useRepo();
  const { defter, hydrated, update } = useDefter();
  const { settings } = useSettings();
  const ai = useAiClient();
  const online = useOnlineStatus();

  const [baseline, setBaseline] = useState<YolDefteriV1 | null | undefined>(undefined);
  const [step, setStep] = useState<Step>('start');
  const [subject, setSubject] = useState<Subject | null>(null);
  const [kit, setKit] = useState<DiagKit | null>(null);
  const [diagDone, setDiagDone] = useState(false);
  const [pack, setPack] = useState<TaskPack | null>(null);
  const [activeTask, setActiveTask] = useState<MicroTask | null>(null);
  const [taskDone, setTaskDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const id = defter?.id;
  useEffect(() => {
    if (!id) return;
    let live = true;
    void repo.getBaseline(id).then((b) => live && setBaseline(b));
    return () => {
      live = false;
    };
  }, [repo, id]);

  if (!hydrated) return <p className="p-4 text-lg">Yükleniyor…</p>;
  if (!defter) {
    return (
      <main className="mx-auto max-w-2xl p-4">
        <h1 className="text-3xl font-bold">Dönüş toparlama</h1>
        <p className="mt-3 text-lg">Bu cihazda Yol Defteri yok.</p>
      </main>
    );
  }

  const chosen: Subject = subject ?? defter.subjects[0] ?? 'matematik';
  const aiReady = settings.consent && settings.aiEnabled;

  const blocked = (): string | null => {
    if (!online) return 'İnternet gerekli. Bağlanınca tekrar deneyin.';
    if (!aiReady) return API_HATA_METIN.AI_OFF;
    return null;
  };

  const recordReturn = async () => {
    const returnedAt = Math.floor(new Date(`${date}T12:00:00`).getTime() / 1000);
    await update((d) =>
      bump({ ...d, trip: { ...d.trip, phase: 'return', returnedAt: returnedAt || undefined } }),
    );
  };

  const startDiag = async () => {
    setError(null);
    const b = blocked();
    if (b) return setError(b);
    const topics = pickReturnTopics(defter.topics, chosen);
    if (topics.length === 0) return setError('Bu ders için konu bulunamadı.');
    setLoading(true);
    try {
      const k = await ai.fetchDiagnosticKit({
        grade: defter.grade,
        subject: chosen,
        topics: topics.map((t) => ({ id: t.id, title: t.title })),
        prefs: { format: defter.prefs.format },
      });
      await repo.saveKit(k);
      setKit(k);
      setDiagDone(false);
      setStep('diag');
    } catch (e) {
      setError(e instanceof AiClientError ? e.message : API_HATA_METIN.AI_UNAVAILABLE);
    } finally {
      setLoading(false);
    }
  };

  const onDiagDone = async (answers: DiagAnswer[]) => {
    if (!kit) return;
    const scores = scoreKit(kit, answers);
    await update((d) => bump(applyDiagnosis(d, scores)));
    setDiagDone(true);
  };

  const startBridge = async () => {
    setError(null);
    const b = blocked();
    if (b) return setError(b);
    const topics = packTopics(defter.topics, chosen);
    if (topics.length === 0) return setError('Bu ders için konu bulunamadı.');
    setLoading(true);
    try {
      const days = daysAway(defter.trip.leftAt, defter.trip.returnedAt);
      const p = await ai.fetchTaskPack({
        grade: defter.grade,
        subject: chosen,
        phase: 'return',
        ...(days !== undefined ? { daysAway: days } : {}),
        topics: topics.map((t) => ({
          id: t.id,
          title: t.title,
          state: t.state,
          confidence: t.confidence,
        })),
        prefs: { format: defter.prefs.format, extraTime: defter.prefs.extraTime },
        recent: defter.tasks.recent.map((r) => ({ topicId: r.topicId, result: r.result })),
      });
      await repo.savePack(p);
      setPack(p);
      setActiveTask(null);
      setStep('bridge');
    } catch (e) {
      setError(e instanceof AiClientError ? e.message : API_HATA_METIN.AI_UNAVAILABLE);
    } finally {
      setLoading(false);
    }
  };

  const onTaskDone = async (result: TaskResult) => {
    if (!activeTask) return;
    await update((d) => bump(applyTaskResult(d, activeTask.taskId, activeTask.topicId, result)));
    setTaskDone(true);
  };

  const done = new Set(defter.tasks.recent.map((r) => r.taskId));

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <h1 className="text-3xl font-bold">Dönüş toparlama</h1>

      {!defter.trip.returnedAt && (
        <section className="space-y-3">
          <label htmlFor="donus-tarihi" className="block text-lg font-semibold">
            Dönüş tarihi
          </label>
          <input
            id="donus-tarihi"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-[52px] rounded-lg border-2 border-slate-500 px-3 text-lg"
          />
          <BigButton onClick={() => void recordReturn()}>Dönüşü kaydet</BigButton>
        </section>
      )}

      {baseline !== undefined && <DiffBand baseline={baseline} current={defter} />}

      {error && (
        <p role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 p-3 text-lg">
          {error}
        </p>
      )}

      {step === 'start' && (
        <section className="space-y-3">
          {defter.subjects.length > 1 && (
            <div role="group" aria-label="Ders" className="flex flex-wrap gap-2">
              {defter.subjects.map((s) => (
                <BigButton
                  key={s}
                  aria-pressed={chosen === s}
                  variant={chosen === s ? 'primary' : 'secondary'}
                  onClick={() => setSubject(s)}
                >
                  {SUBJECT_TEXT[s]}
                </BigButton>
              ))}
            </div>
          )}
          <p className="text-lg">
            Önce en fazla 4 konuluk kısa bir teşhis, sonra 3 görevlik köprü paketi.
          </p>
          <BigButton disabled={loading} onClick={() => void startDiag()}>
            Kısa teşhisi başlat
          </BigButton>
          <BigButton variant="secondary" disabled={loading} onClick={() => void startBridge()}>
            Teşhisi atla, köprü paketine geç
          </BigButton>
        </section>
      )}

      {step === 'diag' && kit && (
        <section className="space-y-3">
          <DiagnosisPlayer kit={kit} onDone={(a) => void onDiagDone(a)} />
          {diagDone && (
            <BigButton disabled={loading} onClick={() => void startBridge()}>
              Köprü paketine geç
            </BigButton>
          )}
        </section>
      )}

      {step === 'bridge' && pack && (
        <section className="space-y-3">
          {activeTask ? (
            <>
              <TaskPlayer
                task={activeTask}
                onDone={(r) => void onTaskDone(r)}
                onFlagged={() => setActiveTask(null)}
              />
              {taskDone && (
                <BigButton
                  onClick={() => {
                    setActiveTask(null);
                    setTaskDone(false);
                  }}
                >
                  Görev listesine dön
                </BigButton>
              )}
            </>
          ) : (
            <ul className="space-y-2">
              {pack.tasks.map((t) => (
                <li
                  key={t.taskId}
                  className="flex flex-wrap items-center gap-3 rounded-lg border p-3"
                >
                  <span className="min-w-0 flex-1 text-lg">
                    {t.title} · {t.minutes} dk
                  </span>
                  {done.has(t.taskId) ? (
                    <span className="text-lg font-semibold text-green-900">✓ Tamamlandı</span>
                  ) : (
                    <BigButton variant="secondary" onClick={() => setActiveTask(t)}>
                      Başla
                    </BigButton>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="space-y-2 border-t pt-4">
        <p className="text-lg">
          Bittiğinde güncel devir özetini hazırlayıp köydeki öğretmene QR ile verin.
        </p>
        {canSign ? (
          <TLink to="/ogretmen/duzenle">Devir özetini hazırla ve onayla</TLink>
        ) : (
          <p className="text-lg text-slate-700">
            Devir özetini ve onayı öğretmen kendi cihazında yapar.
          </p>
        )}
      </section>
    </main>
  );
}
