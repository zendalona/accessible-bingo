import { PlayPlayerCard, type SeatPlayer } from "./PlayerCard";

export function PlayersPanel({
  players,
  totalLetters,
}: {
  players: SeatPlayer[];
  totalLetters: number;
}) {
  return (
    <nav
      aria-label="Players"
      className="border-r-3 border-ink p-4 flex flex-col gap-3 min-h-0"
    >
      <h2 className="text-lg font-extrabold">Players</h2>
      <ul className="flex flex-col gap-3 list-none m-0 p-0">
        {/* Keyed on the account id — a name-keyed list reuses the wrong DOM
            node the moment two players share a display name. */}
        {players.map((player) => (
          <li key={player.id}>
            <PlayPlayerCard player={player} totalLetters={totalLetters} />
          </li>
        ))}
      </ul>
      <div className="mt-auto text-sm font-bold text-ink-soft">
        Press ? for shortcuts
      </div>
    </nav>
  );
}
