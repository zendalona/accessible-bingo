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
    <div className="flex flex-col justify-center gap-1.5 px-7 py-3 min-w-[170px]">
      <span
        className={`font-mono font-bold text-[30px] ${alert ? "text-danger" : ""}`}
      >
        {time}
      </span>
      <div className="h-3 border-3 border-ink rounded overflow-hidden">
        <div
          className={`h-full ${alert ? "bg-danger" : "bg-ink"}`}
          style={{ width: `${Math.round(fraction * 100)}%` }}
        />
      </div>
    </div>
  );
}
