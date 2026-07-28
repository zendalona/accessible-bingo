import type { calledOrder } from "@/lib/mock";

export function CalledList({
  calls,
  total,
}: {
  calls: typeof calledOrder;
  total: number;
}) {
  return (
    <aside
      aria-label="Called numbers"
      className="border-l-3 border-ink p-6 flex flex-col gap-4"
    >
      <h2 className="text-xl font-extrabold">
        Called — {calls.length} of {total}
      </h2>
      <div className="flex flex-col gap-2 font-mono font-bold text-[22px]">
        {calls.map((call) => (
          <div
            key={call.n}
            className="flex justify-between border-3 border-ink rounded px-3.5 py-2 bg-surface"
          >
            <span>{call.n}</span>
            <span>
              {call.symbol} {call.name}
            </span>
          </div>
        ))}
      </div>
    </aside>
  );
}
