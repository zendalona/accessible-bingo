// View model for player cards — filled from server state by the hooks.
export interface SeatPlayer {
  /** Account id — the stable list key, since display names can repeat. */
  id: string;
  symbol: string;
  name: string;
  letters: number;
  micOn: boolean;
  speaking?: boolean;
  connected?: boolean;
}

// Lobby slot card (screen 1b): symbol + name, ready state, mic state.
// When `onToggleReady` is set (your own card), the ready row is a button.
export function LobbyPlayerCard({
  player,
  ready,
  onToggleReady,
}: {
  player: SeatPlayer;
  ready: boolean;
  onToggleReady?: () => void;
}) {
  const readyRow = ready ? (
    <>
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-5 h-5 bg-success text-paper rounded text-sm"
      >
        ✓
      </span>
      Ready
    </>
  ) : (
    <>
      <span
        aria-hidden="true"
        className="w-5 h-5 border-3 border-ink-soft rounded box-border"
      />
      Not ready
    </>
  );
  const readyClass = `flex items-center gap-2.5 text-base font-bold ${ready ? "text-success" : "text-ink-soft"}`;

  return (
    <div className="flex-1 bg-surface border-3 border-ink rounded shadow-hard p-4 flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">
          {player.symbol}
        </span>
        <span className="text-xl font-extrabold">{player.name}</span>
        {player.connected === false && (
          <span className="text-sm font-bold text-ink-soft">away</span>
        )}
      </div>
      {onToggleReady ? (
        <button
          type="button"
          onClick={onToggleReady}
          aria-pressed={ready}
          className={`${readyClass} cursor-pointer bg-transparent border-0 p-0 font-sans w-fit`}
        >
          {readyRow}
        </button>
      ) : (
        <div className={readyClass}>{readyRow}</div>
      )}
      <div className="text-base font-bold">
        <span aria-hidden="true">{player.micOn ? "🎙 " : "⊘ "}</span>
        {player.micOn ? "Mic on" : "Mic off"}
      </div>
    </div>
  );
}

// Play sidebar card (screens 1d/1e): letters progress + connection status,
// thicker border + "speaking" badge while the player talks (voice: phase 3).
export function PlayPlayerCard({
  player,
  totalLetters,
}: {
  player: SeatPlayer;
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
        {player.connected === false ? (
          <span className="text-danger">
            <span aria-hidden="true">⊘ </span>away
          </span>
        ) : player.micOn ? (
          <span>
            <span aria-hidden="true">🎙 </span>mic on
          </span>
        ) : (
          <span className="text-danger">
            <span aria-hidden="true">⊘ </span>muted
          </span>
        )}
      </div>
    </div>
  );
}
