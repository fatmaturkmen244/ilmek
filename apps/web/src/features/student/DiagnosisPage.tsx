// B-02 Teşhis akışı sayfası: çevrimiçi kit çek → kaydet → çevrimdışı oyna → scoreKit + applyDiagnosis + bump.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LIMITS,
  applyDiagnosis,
  bump,
  scoreKit,
  type DiagAnswer,
  type DiagKit,
  type Subject,
  type TopicEntry,
} from '@ilmek/shared';
import { DERS_AD, TESHIS_METIN } from '../../app/metin';
import { useOnlineStatus } from '../../pwa/useOnlineStatus';
import { AiClientError, useAiClient, useDefter, useRepo, useSettings } from '../../store';
import { BigButton, ReviewBadge } from '../../ui';
import { DiagnosisPlayer } from '../player';

function pickPriorityTopics(topics: TopicEntry[], subject: Subject): TopicEntry[] {
  const rank: Record<TopicEntry['state'], number> = {
    needs_support: 0,
    not_measured: 1,
    in_progress: 2,
    mastered: 3,
  };
  return topics
    .filter((t) => t.subject === subject)
    .sort((a, b) => rank[a.state] - rank[b.state])
    .slice(0, LIMITS.diagTopicsMax);
}

export function DiagnosisPage() {
  const navigate = useNavigate();
  const repo = useRepo();
  const { defter, update } = useDefter();
  const { settings } = useSettings();
  const aiClient = useAiClient();
  const online = useOnlineStatus();

  const [kits, setKits] = useState<DiagKit[]>([]);
  const [activeKit, setActiveKit] = useState<DiagKit | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject>(
    defter?.subjects[0] ?? 'matematik',
  );

  useEffect(() => {
    let alive = true;
    void repo.getKits().then((saved) => {
      if (alive) setKits(saved);
    });
    return () => {
      alive = false;
    };
  }, [repo]);

  if (!defter) {
    return (
      <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
        <h1 className="text-xl font-extrabold text-slate-950">{TESHIS_METIN.baslik}</h1>
        <p className="text-base text-slate-700">{TESHIS_METIN.konuYok}</p>
        <BigButton variant="primary" fullWidth onClick={() => navigate('/')}>
          {TESHIS_METIN.anaEkranaDon}
        </BigButton>
      </section>
    );
  }

  const handleGenerateKit = async () => {
    setError(null);
    const chosenTopics = pickPriorityTopics(defter.topics, selectedSubject);
    if (chosenTopics.length === 0) {
      setError(TESHIS_METIN.konuYok);
      return;
    }
    if (!online) {
      setError(TESHIS_METIN.cevrimdisiKitYok);
      return;
    }
    if (!settings.consent || !settings.aiEnabled) {
      setError(TESHIS_METIN.yzKapaliKitYok);
      return;
    }

    setLoading(true);
    try {
      const kit = await aiClient.fetchDiagnosticKit({
        grade: defter.grade,
        subject: selectedSubject,
        topics: chosenTopics.map((t) => ({ id: t.id, title: t.title })),
        prefs: { format: defter.prefs.format },
      });
      await repo.saveKit(kit);
      setKits((prev) => [kit, ...prev.filter((k) => k.kitId !== kit.kitId)]);
      setActiveKit(kit);
      setDone(false);
    } catch (err) {
      setError(err instanceof AiClientError ? err.message : TESHIS_METIN.cevrimdisiKitYok);
    } finally {
      setLoading(false);
    }
  };

  const handleDone = async (answers: DiagAnswer[]) => {
    if (!activeKit) return;
    const scores = scoreKit(activeKit, answers);
    await update((d) => bump(applyDiagnosis(d, scores)));
    setDone(true);
  };

  if (activeKit) {
    return (
      <div className="space-y-4">
        <DiagnosisPlayer kit={activeKit} onDone={(answers) => void handleDone(answers)} />
        {done ? (
          <div className="flex flex-col gap-3 sm:flex-row">
            <BigButton variant="primary" fullWidth onClick={() => navigate('/ogrenci/gorevler')}>
              {TESHIS_METIN.gorevlereGit}
            </BigButton>
            <BigButton variant="secondary" fullWidth onClick={() => navigate('/')}>
              {TESHIS_METIN.anaEkranaDon}
            </BigButton>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
        <h1 className="text-2xl font-extrabold text-slate-950">{TESHIS_METIN.baslik}</h1>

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
          onClick={() => void handleGenerateKit()}
          data-testid="generate-kit-button"
        >
          {loading ? TESHIS_METIN.kitHazirlaniyor : TESHIS_METIN.kitOlusturDugme}
        </BigButton>
      </section>

      {kits.length > 0 ? (
        <section className="space-y-3">
          <p className="text-sm font-bold text-slate-700">{TESHIS_METIN.hazirKitAciklama}</p>
          {kits.map((kit) => (
            <div
              key={kit.kitId}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-300 bg-white p-4"
            >
              <div>
                <p className="text-base font-extrabold text-slate-950">
                  {kit.grade}. Sınıf — {DERS_AD[kit.subject]}
                </p>
                <div className="mt-1">
                  <ReviewBadge status={kit.reviewStatus} />
                </div>
              </div>
              <BigButton
                variant="secondary"
                onClick={() => {
                  setActiveKit(kit);
                  setDone(false);
                }}
              >
                {TESHIS_METIN.oynamayaBasla}
              </BigButton>
            </div>
          ))}
        </section>
      ) : !online ? (
        <p className="rounded-2xl border-2 border-amber-700 bg-amber-50 p-4 text-sm font-bold text-amber-950">
          {TESHIS_METIN.cevrimdisiKitYok}
        </p>
      ) : null}
    </div>
  );
}
