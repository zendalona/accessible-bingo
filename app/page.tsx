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
    <div className="flex flex-col min-h-screen">
      <header className="flex justify-between items-center px-10 py-5 border-b-3 border-ink">
        <span className="font-extrabold text-[22px] tracking-[0.04em]">
          BINGO
        </span>
      </header>
      <main className="w-full max-w-[640px] mx-auto px-6 pt-18 pb-22 flex flex-col gap-8">
        <h1 className="text-5xl font-extrabold m-0 text-center tracking-tight">
          Play bingo together
        </h1>
        <p className="text-lg text-ink-soft text-center -mt-3 m-0">
          2–3 players · live voice · fully playable by ear
        </p>
        <Button
          className="h-26 text-[28px]"
          onClick={() => router.push("/room/tiger-moon")}
        >
          Create a room
        </Button>
        <div className="flex flex-col gap-4">
          <Button variant="secondary" className="h-26 text-[28px]" onClick={join}>
            Join a room
          </Button>
          <div className="flex flex-col gap-2">
            <label htmlFor="code" className="font-bold text-lg">
              Room code
            </label>
            <input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") join();
              }}
              className="h-16 text-[26px] font-bold font-mono tracking-[0.06em] px-5 border-3 border-ink rounded bg-surface text-ink"
            />
            {normalized && (
              <div
                role="status"
                className="flex items-center gap-2.5 text-lg font-bold text-success"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-[26px] h-[26px] bg-success text-paper rounded text-base"
                >
                  ✓
                </span>
                Joining {normalized.toUpperCase()} — press Enter
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-center gap-10 pt-6 border-t-3 border-ink">
          <a href="#" className="text-lg">
            How to play
          </a>
          <a href="#" className="text-lg">
            Keyboard shortcuts (?)
          </a>
        </div>
      </main>
    </div>
  );
}
