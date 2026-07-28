"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

// Accepts "tiger moon", "TIGER-MOON", "tigermoon" — normalized live, never on blur.
function normalizeCode(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ");
  if (!/^[a-z]+( [a-z]+)?$/.test(cleaned) || cleaned.length < 4) return null;
  return cleaned;
}

export default function Home() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const normalized = normalizeCode(code);

  const join = () => {
    if (normalized) router.push(`/room/${normalized.replace(/ /g, "-")}`);
  };

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <header className="flex justify-between items-center px-8 py-2.5 border-b-3 border-ink shrink-0">
        <span className="font-extrabold text-xl tracking-[0.04em]">BINGO</span>
      </header>
      <main className="w-full max-w-[560px] mx-auto px-6 py-4 flex-1 min-h-0 flex flex-col justify-center gap-5">
        <h1 className="text-4xl font-extrabold m-0 text-center tracking-tight">
          Play bingo together
        </h1>
        <p className="text-base text-ink-soft text-center -mt-2 m-0">
          2–3 players · live voice · fully playable by ear
        </p>
        <Button
          className="h-18 text-2xl"
          onClick={() => router.push("/room/tiger-moon")}
        >
          Create a room
        </Button>
        <div className="flex flex-col gap-3">
          <Button variant="secondary" className="h-18 text-2xl" onClick={join}>
            Join a room
          </Button>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="code" className="font-bold text-base">
              Room code
            </label>
            <input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") join();
              }}
              className="h-13 text-xl font-bold font-mono tracking-[0.06em] px-4 border-3 border-ink rounded bg-surface text-ink"
            />
            <div
              role="status"
              className={`flex items-center gap-2.5 text-base font-bold text-success min-h-6 ${normalized ? "" : "invisible"}`}
            >
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-5 h-5 bg-success text-paper rounded text-sm"
              >
                ✓
              </span>
              Joining {normalized?.toUpperCase()} — press Enter
            </div>
          </div>
        </div>
        <div className="flex justify-center gap-8 pt-4 border-t-3 border-ink">
          <a href="#" className="text-base">
            How to play
          </a>
          <a href="#" className="text-base">
            Keyboard shortcuts (?)
          </a>
        </div>
      </main>
    </div>
  );
}
