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
    <div className="flex-1 bg-surface border-3 border-ink rounded shadow-hard p-6 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="text-[30px]" aria-hidden="true">
          {player.symbol}
        </span>
        <span className="text-2xl font-extrabold">{player.name}</span>
      </div>
      {ready ? (
        <div className="flex items-center gap-2.5 text-lg font-bold text-success">
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-[22px] h-[22px] bg-success text-paper rounded text-sm"
          >
            ✓
          </span>
          Ready
        </div>
      ) : (
        <div className="flex items-center gap-2.5 text-lg font-bold text-ink-soft">
          <span
            aria-hidden="true"
            className="w-[22px] h-[22px] border-3 border-ink-soft rounded box-border"
          />
          Not ready
        </div>
      )}
      <div className="text-lg font-bold">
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
      className={`${player.speaking ? "border-5 p-3.5" : "border-3 p-4"} border-ink rounded bg-surface flex flex-col gap-1.5`}
    >
      <div className="flex items-center gap-2.5">
        <span className="text-[22px]" aria-hidden="true">
          {player.symbol}
        </span>
        <span className="text-xl font-extrabold">{player.name}</span>
        {player.speaking && (
          <span className="text-[15px] font-extrabold border-3 border-ink rounded px-2 py-0.5">
            speaking
          </span>
        )}
      </div>
      <div className="flex gap-3 text-base font-bold">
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
