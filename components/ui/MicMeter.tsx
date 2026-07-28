// Mic level meter (screen 1b): bars always doubled as text.
export function MicMeter({ level = 4 }: { level?: number }) {
  const heights = [16, 26, 36, 26, 14];
  return (
    <div className="flex items-center gap-4">
      <div className="flex gap-1 items-end" aria-hidden="true">
        {heights.map((h, i) =>
          i < level ? (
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
      <span className="text-lg font-extrabold text-success">
        Mic level: good
      </span>
    </div>
  );
}
