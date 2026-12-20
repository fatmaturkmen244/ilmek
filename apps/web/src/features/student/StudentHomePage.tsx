// Öğrenci ana ekranı: destek gereken 1-2 konu, bugünkü görev, Teşhis/Paket kısayolları, Dönüş yaptım.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bump, type MicroTask } from '@ilmek/shared';
import { ANA_EKRAN_METIN, DERS_AD, GOREV_METIN } from '../../app/metin';
import { useDefter, useRepo } from '../../store';
import { BigButton, IlmekMascot, IlmekStitchBadge, TopicRow, WelcomeSkyBackdrop } from '../../ui';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function StudentHomePage() {
  const navigate = useNavigate();
  const repo = useRepo();
  const { defter, update } = useDefter();

  const [todayTask, setTodayTask] = useState<MicroTask | null>(null);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnDate, setReturnDate] = useState(todayIsoDate());

  useEffect(() => {
    if (!defter) return;
    let alive = true;
    const completedIds = new Set(defter.tasks.recent.map((r) => r.taskId));
    void repo.getPacks().then(async (packs) => {
      for (const pack of packs) {
        for (const task of pack.tasks) {
          if (completedIds.has(task.taskId)) continue;
          const flagged = await repo.isFlagged(task.taskId);
          if (!flagged) {
            if (alive) setTodayTask(task);
            return;
          }
        }
      }
      if (alive) setTodayTask(null);
    });
    return () => {
      alive = false;
    };
  }, [defter, repo]);

  if (!defter) return null;

  const supportTopics = defter.topics.filter((t) => t.state === 'needs_support').slice(0, 2);
  const fallbackTopics =
    supportTopics.length > 0
      ? supportTopics
      : defter.topics.filter((t) => t.state === 'in_progress').slice(0, 2);

  const handleConfirmReturn = async () => {
    const parsedMs = Date.parse(`${returnDate}T12:00:00Z`);
    const returnedAt = Number.isNaN(parsedMs)
      ? Math.floor(Date.now() / 1000)
      : Math.floor(parsedMs / 1000);
    await update((d) =>
      bump({
        ...d,
        trip: {
          ...d.trip,
          phase: 'return',
          returnedAt,
        },
      }),
    );
    navigate('/ogretmen/donus');
  };

  return (
    <div className="space-y-5">
      <section
        className="relative overflow-hidden overflow-x-hidden rounded-3xl border-2 border-sky-200 bg-white p-5"
        data-testid="student-welcome-card"
      >
        <WelcomeSkyBackdrop />
        <div className="relative z-10 space-y-3">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-blue-800">
                {ANA_EKRAN_METIN.sinifBilgi(defter.grade)} ·{' '}
                {defter.subjects.map((s) => DERS_AD[s]).join(', ')}
              </p>
              <h1 className="mt-1 break-words text-2xl font-extrabold text-slate-950">
                {ANA_EKRAN_METIN.selam(defter.alias)}
              </h1>
            </div>
            <IlmekMascot className="h-20 w-20 shrink-0 sm:h-24 sm:w-24" />
          </div>
          <IlmekStitchBadge count={defter.tasks.total} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-950">
          {ANA_EKRAN_METIN.destekKonularBaslik}
        </h2>
        {fallbackTopics.length > 0 ? (
          <div className="space-y-2.5">
            {fallbackTopics.map((topic) => (
              <TopicRow key={topic.id} topic={topic} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border-2 border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700">
            {ANA_EKRAN_METIN.destekKonuYok}
          </p>
        )}
      </section>

      <section className="space-y-3 rounded-3xl border-2 border-slate-300 bg-white p-5">
        <h2 className="text-lg font-extrabold text-slate-950">
          {ANA_EKRAN_METIN.bugunkuGorevBaslik}
        </h2>
        {todayTask ? (
          <div className="space-y-3">
            <p className="text-base font-extrabold text-slate-900">{todayTask.title}</p>
            <p className="text-sm font-semibold text-slate-600">
              {todayTask.minutes} {GOREV_METIN.dakika}
            </p>
            <BigButton
              variant="primary"
              fullWidth
              icon="▶"
              onClick={() => navigate('/ogrenci/gorevler')}
              data-testid="home-start-task"
            >
              {GOREV_METIN.goreveBasla}
            </BigButton>
          </div>
        ) : (
          <p className="text-sm font-semibold text-slate-700">{ANA_EKRAN_METIN.bugunkuGorevYok}</p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-950">
          {ANA_EKRAN_METIN.kisayollarBaslik}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <BigButton
            variant="primary"
            fullWidth
            icon="🧭"
            onClick={() => navigate('/ogrenci/teshis')}
            data-testid="home-start-diagnosis"
          >
            {ANA_EKRAN_METIN.teshisKisayol}
          </BigButton>
          <BigButton
            variant="secondary"
            fullWidth
            icon="📦"
            onClick={() => navigate('/ogrenci/gorevler')}
            data-testid={todayTask ? undefined : 'home-start-task'}
          >
            {ANA_EKRAN_METIN.paketHazirlaKisayol}
          </BigButton>
        </div>
      </section>

      <section className="space-y-3 rounded-3xl border-2 border-slate-300 bg-white p-5">
        <h2 className="text-lg font-extrabold text-slate-950">{ANA_EKRAN_METIN.donusBaslik}</h2>
        <p className="text-sm text-slate-700">{ANA_EKRAN_METIN.donusAciklama}</p>
        {!returnOpen ? (
          <BigButton
            variant="secondary"
            fullWidth
            icon="🏡"
            onClick={() => setReturnOpen(true)}
            data-testid="return-start-button"
          >
            {ANA_EKRAN_METIN.donusDugme}
          </BigButton>
        ) : (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label htmlFor="return-date" className="block text-sm font-bold text-slate-900">
              {ANA_EKRAN_METIN.donusTarihEtiket}
            </label>
            <input
              id="return-date"
              type="date"
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className="min-h-[52px] w-full rounded-xl border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <BigButton variant="secondary" fullWidth onClick={() => setReturnOpen(false)}>
                Vazgeç
              </BigButton>
              <BigButton
                variant="primary"
                fullWidth
                onClick={() => void handleConfirmReturn()}
                data-testid="return-confirm-button"
              >
                {ANA_EKRAN_METIN.donusOnayla}
              </BigButton>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
