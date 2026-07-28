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
      className="border-r-3 border-ink p-6 flex flex-col gap-4"
    >
      <h2 className="text-xl font-extrabold">Players</h2>
      {players.map((player) => (
        <PlayPlayerCard
          key={player.name}
          player={player}
          totalLetters={totalLetters}
        />
      ))}
      <div className="mt-auto text-base font-bold text-ink-soft">
        Press ? for shortcuts
      </div>
    </nav>
  );
}
