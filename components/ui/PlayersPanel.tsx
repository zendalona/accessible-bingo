import type { MockPlayer } from "@/lib/mock";
import { PlayPlayerCard } from "./PlayerCard";

export function PlayersPanel({
  players,
  totalLetters,
}: {
  players: MockPlayer[];
  totalLetters: number;
}) {
  return (
    <nav
      aria-label="Players"
      className="border-r-3 border-ink p-4 flex flex-col gap-3 min-h-0"
    >
      <h2 className="text-lg font-extrabold">Players</h2>
      {players.map((player) => (
        <PlayPlayerCard
          key={player.name}
          player={player}
          totalLetters={totalLetters}
        />
      ))}
      <div className="mt-auto text-sm font-bold text-ink-soft">
        Press ? for shortcuts
      </div>
    </nav>
  );
}
