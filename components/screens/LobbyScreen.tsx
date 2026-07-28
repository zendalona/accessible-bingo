import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { LobbyPlayerCard } from "@/components/ui/PlayerCard";
import { MicMeter } from "@/components/ui/MicMeter";
import { LevelPicker } from "@/components/ui/LevelPicker";
import { players } from "@/lib/mock";

export function LobbyScreen({ code }: { code: string }) {
  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <header className="flex justify-between items-center px-8 py-2.5 border-b-3 border-ink shrink-0">
        <span className="font-extrabold text-xl tracking-[0.04em]">BINGO</span>
        <span className="font-bold text-base text-ink-soft">Lobby</span>
      </header>
      <main className="w-full max-w-[960px] mx-auto px-6 py-4 flex-1 min-h-0 flex flex-col justify-center gap-5">
        <div className="flex items-center justify-center gap-6 flex-wrap">
          <h1
            className="font-extrabold m-0 tracking-[0.06em] font-mono leading-none"
            style={{ fontSize: "clamp(36px, 8vh, 72px)" }}
          >
            {code}
          </h1>
          <Button variant="secondary" className="h-12 px-5 text-lg">
            ⧉ Copy invite link
          </Button>
        </div>
        <div className="flex flex-col sm:flex-row gap-5">
          <LobbyPlayerCard player={{ ...players[0], micOn: true }} ready />
          <LobbyPlayerCard player={players[1]} ready={false} />
          <div className="flex-1 border-3 border-dashed border-ink-soft rounded p-4 flex items-center justify-center">
            <span className="text-lg font-bold text-ink-soft text-center">
              Waiting for player 3…
            </span>
          </div>
        </div>
        <Panel className="px-6 py-3 flex items-center gap-6 flex-wrap">
          <div className="flex flex-col gap-1 flex-1 min-w-[260px]">
            <span className="text-lg font-extrabold">
              Audio joined ✓ — mic check
            </span>
            <span className="text-base text-ink-soft">
              Say something — you’ll hear yourself back.
            </span>
          </div>
          <MicMeter />
        </Panel>
        <LevelPicker selected={3} />
        <div className="flex items-center gap-5 flex-wrap">
          <Button disabled className="h-14 px-8 text-xl">
            Start game
          </Button>
          <span className="text-base font-bold text-ink-soft">
            Waiting for Priya to be ready and for player 3 to join.
          </span>
        </div>
      </main>
    </div>
  );
}
