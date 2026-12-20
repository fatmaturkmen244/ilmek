// A-05: Kurulum ve Mod 0 (öğretmensiz başlangıç, hazır öğrenci/demo yok).
import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DEFAULT_ENABLED_SUBJECTS,
  GRADE_MAX,
  GRADE_MIN,
  LIMITS,
  SubjectSchema,
  type FormatPref,
  type Subject,
  type TopicEntry,
  type YolDefteriV1,
} from '@ilmek/shared';
import {
  ANLATIM_TERCIH_METIN,
  DERS_AD,
  ILMEK_YOLU_METIN,
  KURULUM_METIN,
  RIZA_METIN,
  SES_METIN,
} from '../../app/metin';
import { useSpeech } from '../../pwa/tts';
import { useOnlineStatus } from '../../pwa/useOnlineStatus';
import { AiClientError, useAiClient, useAppStore, useRepo, useSettings } from '../../store';
import {
  BigButton,
  FormatPrefIcon,
  PrivacyNote,
  ProgressDots,
  VoiceWave,
  WelcomePathIllustration,
} from '../../ui';
import { IlmekYoluScene } from './IlmekYoluScene';
import { WelcomeDecor } from './WelcomeDecor';

type StepId = 'welcome' | 'consent' | 'alias' | 'grade' | 'subjects' | 'prefs' | 'map';
const STEPS: StepId[] = ['welcome', 'consent', 'alias', 'grade', 'subjects', 'prefs', 'map'];
const GRADES = Array.from({ length: GRADE_MAX - GRADE_MIN + 1 }, (_, i) => GRADE_MIN + i);
const FORMATS: FormatPref[] = ['visual', 'example', 'steps'];

function getEnabledSubjects(): Subject[] {
  const raw = import.meta.env.VITE_ENABLED_SUBJECTS as string | undefined;
  if (!raw) return [...DEFAULT_ENABLED_SUBJECTS];
  const parsed = raw
    .split(',')
    .map((s) => s.trim())
    .map((s) => SubjectSchema.safeParse(s))
    .filter((r) => r.success)
    .map((r) => r.data);
  return parsed.length > 0 ? parsed : [...DEFAULT_ENABLED_SUBJECTS];
}

function generateDefterId(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const repo = useRepo();
  const { settings, save: saveSettings } = useSettings();
  const aiClient = useAiClient();
  const online = useOnlineStatus();
  const speech = useSpeech();

  const enabledSubjects = useMemo(() => getEnabledSubjects(), []);

  const [stepIndex, setStepIndex] = useState(0);
  const [consentChecked, setConsentChecked] = useState(settings.consent);
  // KR-5: YZ varsayılan KAPALI
  const [aiEnabledChecked, setAiEnabledChecked] = useState(settings.aiEnabled);
  const [alias, setAlias] = useState('');
  const [aliasError, setAliasError] = useState<string | null>(null);
  const [grade, setGrade] = useState<number>(3);
  const [subjects, setSubjects] = useState<Subject[]>([enabledSubjects[0] ?? 'matematik']);
  const [format, setFormat] = useState<FormatPref>('visual');
  const [tts, setTts] = useState(true);
  const [extraTime, setExtraTime] = useState(false);

  const [loadingMap, setLoadingMap] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [pendingDefter, setPendingDefter] = useState<YolDefteriV1 | null>(null);
  const [loadedTopicCount, setLoadedTopicCount] = useState(0);

  const step = STEPS[stepIndex] ?? 'welcome';

  const toggleSubject = (subj: Subject) => {
    setSubjects((prev) => {
      if (prev.includes(subj)) {
        return prev.length > 1 ? prev.filter((s) => s !== subj) : prev;
      }
      return [...prev, subj];
    });
  };

  const fetchMapsAndCreateDefter = useCallback(async () => {
    setMapError(null);
    if (!online) {
      setMapError(KURULUM_METIN.internetGerekliAciklama);
      return;
    }
    if (!consentChecked || !aiEnabledChecked) {
      setMapError(KURULUM_METIN.yzKapaliUyari);
      return;
    }

    setLoadingMap(true);
    try {
      await saveSettings({
        consent: consentChecked,
        aiEnabled: aiEnabledChecked,
        role: 'student',
      });

      const now = Math.floor(Date.now() / 1000);
      const topics: TopicEntry[] = [];

      for (const subj of subjects) {
        let map = await repo.getMap(grade, subj);
        if (!map) {
          map = await aiClient.fetchCurriculumMap({ grade, subject: subj });
          await repo.saveMap(map);
        }
        for (const t of map.topics) {
          if (topics.length >= LIMITS.topicsMax) break;
          topics.push({
            id: t.id,
            title: t.title,
            subject: subj,
            state: 'not_measured',
            confidence: 0,
            evidenceCount: 0,
            source: 'ai_draft',
            at: now,
          });
        }
      }

      const newDefter: YolDefteriV1 = {
        v: 1,
        id: generateDefterId(),
        alias: alias.trim(),
        grade,
        subjects,
        prefs: { format, tts, extraTime },
        topics,
        tasks: { total: 0, recent: [] },
        trip: { phase: 'before', routeCodes: [] },
        handoff: {
          lines: ['', ''],
          status: 'none',
          origin: 'template',
        },
        noteTags: [],
        rev: 1,
        parentRev: 0,
        updatedAt: now,
      };

      // Önce IndexedDB'ye kaydet; Zustand'ı kullanıcı "Teşhise Başla" veya "Ana Ekrana Geç"
      // dediğinde güncelle ki MEB uyarısı ve kurulum özeti ekranı görünmeden kapanmasın.
      await repo.saveActive(newDefter);
      setLoadedTopicCount(topics.length);
      setPendingDefter(newDefter);
    } catch (err) {
      if (err instanceof AiClientError) {
        setMapError(err.message);
      } else {
        setMapError(KURULUM_METIN.internetGerekliAciklama);
      }
    } finally {
      setLoadingMap(false);
    }
  }, [
    online,
    consentChecked,
    aiEnabledChecked,
    saveSettings,
    subjects,
    repo,
    grade,
    aiClient,
    alias,
    format,
    tts,
    extraTime,
  ]);

  const handleNextFromConsent = async () => {
    await saveSettings({
      consent: consentChecked,
      aiEnabled: consentChecked ? aiEnabledChecked : false,
      role: 'student',
    });
    setStepIndex((i) => i + 1);
  };

  const handleNextFromAlias = () => {
    const trimmed = alias.trim();
    if (!trimmed) {
      setAliasError(KURULUM_METIN.rumuzHataBos);
      return;
    }
    if (trimmed.length > LIMITS.aliasMax) {
      setAliasError(KURULUM_METIN.rumuzHataUzun);
      return;
    }
    setAliasError(null);
    setStepIndex((i) => i + 1);
  };

  const handleGoToMapStep = () => {
    setStepIndex(STEPS.indexOf('map'));
    void fetchMapsAndCreateDefter();
  };

  return (
    <div className="space-y-5">
      <ProgressDots total={STEPS.length} current={stepIndex} label="Kurulum ilerlemesi" />

      {step === 'welcome' ? (
        <section className="ilmek-card-enter relative space-y-5 overflow-hidden rounded-3xl border-2 border-sky-200 bg-gradient-to-b from-sky-50 via-white to-amber-50 p-6">
          <WelcomeDecor />
          <div className="relative z-10 flex items-center gap-3">
            <img src="/icon.svg" alt="" className="h-14 w-14 -rotate-6 rounded-2xl shadow-md" />
            <h1 className="text-[1.7rem] font-extrabold leading-tight text-slate-950">
              {KURULUM_METIN.karsilamaBaslik}{' '}
              <span aria-hidden="true" className="ilmek-wave-hand inline-block">
                👋
              </span>
            </h1>
          </div>
          <div className="relative z-10">
            <WelcomePathIllustration />
          </div>
          <p className="relative z-10 text-base font-semibold leading-relaxed text-slate-800">
            {KURULUM_METIN.karsilamaAciklama}
          </p>
          <BigButton
            variant="primary"
            fullWidth
            icon="➜"
            onClick={() => setStepIndex(1)}
            className="ilmek-candy-button relative z-10 text-lg"
            data-testid="onboarding-start"
          >
            {KURULUM_METIN.baslaDugme}
          </BigButton>
          <p className="relative z-10 flex items-center justify-center gap-1.5 text-center text-sm font-bold text-slate-600">
            <span aria-hidden="true" className="ilmek-hint-bounce inline-block">
              ↓
            </span>
            {ILMEK_YOLU_METIN.kaydirIpucu}
          </p>
        </section>
      ) : null}

      {step === 'welcome' ? <IlmekYoluScene onStart={() => setStepIndex(1)} /> : null}

      {step === 'consent' ? (
        <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
          <h1 className="text-xl font-extrabold text-slate-950">{RIZA_METIN.baslik}</h1>
          <PrivacyNote />

          <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border-2 border-slate-300 bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => {
                const next = e.target.checked;
                setConsentChecked(next);
                if (!next) setAiEnabledChecked(false);
              }}
              className="h-6 w-6 shrink-0 accent-blue-700"
              data-testid="consent-checkbox"
            />
            <span className="text-base font-bold text-slate-900">{RIZA_METIN.onayEtiketi}</span>
          </label>

          <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border-2 border-slate-300 bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={aiEnabledChecked}
              disabled={!consentChecked}
              onChange={(e) => setAiEnabledChecked(e.target.checked)}
              className="h-6 w-6 shrink-0 accent-blue-700 disabled:opacity-50"
              data-testid="ai-enable-checkbox"
            />
            <span className="text-base font-bold text-slate-900">{RIZA_METIN.yzAcEtiketi}</span>
          </label>

          {!aiEnabledChecked ? (
            <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-semibold text-amber-950">
              {RIZA_METIN.yzKapaliNot}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <BigButton variant="secondary" fullWidth onClick={() => setStepIndex((i) => i - 1)}>
              {KURULUM_METIN.geriDugme}
            </BigButton>
            <BigButton
              variant="primary"
              fullWidth
              disabled={!consentChecked}
              onClick={() => void handleNextFromConsent()}
              data-testid="consent-continue"
            >
              {KURULUM_METIN.devamDugme}
            </BigButton>
          </div>
        </section>
      ) : null}

      {step === 'alias' ? (
        <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
          <h1 className="text-xl font-extrabold text-slate-950">{KURULUM_METIN.rumuzBaslik}</h1>
          <p className="rounded-2xl border border-amber-700 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-950">
            ⚠ {KURULUM_METIN.rumuzUyari}
          </p>
          <div>
            <label htmlFor="alias-input" className="block text-sm font-bold text-slate-900">
              {KURULUM_METIN.rumuzEtiket}
            </label>
            <input
              id="alias-input"
              type="text"
              maxLength={LIMITS.aliasMax}
              value={alias}
              onChange={(e) => {
                setAlias(e.target.value);
                setAliasError(null);
              }}
              placeholder={KURULUM_METIN.rumuzOrnek}
              autoComplete="off"
              className="mt-1.5 min-h-[56px] w-full rounded-2xl border-2 border-slate-400 bg-white px-4 text-lg font-bold text-slate-950"
              data-testid="alias-input"
            />
            <p className="mt-1 text-right text-xs font-semibold text-slate-600">
              {alias.trim().length} / {LIMITS.aliasMax}
            </p>
            {aliasError ? (
              <p role="alert" className="mt-1 text-sm font-bold text-red-800">
                {aliasError}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <BigButton variant="secondary" fullWidth onClick={() => setStepIndex((i) => i - 1)}>
              {KURULUM_METIN.geriDugme}
            </BigButton>
            <BigButton
              variant="primary"
              fullWidth
              onClick={handleNextFromAlias}
              data-testid="alias-continue"
            >
              {KURULUM_METIN.devamDugme}
            </BigButton>
          </div>
        </section>
      ) : null}

      {step === 'grade' ? (
        <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
          <h1 className="text-xl font-extrabold text-slate-950">{KURULUM_METIN.sinifBaslik}</h1>
          <p className="text-sm font-semibold text-slate-700">{KURULUM_METIN.sinifAciklama}</p>
          <div className="grid grid-cols-4 gap-3">
            {GRADES.map((g) => (
              <BigButton
                key={g}
                variant={grade === g ? 'primary' : 'secondary'}
                onClick={() => setGrade(g)}
                aria-pressed={grade === g}
                data-testid={`grade-${g}`}
              >
                {g}
              </BigButton>
            ))}
          </div>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <BigButton variant="secondary" fullWidth onClick={() => setStepIndex((i) => i - 1)}>
              {KURULUM_METIN.geriDugme}
            </BigButton>
            <BigButton
              variant="primary"
              fullWidth
              onClick={() => setStepIndex((i) => i + 1)}
              data-testid="grade-continue"
            >
              {KURULUM_METIN.devamDugme}
            </BigButton>
          </div>
        </section>
      ) : null}

      {step === 'subjects' ? (
        <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
          <h1 className="text-xl font-extrabold text-slate-950">{KURULUM_METIN.dersBaslik}</h1>
          <p className="text-sm font-semibold text-slate-700">{KURULUM_METIN.dersAciklama}</p>
          <div className="space-y-3">
            {enabledSubjects.map((subj) => {
              const selected = subjects.includes(subj);
              return (
                <BigButton
                  key={subj}
                  variant={selected ? 'primary' : 'secondary'}
                  fullWidth
                  icon={selected ? '✓' : '○'}
                  aria-pressed={selected}
                  onClick={() => toggleSubject(subj)}
                  data-testid={`subject-${subj}`}
                >
                  {DERS_AD[subj]}
                </BigButton>
              );
            })}
          </div>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <BigButton variant="secondary" fullWidth onClick={() => setStepIndex((i) => i - 1)}>
              {KURULUM_METIN.geriDugme}
            </BigButton>
            <BigButton
              variant="primary"
              fullWidth
              onClick={() => setStepIndex((i) => i + 1)}
              data-testid="subjects-continue"
            >
              {KURULUM_METIN.devamDugme}
            </BigButton>
          </div>
        </section>
      ) : null}

      {step === 'prefs' ? (
        <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-extrabold text-slate-950">{KURULUM_METIN.tercihBaslik}</h1>
            <button
              type="button"
              onClick={() =>
                speech.speaking ? speech.stop() : speech.speak(KURULUM_METIN.tercihBaslik)
              }
              className={[
                'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-blue-700 bg-blue-50 px-3 text-sm font-bold text-blue-900 cursor-pointer',
                speech.speaking ? 'ilmek-voice-pulse' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {speech.speaking ? (
                <>
                  <VoiceWave />
                  <span>{SES_METIN.durdur}</span>
                </>
              ) : (
                <span>🔊 {SES_METIN.dinle}</span>
              )}
            </button>
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-bold text-slate-800">{KURULUM_METIN.tercihAnlatimBaslik}</p>
            {FORMATS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                aria-pressed={format === f}
                className={[
                  'flex min-h-[60px] w-full items-center gap-3.5 rounded-2xl border-2 px-4 py-3 text-left transition-colors cursor-pointer',
                  format === f
                    ? 'border-blue-800 bg-blue-700 text-white'
                    : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-50',
                ].join(' ')}
              >
                <FormatPrefIcon format={f} selected={format === f} />
                <span className="flex flex-col">
                  <span className="text-base font-extrabold">{ANLATIM_TERCIH_METIN[f].baslik}</span>
                  <span
                    className={`text-xs font-medium ${format === f ? 'text-blue-100' : 'text-slate-600'}`}
                  >
                    {ANLATIM_TERCIH_METIN[f].aciklama}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border-2 border-slate-300 bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={tts}
              onChange={(e) => setTts(e.target.checked)}
              className="h-6 w-6 shrink-0 accent-blue-700"
            />
            <span className="text-base font-bold text-slate-900">{KURULUM_METIN.tercihSesli}</span>
          </label>

          <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border-2 border-slate-300 bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={extraTime}
              onChange={(e) => setExtraTime(e.target.checked)}
              className="h-6 w-6 shrink-0 accent-blue-700"
            />
            <span className="text-base font-bold text-slate-900">{KURULUM_METIN.tercihEkSure}</span>
          </label>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <BigButton variant="secondary" fullWidth onClick={() => setStepIndex((i) => i - 1)}>
              {KURULUM_METIN.geriDugme}
            </BigButton>
            <BigButton
              variant="primary"
              fullWidth
              onClick={handleGoToMapStep}
              data-testid="prefs-finish"
            >
              {KURULUM_METIN.devamDugme}
            </BigButton>
          </div>
        </section>
      ) : null}

      {step === 'map' ? (
        <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
          {loadingMap ? (
            <div className="space-y-3 py-4 text-center">
              <h1 className="text-xl font-extrabold text-slate-950">
                {KURULUM_METIN.haritaBaslik}
              </h1>
              <p className="text-base font-semibold text-slate-700">
                {KURULUM_METIN.haritaHazirlaniyor}
              </p>
            </div>
          ) : pendingDefter ? (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-emerald-900">
                ✓ {KURULUM_METIN.haritaHazirBaslik}
              </h1>
              <p className="text-base text-slate-800">
                {KURULUM_METIN.haritaHazirAciklama} ({loadedTopicCount} konu kaydedildi)
              </p>
              <p className="rounded-2xl border border-slate-300 bg-slate-100 px-4 py-3 text-xs font-semibold text-slate-700">
                ℹ {KURULUM_METIN.haritaUyarisi}
              </p>
              <div className="space-y-3 pt-2">
                <BigButton
                  variant="primary"
                  fullWidth
                  icon="➜"
                  onClick={() => {
                    useAppStore.getState().setDefter(pendingDefter);
                    navigate('/ogrenci/teshis');
                  }}
                >
                  {KURULUM_METIN.teshiseBasla}
                </BigButton>
                <BigButton
                  variant="secondary"
                  fullWidth
                  onClick={() => {
                    useAppStore.getState().setDefter(pendingDefter);
                    navigate('/');
                  }}
                >
                  {KURULUM_METIN.anaEkranaGit}
                </BigButton>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h1 className="text-xl font-extrabold text-slate-950">
                {!online ? KURULUM_METIN.internetGerekliBaslik : KURULUM_METIN.haritaBaslik}
              </h1>
              <p
                role="alert"
                className="rounded-2xl border-2 border-amber-700 bg-amber-50 p-4 text-base font-semibold text-amber-950"
              >
                {mapError ?? KURULUM_METIN.internetGerekliAciklama}
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <BigButton
                  variant="secondary"
                  fullWidth
                  onClick={() => setStepIndex(STEPS.indexOf('consent'))}
                >
                  {KURULUM_METIN.geriDugme}
                </BigButton>
                <BigButton
                  variant="primary"
                  fullWidth
                  onClick={() => void fetchMapsAndCreateDefter()}
                >
                  {KURULUM_METIN.tekrarDene}
                </BigButton>
              </div>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
