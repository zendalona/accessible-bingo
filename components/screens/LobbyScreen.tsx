import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { LobbyPlayerCard } from "@/components/ui/PlayerCard";
import { MicMeter } from "@/components/ui/MicMeter";
import { LevelPicker } from "@/components/ui/LevelPicker";
import { players } from "@/lib/mock";

export function LobbyScreen({ code }: { code: string }) {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex justify-between items-center px-10 py-5 border-b-3 border-ink">
        <span className="font-extrabold text-[22px] tracking-[0.04em]">
          BINGO
        </span>
        <span className="font-bold text-lg text-ink-soft">Lobby</span>
      </header>
      <main className="w-full max-w-[960px] mx-auto px-6 pt-14 pb-18 flex flex-col gap-10">
        <div className="flex items-center justify-center gap-6 flex-wrap">
          <h1 className="text-[88px] font-extrabold m-0 tracking-[0.06em] font-mono">
            {code}
          </h1>
          <Button variant="secondary" className="h-16 px-6 text-xl">
            ⧉ Copy invite link
          </Button>
        </div>
        <div className="flex flex-col sm:flex-row gap-6">
          <LobbyPlayerCard player={{ ...players[0], micOn: true }} ready />
          <LobbyPlayerCard player={players[1]} ready={false} />
          <div className="flex-1 border-3 border-dashed border-ink-soft rounded p-6 flex items-center justify-center">
            <span className="text-xl font-bold text-ink-soft text-center">
              Waiting for player 3…
            </span>
          </div>
        </div>
        <Panel className="px-8 py-6 flex items-center gap-8 flex-wrap">
          <div className="flex flex-col gap-1.5 flex-1 min-w-[280px]">
            <span className="text-xl font-extrabold">
              Audio joined ✓ — mic check
            </span>
            <span className="text-lg text-ink-soft">
              Say something — you’ll hear yourself back.
            </span>
          </div>
          <MicMeter />
        </Panel>
        <LevelPicker selected={3} />
        <div className="flex items-center gap-6 flex-wrap">
          <Button disabled className="h-22 px-12 text-[26px]">
            Start game
          </Button>
          <span className="text-lg font-bold text-ink-soft">
            Waiting for Priya to be ready and for player 3 to join.
          </span>
        </div>
      </main>
    </div>
  );
}
