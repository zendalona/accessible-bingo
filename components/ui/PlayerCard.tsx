import type { MockPlayer } from "@/lib/mock";

// Lobby slot card (screen 1b): symbol + name, ready state, mic state.
export function LobbyPlayerCard({
  player,
  ready,
}: {
  player: MockPlayer;
  ready: boolean;
}) {
  return (
    <div className="flex-1 bg-surface border-3 border-ink rounded shadow-hard p-4 flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">
          {player.symbol}
        </span>
        <span className="text-xl font-extrabold">{player.name}</span>
      </div>
      {ready ? (
        <div className="flex items-center gap-2.5 text-base font-bold text-success">
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-5 h-5 bg-success text-paper rounded text-sm"
          >
            ✓
          </span>
          Ready
        </div>
      ) : (
        <div className="flex items-center gap-2.5 text-base font-bold text-ink-soft">
          <span
            aria-hidden="true"
            className="w-5 h-5 border-3 border-ink-soft rounded box-border"
          />
          Not ready
        </div>
      )}
      <div className="text-base font-bold">
        {player.micOn ? "🎙 Mic on" : "⊘ Mic off"}
      </div>
    </div>
  );
}

// Play sidebar card (screens 1d/1e): letters progress + mic status,
// thicker border + "speaking" badge while the player talks.
export function PlayPlayerCard({
  player,
  totalLetters,
}: {
  player: MockPlayer;
  totalLetters: number;
}) {
  return (
    <div
      className={`${player.speaking ? "border-5 p-2.5" : "border-3 p-3"} border-ink rounded bg-surface flex flex-col gap-1`}
    >
      <div className="flex items-center gap-2.5">
        <span className="text-lg" aria-hidden="true">
          {player.symbol}
        </span>
        <span className="text-lg font-extrabold">{player.name}</span>
        {player.speaking && (
          <span className="text-xs font-extrabold border-3 border-ink rounded px-1.5 py-0.5">
            speaking
          </span>
        )}
      </div>
      <div className="flex gap-3 text-sm font-bold">
        <span className="font-mono">
          {player.letters}/{totalLetters} letters
        </span>
        {player.micOn ? (
          <span>🎙 mic on</span>
        ) : (
          <span className="text-danger">⊘ muted</span>
        )}
      </div>
    </div>
  );
}
