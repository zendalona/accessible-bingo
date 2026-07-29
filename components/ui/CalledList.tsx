export interface CalledEntry {
  n: number;
  symbol: string;
  name: string;
}

export function CalledList({
  calls,
  total,
}: {
  calls: CalledEntry[];
  total: number;
}) {
  return (
    <aside
      aria-label="Called numbers"
      className="border-l-3 border-ink p-4 flex flex-col gap-3 min-h-0"
    >
      <h2 className="text-lg font-extrabold">
        Called — {calls.length} of {total}
      </h2>
      <ul className="flex flex-col gap-1.5 font-mono font-bold text-lg min-h-0 overflow-y-auto list-none m-0 p-0">
        {calls.map((call) => (
          <li
            key={call.n}
            className="flex justify-between border-3 border-ink rounded px-3 py-1 bg-surface shrink-0"
          >
            <span>{call.n}</span>
            <span>
              <span aria-hidden="true">{call.symbol} </span>
              {call.name}
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
