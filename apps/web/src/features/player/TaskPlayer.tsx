// B-04: TaskPlayer — çevrimdışı adım adım görev + mini kontrol + tebrik + hata bildir.
import { useEffect, useState } from 'react';
import type { MicroTask, TaskResult } from '@ilmek/shared';
import { GOREV_METIN, SES_METIN } from '../../app/metin';
import { useSpeech } from '../../pwa/tts';
import { useRepo } from '../../store';
import {
  BalloonCelebration,
  BigButton,
  CelebrationBurst,
  ConfirmDialog,
  ProgressDots,
  VoiceWave,
} from '../../ui';

export interface TaskPlayerProps {
  task: MicroTask;
  onDone: (result: TaskResult) => void | Promise<void>;
  onFlagged?: (taskId: string) => void;
}

export function TaskPlayer({ task, onDone, onFlagged }: TaskPlayerProps) {
  const repo = useRepo();
  const speech = useSpeech();

  const totalSteps = task.steps.length + 1; // adımlar + mini kontrol
  const [stepIdx, setStepIdx] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<TaskResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [finished, setFinished] = useState(false);
  const [flagDialogOpen, setFlagDialogOpen] = useState(false);

  useEffect(() => {
    if (!saving) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [saving]);

  const isCheckStep = stepIdx >= task.steps.length;
  const currentStep = !isCheckStep ? task.steps[stepIdx] : null;

  const completeWith = async (result: TaskResult) => {
    setLastResult(result);
    setFinished(true);
    setSaving(true);
    try {
      await onDone(result);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const handleChooseOption = async (idx: 0 | 1 | 2) => {
    if (saving || finished) return;
    speech.stop();
    setSelectedIdx(idx);
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (idx === task.check.correctIndex) {
      const result: TaskResult = nextAttempts === 1 ? 'ok' : 'partial';
      setFeedback(task.check.explainShort);
      await completeWith(result);
    } else if (nextAttempts >= 2) {
      setFeedback(`${GOREV_METIN.tekrarDeneNot} ${task.check.explainShort}`);
      await completeWith('retry');
    } else {
      setFeedback(GOREV_METIN.tekrarDeneNot);
    }
  };

  const handleConfirmFlag = async () => {
    setFlagDialogOpen(false);
    speech.stop();
    await repo.flagItem(task.taskId);
    onFlagged?.(task.taskId);
  };

  if (finished) {
    const isStrongSuccess = lastResult !== 'retry';
    return (
      <section
        className={[
          'relative space-y-4 overflow-hidden rounded-3xl border-2 border-emerald-700 bg-emerald-50 p-6 text-center',
          isStrongSuccess ? 'ilmek-success-glow' : 'ilmek-hint-reveal',
        ].join(' ')}
        data-testid="task-complete"
        data-saved={saved ? 'true' : 'false'}
      >
        <BalloonCelebration />
        <div className="relative z-10 space-y-3">
          <CelebrationBurst variant={isStrongSuccess ? 'trophy' : 'star'} />
          <h2 className="text-2xl font-extrabold text-emerald-950">{GOREV_METIN.tebrikBaslik}</h2>
          <p className="text-base font-semibold text-emerald-900">
            {saving ? 'İlerlemen cihazına kaydediliyor...' : GOREV_METIN.tebrikAciklama}
          </p>
          {feedback ? (
            <p className="rounded-2xl border border-emerald-700 bg-white p-3.5 text-sm font-semibold text-slate-900">
              {feedback}
            </p>
          ) : null}
        </div>
      </section>
    );
  }

  const taskPassage = [
    ...new Set(task.steps.map((s) => s.passage?.trim()).filter((p): p is string => Boolean(p))),
  ].join('\n\n');

  const spokenText = currentStep
    ? [currentStep.passage ?? '', currentStep.text].filter(Boolean).join('. ')
    : [
        taskPassage,
        task.check.stem,
        ...task.check.options.map((opt, idx) => `${idx + 1}. seçenek: ${opt}`),
      ]
        .filter(Boolean)
        .join('. ');

  return (
    <section
      className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-5"
      data-testid="task-player"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide text-blue-800">
            {task.minutes} {GOREV_METIN.dakika}
          </p>
          <h2 className="text-lg font-extrabold text-slate-950">{task.title}</h2>
        </div>

        <button
          type="button"
          onClick={() => (speech.speaking ? speech.stop() : speech.speak(spokenText))}
          className={[
            'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-blue-700 bg-blue-50 px-3.5 text-sm font-bold text-blue-900 hover:bg-blue-100 cursor-pointer',
            speech.speaking ? 'ilmek-voice-pulse' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          data-testid="task-listen"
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

      <ProgressDots total={totalSteps} current={stepIdx} label="Görev adımları" />

      {speech.showFallbackNotice ? (
        <p className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-950">
          {SES_METIN.destekYokUyari}
        </p>
      ) : null}

      {currentStep ? (
        <div key={`step-${stepIdx}`} className="ilmek-card-enter space-y-3">
          <span className="inline-block rounded-full border border-blue-800 bg-blue-50 px-3 py-0.5 text-xs font-extrabold text-blue-900">
            {GOREV_METIN.adimEtiketi[currentStep.kind]}
          </span>
          {currentStep.passage ? (
            <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-base leading-relaxed text-slate-900">
              {currentStep.passage}
            </p>
          ) : null}
          <p
            className={[
              'rounded-2xl p-3 text-lg font-semibold leading-relaxed text-slate-950 transition-colors',
              speech.highlighted ? 'bg-blue-50' : '',
            ].join(' ')}
            data-testid="task-step-text"
          >
            {currentStep.text}
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            {stepIdx > 0 ? (
              <BigButton
                variant="secondary"
                fullWidth
                onClick={() => {
                  speech.stop();
                  setStepIdx((i) => i - 1);
                }}
              >
                {GOREV_METIN.oncekiAdim}
              </BigButton>
            ) : null}
            <BigButton
              variant="primary"
              fullWidth
              onClick={() => {
                speech.stop();
                setStepIdx((i) => i + 1);
              }}
              data-testid="task-next-step"
            >
              {stepIdx === task.steps.length - 1
                ? GOREV_METIN.kontroleGec
                : GOREV_METIN.sonrakiAdim}
            </BigButton>
          </div>
        </div>
      ) : (
        <div key="mini-check" className="ilmek-card-enter space-y-3">
          <span className="inline-block rounded-full border border-emerald-800 bg-emerald-50 px-3 py-0.5 text-xs font-extrabold text-emerald-900">
            {GOREV_METIN.miniKontrolBaslik}
          </span>
          {taskPassage ? (
            <div
              className={[
                'rounded-2xl border-2 p-4 text-base leading-relaxed text-slate-900 transition-colors',
                speech.highlighted ? 'border-blue-700 bg-blue-50' : 'border-slate-200 bg-slate-50',
              ].join(' ')}
              data-testid="task-check-passage"
            >
              <p className="mb-1 text-xs font-extrabold uppercase tracking-wide text-slate-600">
                Kısa Metin
              </p>
              <p className="whitespace-pre-line">{taskPassage}</p>
            </div>
          ) : null}
          <h3
            className={[
              'rounded-2xl p-2 text-xl font-extrabold text-slate-950',
              speech.highlighted ? 'bg-blue-50' : '',
            ].join(' ')}
            data-testid="task-check-stem"
          >
            {task.check.stem}
          </h3>
          {feedback ? (
            <p
              role="status"
              className="ilmek-hint-reveal flex items-start gap-2.5 rounded-2xl border-2 border-amber-500 bg-amber-50 p-3.5 text-sm font-bold text-amber-950"
              data-testid="task-gentle-hint"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                💡
              </span>
              <span>{feedback}</span>
            </p>
          ) : null}
          {saving ? (
            <p
              role="status"
              className="rounded-2xl border border-blue-700 bg-blue-50 p-3 text-sm font-bold text-blue-950"
            >
              Kaydediliyor...
            </p>
          ) : null}
          <div className="space-y-3 pt-1">
            {task.check.options.map((opt, idx) => (
              <BigButton
                key={`${task.taskId}-opt-${idx}`}
                variant={selectedIdx === idx ? 'primary' : 'secondary'}
                fullWidth
                disabled={saving}
                icon={['A', 'B', 'C'][idx]}
                onClick={() => void handleChooseOption(idx as 0 | 1 | 2)}
                data-testid={`task-option-${idx}`}
              >
                {opt}
              </BigButton>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={() => setFlagDialogOpen(true)}
          className="min-h-[44px] rounded-xl px-3 text-xs font-bold text-slate-600 underline hover:text-slate-900 cursor-pointer"
          data-testid="task-flag-button"
        >
          ⚑ {GOREV_METIN.hataBildir}
        </button>
      </div>

      <ConfirmDialog
        open={flagDialogOpen}
        title={GOREV_METIN.hataBildirOnayBaslik}
        description={GOREV_METIN.hataBildirOnayAciklama}
        confirmLabel={GOREV_METIN.hataBildir}
        danger
        onConfirm={() => void handleConfirmFlag()}
        onCancel={() => setFlagDialogOpen(false)}
      />
    </section>
  );
}
