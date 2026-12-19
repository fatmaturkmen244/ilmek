// B-04 Görev paketi akışı: çevrimiçi paket hazırla → kaydet → çevrimdışı oyna → applyTaskResult + bump.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LIMITS,
  applyTaskResult,
  bump,
  type MicroTask,
  type Subject,
  type TaskPack,
  type TaskResult,
} from '@ilmek/shared';
import { DERS_AD, GOREV_METIN } from '../../app/metin';
import { useOnlineStatus } from '../../pwa/useOnlineStatus';
import { AiClientError, useAiClient, useDefter, useRepo, useSettings } from '../../store';
import { BigButton, ReviewBadge, Toast } from '../../ui';
import { TaskPlayer } from '../player';

function computeDaysAway(leftAt?: number): number | undefined {
  if (!leftAt) return undefined;
  const nowSec = Math.floor(Date.now() / 1000);
  const days = Math.floor(Math.max(0, nowSec - leftAt) / 86400);
  return Math.min(366, days);
}

export function TasksPage() {
  const navigate = useNavigate();
  const repo = useRepo();
  const { defter, update } = useDefter();
  const { settings } = useSettings();
  const aiClient = useAiClient();
  const online = useOnlineStatus();

  const [packs, setPacks] = useState<TaskPack[]>([]);
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [activeTask, setActiveTask] = useState<MicroTask | null>(null);
  const [taskDone, setTaskDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject>(
    defter?.subjects[0] ?? 'matematik',
  );

  useEffect(() => {
    let alive = true;
    void repo.getPacks().then(async (saved) => {
      if (!alive) return;
      setPacks(saved);
      const allIds = saved.flatMap((p) => p.tasks.map((t) => t.taskId));
      const checks = await Promise.all(
        allIds.map(async (id) => ({ id, flagged: await repo.isFlagged(id) })),
      );
      if (alive) {
        setFlaggedIds(new Set(checks.filter((c) => c.flagged).map((c) => c.id)));
      }
    });
    return () => {
      alive = false;
    };
  }, [repo]);

  if (!defter) {
    return (
      <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
        <h1 className="text-xl font-extrabold text-slate-950">{GOREV_METIN.baslik}</h1>
        <BigButton variant="primary" fullWidth onClick={() => navigate('/')}>
          Ana Ekrana Dön
        </BigButton>
      </section>
    );
  }

  const completedTaskIds = new Set(defter.tasks.recent.map((r) => r.taskId));

  const handlePreparePack = async () => {
    setError(null);
    if (!online) {
      setError(GOREV_METIN.cevrimdisiPaketYok);
      return;
    }
    if (!settings.consent || !settings.aiEnabled) {
      setError(GOREV_METIN.yzKapaliPaketYok);
      return;
    }

    const subjectTopics = defter.topics
      .filter((t) => t.subject === selectedSubject)
      .slice(0, LIMITS.taskPackTopicsMax);

    if (subjectTopics.length === 0) {
      setError('Bu ders için konu bulunamadı.');
      return;
    }

    setLoading(true);
    try {
      const daysAway = computeDaysAway(defter.trip.leftAt);
      const pack = await aiClient.fetchTaskPack({
        grade: defter.grade,
        subject: selectedSubject,
        phase: defter.trip.phase,
        ...(daysAway !== undefined ? { daysAway } : {}),
        topics: subjectTopics.map((t) => ({
          id: t.id,
          title: t.title,
          state: t.state,
          confidence: t.confidence,
        })),
        prefs: { format: defter.prefs.format, extraTime: defter.prefs.extraTime },
        recent: defter.tasks.recent.map((r) => ({ topicId: r.topicId, result: r.result })),
      });
      await repo.savePack(pack);
      setPacks((prev) => [pack, ...prev.filter((p) => p.packId !== pack.packId)]);
    } catch (err) {
      setError(err instanceof AiClientError ? err.message : GOREV_METIN.cevrimdisiPaketYok);
    } finally {
      setLoading(false);
    }
  };

  const handleTaskDone = async (result: TaskResult) => {
    if (!activeTask) return;
    await update((d) => bump(applyTaskResult(d, activeTask.taskId, activeTask.topicId, result)));
    setTaskDone(true);
  };

  const handleFlagged = (taskId: string) => {
    setFlaggedIds((prev) => new Set([...prev, taskId]));
    setActiveTask(null);
    setToast(GOREV_METIN.hataBildirildi);
  };

  if (activeTask) {
    return (
      <div className="space-y-4">
        <TaskPlayer
          task={activeTask}
          onDone={(res) => void handleTaskDone(res)}
          onFlagged={handleFlagged}
        />
        {taskDone ? (
          <BigButton
            variant="primary"
            fullWidth
            onClick={() => {
              setActiveTask(null);
              setTaskDone(false);
            }}
          >
            Görev Listesine Dön
          </BigButton>
        ) : (
          <BigButton
            variant="ghost"
            fullWidth
            onClick={() => {
              setActiveTask(null);
              setTaskDone(false);
            }}
          >
            Listeye Dön
          </BigButton>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
        <h1 className="text-2xl font-extrabold text-slate-950">{GOREV_METIN.baslik}</h1>
        <p className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-950">
          ✨ {GOREV_METIN.oneriNotu}
        </p>

        {defter.subjects.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {defter.subjects.map((subj) => (
              <BigButton
                key={subj}
                variant={selectedSubject === subj ? 'primary' : 'secondary'}
                onClick={() => setSelectedSubject(subj)}
              >
                {DERS_AD[subj]}
              </BigButton>
            ))}
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-2xl border-2 border-amber-700 bg-amber-50 p-4 text-sm font-bold text-amber-950"
          >
            {error}
          </p>
        ) : null}

        <BigButton
          variant="primary"
          fullWidth
          disabled={loading}
          onClick={() => void handlePreparePack()}
          data-testid="prepare-pack-button"
        >
          {loading ? GOREV_METIN.paketHazirlaniyor : GOREV_METIN.paketHazirla}
        </BigButton>
      </section>

      {packs.length === 0 ? (
        <p className="rounded-2xl border-2 border-slate-300 bg-white p-5 text-sm font-semibold text-slate-700">
          {online ? GOREV_METIN.hazirPaketYok : GOREV_METIN.cevrimdisiPaketYok}
        </p>
      ) : (
        <div className="space-y-4">
          {packs.map((pack) => {
            const visibleTasks = pack.tasks.filter((t) => !flaggedIds.has(t.taskId));
            if (visibleTasks.length === 0) return null;
            return (
              <section
                key={pack.packId}
                className="space-y-3 rounded-3xl border-2 border-slate-300 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-slate-950">
                    {pack.grade}. Sınıf — {DERS_AD[pack.subject]}
                  </h2>
                  <ReviewBadge status={pack.reviewStatus} />
                </div>
                <div className="space-y-2.5">
                  {visibleTasks.map((task) => {
                    const isDone = completedTaskIds.has(task.taskId);
                    return (
                      <div
                        key={task.taskId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-slate-50 p-4"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-extrabold text-slate-900">{task.title}</p>
                          <p className="text-xs font-bold text-slate-600">
                            {task.minutes} {GOREV_METIN.dakika}
                            {isDone ? ` · ✓ ${GOREV_METIN.tamamlandiRozet}` : ''}
                          </p>
                        </div>
                        <BigButton
                          variant={isDone ? 'secondary' : 'primary'}
                          onClick={() => {
                            setActiveTask(task);
                            setTaskDone(false);
                          }}
                        >
                          {GOREV_METIN.goreveBasla}
                        </BigButton>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Toast message={toast} tone="info" onClose={() => setToast(null)} />
    </div>
  );
}
