// Mic level meter: bars always doubled as text. `level` is 0..1 from the
// local LiveKit participant; the label carries the state for screen readers.
export function MicMeter({ level = 0, micOn = false }: { level?: number; micOn?: boolean }) {
  const heights = [16, 26, 36, 26, 14];
  const lit = micOn ? Math.min(heights.length, Math.max(1, Math.ceil(level * heights.length))) : 0;
  const label = !micOn ? "Mic off" : level >= 0.15 ? "Mic level: good" : "Mic level: quiet";
  const labelClass = !micOn
    ? "text-ink-soft"
    : level >= 0.15
      ? "text-success"
      : "text-ink";
  return (
    <div className="flex items-center gap-4">
      <div className="flex gap-1 items-end" aria-hidden="true">
        {heights.map((h, i) =>
          i < lit ? (
            <span key={i} className="w-3 bg-success" style={{ height: h }} />
          ) : (
            <span
              key={i}
              className="w-3 border-3 border-ink-soft box-border"
              style={{ height: h }}
            />
          ),
        )}
      </div>
      <span className={`text-lg font-extrabold ${labelClass}`}>{label}</span>
    </div>
  );
}
