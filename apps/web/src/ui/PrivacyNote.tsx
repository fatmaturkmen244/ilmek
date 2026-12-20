import { RIZA_METIN, SES_METIN } from '../app/metin';
import { useSpeech } from '../pwa/tts';
import { VoiceWave } from './VoiceWave';

export interface PrivacyNoteProps {
  compact?: boolean;
  showListen?: boolean;
}

export function PrivacyNote({ compact = false, showListen = true }: PrivacyNoteProps) {
  const { speaking, highlighted, showFallbackNotice, speak, stop } = useSpeech();

  return (
    <section
      aria-label="Gizlilik bilgisi"
      className={[
        'rounded-2xl border-2 p-4 transition-colors',
        highlighted ? 'border-blue-700 bg-blue-50' : 'border-slate-300 bg-white',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span aria-hidden="true" className="mt-0.5 text-xl leading-none">
            🔒
          </span>
          <p className="text-sm font-semibold leading-relaxed text-slate-900">
            {RIZA_METIN.zorunluMetin}
          </p>
        </div>
        {showListen ? (
          <button
            type="button"
            onClick={() => (speaking ? stop() : speak(RIZA_METIN.zorunluMetin))}
            className={[
              'inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-blue-700 bg-blue-50 px-3 py-1.5 text-sm font-bold text-blue-900 hover:bg-blue-100 cursor-pointer',
              speaking ? 'ilmek-voice-pulse' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {speaking ? (
              <>
                <VoiceWave />
                <span>{SES_METIN.durdur}</span>
              </>
            ) : (
              <span>🔊 {SES_METIN.dinle}</span>
            )}
          </button>
        ) : null}
      </div>

      {showFallbackNotice ? (
        <p className="mt-2 rounded-xl bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-950">
          {SES_METIN.destekYokUyari}
        </p>
      ) : null}

      {!compact ? (
        <ul className="mt-3 space-y-1.5 pl-7 text-sm text-slate-700 list-disc">
          {RIZA_METIN.ayrintilar.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
