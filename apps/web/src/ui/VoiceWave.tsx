// TTS ("Dinle") aktifken gösterilen 3 çubuklu mini ses dalgası (saf CSS).
export function VoiceWave() {
  return (
    <span aria-hidden="true" className="inline-flex h-4 items-end gap-0.5" data-testid="voice-wave">
      <span
        className="ilmek-sound-bar inline-block h-3.5 w-1 rounded-full bg-blue-700"
        style={{ animationDelay: '0ms' }}
      />
      <span
        className="ilmek-sound-bar inline-block h-4 w-1 rounded-full bg-blue-700"
        style={{ animationDelay: '180ms' }}
      />
      <span
        className="ilmek-sound-bar inline-block h-3 w-1 rounded-full bg-blue-700"
        style={{ animationDelay: '340ms' }}
      />
    </span>
  );
}
