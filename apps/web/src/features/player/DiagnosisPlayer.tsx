// B-02: DiagnosisPlayer — planNextItem ile çevrimdışı tek soru akışı, olumsuz skor yok.
import { useEffect, useMemo, useState } from 'react';
import { planNextItem, type DiagAnswer, type DiagKit } from '@ilmek/shared';
import { SES_METIN, TESHIS_METIN } from '../../app/metin';
import { useSpeech } from '../../pwa/tts';
import {
  BalloonCelebration,
  BigButton,
  CelebrationBurst,
  ProgressDots,
  ReviewBadge,
  VoiceWave,
} from '../../ui';

export interface DiagnosisPlayerProps {
  kit: DiagKit;
  onDone: (answers: DiagAnswer[]) => void | Promise<void>;
}

export function DiagnosisPlayer({ kit, onDone }: DiagnosisPlayerProps) {
  const [answers, setAnswers] = useState<DiagAnswer[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [completed, setCompleted] = useState(false);
  const speech = useSpeech();

  useEffect(() => {
    if (!saving) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [saving]);

  const totalTopics = useMemo(() => new Set(kit.items.map((i) => i.topicId)).size, [kit.items]);
  const currentItem = useMemo(
    () => (completed ? null : planNextItem(kit, answers)),
    [kit, answers, completed],
  );

  const answeredTopicCount = useMemo(() => {
    const answeredIds = new Set(answers.map((a) => a.itemId));
    const doneTopics = new Set(
      kit.items.filter((i) => answeredIds.has(i.itemId)).map((i) => i.topicId),
    );
    return Math.min(totalTopics - 1, doneTopics.size);
  }, [answers, kit.items, totalTopics]);

  const handleChoose = async (chosen: 0 | 1 | 2) => {
    if (!currentItem || saving || completed) return;
    speech.stop();
    const nextAnswers: DiagAnswer[] = [...answers, { itemId: currentItem.itemId, chosen }];
    setAnswers(nextAnswers);
    const nextItem = planNextItem(kit, nextAnswers);
    if (!nextItem) {
      setCompleted(true);
      setSaving(true);
      try {
        await onDone(nextAnswers);
        setSaved(true);
      } finally {
        setSaving(false);
      }
    }
  };

  if (completed || !currentItem) {
    return (
      <section
        className="ilmek-success-glow relative space-y-4 overflow-hidden rounded-3xl border-2 border-emerald-700 bg-emerald-50 p-6 text-center"
        data-testid="diagnosis-complete"
        data-saved={saved ? 'true' : 'false'}
      >
        <BalloonCelebration />
        <div className="relative z-10 space-y-3">
          <CelebrationBurst variant="star" />
          <h2 className="text-2xl font-extrabold text-emerald-950">
            {TESHIS_METIN.tamamlandiBaslik}
          </h2>
          <p className="text-base font-semibold text-emerald-900">
            {saving ? 'Yanıtların cihazına kaydediliyor...' : TESHIS_METIN.tamamlandiAciklama}
          </p>
        </div>
      </section>
    );
  }

  const spokenText = [
    currentItem.passage ?? '',
    currentItem.stem,
    ...currentItem.options.map((opt, idx) => `${idx + 1}. seçenek: ${opt}`),
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <section
      className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-5"
      data-testid="diagnosis-player"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReviewBadge status={kit.reviewStatus} />
        <button
          type="button"
          onClick={() => (speech.speaking ? speech.stop() : speech.speak(spokenText))}
          className={[
            'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-blue-700 bg-blue-50 px-3.5 text-sm font-bold text-blue-900 hover:bg-blue-100 cursor-pointer',
            speech.speaking ? 'ilmek-voice-pulse' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          data-testid="diagnosis-listen"
        >
          {speech.speaking ? (
            <>
              <VoiceWave />
              <span>{TESHIS_METIN.dur}</span>
            </>
          ) : (
            <span>🔊 {TESHIS_METIN.dinle}</span>
          )}
        </button>
      </div>

      <ProgressDots
        total={Math.max(1, totalTopics)}
        current={answeredTopicCount}
        label="Keşif ilerlemesi"
      />

      {speech.showFallbackNotice ? (
        <p className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-950">
          {SES_METIN.destekYokUyari}
        </p>
      ) : null}

      <div key={currentItem.itemId} className="ilmek-card-enter space-y-4">
        {currentItem.passage ? (
          <div
            className={[
              'rounded-2xl border-2 p-4 text-base leading-relaxed text-slate-900 transition-colors',
              speech.highlighted ? 'border-blue-700 bg-blue-50' : 'border-slate-200 bg-slate-50',
            ].join(' ')}
          >
            <p className="mb-1 text-xs font-extrabold uppercase tracking-wide text-slate-600">
              {TESHIS_METIN.soruMetinBaslik}
            </p>
            <p>{currentItem.passage}</p>
          </div>
        ) : null}

        <h2
          className={[
            'rounded-2xl p-2 text-xl font-extrabold leading-snug text-slate-950 transition-colors',
            speech.highlighted ? 'bg-blue-50' : '',
          ].join(' ')}
          data-testid="diagnosis-stem"
        >
          {currentItem.stem}
        </h2>

        <div className="space-y-3 pt-1">
          {currentItem.options.map((opt, idx) => {
            const choice = idx as 0 | 1 | 2;
            return (
              <BigButton
                key={`${currentItem.itemId}-${idx}`}
                variant="secondary"
                fullWidth
                icon={['A', 'B', 'C'][idx]}
                disabled={saving}
                onClick={() => void handleChoose(choice)}
                data-testid={`diagnosis-option-${idx}`}
              >
                {opt}
              </BigButton>
            );
          })}
        </div>
      </div>
    </section>
  );
}
