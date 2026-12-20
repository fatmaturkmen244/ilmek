// "Dinle" etkinken görünen 3 çubuklu mini ses dalgası (dekoratif).
export function SoundWave() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none inline-flex h-4 items-end gap-[3px] align-middle"
      data-testid="sound-wave"
    >
      {[0, 180, 360].map((delay) => (
        <span
          key={delay}
          className="ilmek-sound-bar block h-full w-[3px] rounded-full bg-blue-700"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}
