export function TimerDisplay({
  time,
  fraction,
  alert = false,
}: {
  time: string;
  fraction: number; // 0..1 remaining
  alert?: boolean;
}) {
  return (
    <div className="flex flex-col justify-center gap-1 px-5 py-1.5 min-w-[140px]">
      <span
        className={`font-mono font-bold text-2xl ${alert ? "text-danger" : ""}`}
      >
        {time}
      </span>
      <div className="h-2.5 border-3 border-ink rounded overflow-hidden">
        <div
          className={`h-full ${alert ? "bg-danger" : "bg-ink"}`}
          style={{ width: `${Math.round(fraction * 100)}%` }}
        />
      </div>
    </div>
  );
}
