// B-05: Sesli okuma (speechSynthesis tr-TR) + Türkçe ses yoksa metin vurgulu yedek.
import { useCallback, useEffect, useRef, useState } from 'react';

let fallbackNoticeShown = false;

export function resetTtsFallbackNoticeForTests(): void {
  fallbackNoticeShown = false;
}

function hasTurkishVoice(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) {
      // Bazı tarayıcılar getVoices() listesini ilk çağrıda boş döndürür; yine de tr-TR denenebilir.
      return typeof SpeechSynthesisUtterance !== 'undefined';
    }
    return voices.some((v) => v.lang.toLowerCase().startsWith('tr'));
  } catch {
    return false;
  }
}

export interface UseSpeechResult {
  speaking: boolean;
  highlighted: boolean;
  showFallbackNotice: boolean;
  speak: (text: string) => void;
  stop: () => void;
}

export function useSpeech(): UseSpeechResult {
  const [speaking, setSpeaking] = useState(false);
  const [highlighted, setHighlighted] = useState(false);
  const [showFallbackNotice, setShowFallbackNotice] = useState(false);
  const timerRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // yoksay
      }
    }
    setSpeaking(false);
    setHighlighted(false);
  }, []);

  const triggerHighlightFallback = useCallback((text: string) => {
    setSpeaking(true);
    setHighlighted(true);
    if (!fallbackNoticeShown) {
      fallbackNoticeShown = true;
      setShowFallbackNotice(true);
    }
    const durationMs = Math.min(8000, Math.max(2500, text.length * 55));
    timerRef.current = window.setTimeout(() => {
      setSpeaking(false);
      setHighlighted(false);
      timerRef.current = null;
    }, durationMs);
  }, []);

  const speak = useCallback(
    (text: string) => {
      stop();
      const trimmed = text.trim();
      if (!trimmed) return;

      if (
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        typeof SpeechSynthesisUtterance !== 'undefined' &&
        hasTurkishVoice()
      ) {
        try {
          const utterance = new SpeechSynthesisUtterance(trimmed);
          utterance.lang = 'tr-TR';
          utterance.rate = 0.95;
          const trVoice = window.speechSynthesis
            .getVoices()
            .find((v) => v.lang.toLowerCase().startsWith('tr'));
          if (trVoice) utterance.voice = trVoice;

          utterance.onstart = () => {
            setSpeaking(true);
            setHighlighted(true);
          };
          utterance.onend = () => {
            setSpeaking(false);
            setHighlighted(false);
          };
          utterance.onerror = () => {
            triggerHighlightFallback(trimmed);
          };
          window.speechSynthesis.speak(utterance);
          setSpeaking(true);
          setHighlighted(true);
          return;
        } catch {
          // Aşağıdaki vurgulu yedeğe düş.
        }
      }

      triggerHighlightFallback(trimmed);
    },
    [stop, triggerHighlightFallback],
  );

  useEffect(() => () => stop(), [stop]);

  return { speaking, highlighted, showFallbackNotice, speak, stop };
}
