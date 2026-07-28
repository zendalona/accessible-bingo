"use client";

import { useState } from "react";
import { LobbyScreen } from "@/components/screens/LobbyScreen";
import { SetupScreen } from "@/components/screens/SetupScreen";
import { PlayScreen, type PlayVariant } from "@/components/screens/PlayScreen";
import { GameOverScreen } from "@/components/screens/GameOverScreen";

// Room state machine: LOBBY → SETUP → PLAYING → GAME_OVER.
// Phase 1 drives it with mock state; phase 2 replaces this with the engine.
type Phase = "lobby" | "setup" | "playing" | "gameover";

export function RoomView({ code }: { code: string }) {
  const [phase, setPhase] = useState<Phase>("lobby");
  const [playVariant, setPlayVariant] = useState<PlayVariant>("your-turn");

  return (
    <>
      {phase === "lobby" && <LobbyScreen code={code} />}
      {phase === "setup" && <SetupScreen code={code} />}
      {phase === "playing" && <PlayScreen code={code} variant={playVariant} />}
      {phase === "gameover" && (
        <GameOverScreen
          code={code}
          onRematch={() => setPhase("setup")}
          onNextLevel={() => setPhase("setup")}
        />
      )}

      {process.env.NODE_ENV === "development" && (
        <DevPhaseSwitcher
          phase={phase}
          playVariant={playVariant}
          onPhase={setPhase}
          onPlayVariant={setPlayVariant}
        />
      )}
    </>
  );
}

function DevPhaseSwitcher({
  phase,
  playVariant,
  onPhase,
  onPlayVariant,
}: {
  phase: Phase;
  playVariant: PlayVariant;
  onPhase: (p: Phase) => void;
  onPlayVariant: (v: PlayVariant) => void;
}) {
  const options: { label: string; onClick: () => void; active: boolean }[] = [
    {
      label: "Lobby",
      onClick: () => onPhase("lobby"),
      active: phase === "lobby",
    },
    {
      label: "Setup",
      onClick: () => onPhase("setup"),
      active: phase === "setup",
    },
    {
      label: "Play · turn",
      onClick: () => {
        onPhase("playing");
        onPlayVariant("your-turn");
      },
      active: phase === "playing" && playVariant === "your-turn",
    },
    {
      label: "Play · wait",
      onClick: () => {
        onPhase("playing");
        onPlayVariant("waiting");
      },
      active: phase === "playing" && playVariant === "waiting",
    },
    {
      label: "Over",
      onClick: () => onPhase("gameover"),
      active: phase === "gameover",
    },
  ];

  return (
    <div className="fixed bottom-3 right-3 z-50 flex gap-1 bg-surface border-3 border-ink rounded shadow-hard-sm p-1">
      {options.map((o) => (
        <button
          key={o.label}
          type="button"
          onClick={o.onClick}
          className={`text-xs font-extrabold px-2 py-1 rounded cursor-pointer ${
            o.active ? "bg-ink text-paper" : "text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
