"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ShortcutsDialog } from "@/components/ui/ShortcutsDialog";
import { Announcer } from "@/components/ui/Announcer";
import { announce } from "@/lib/announcer";
import { useGameRoom } from "@/lib/hooks/useGameRoom";
import { useFocusOnMount } from "@/lib/hooks/useFocusOnMount";
import { getPlayerName, setPlayerName } from "@/lib/player";
import { DEFAULT_SIZE } from "@/lib/levels";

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
  const { createRoom } = useGameRoom();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  // Returning here after leaving a room should land focus somewhere real.
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const normalized = normalizeCode(code);
  const named = name.trim().length > 0;

  // Restore the stored name; prefill the code when arriving from a room link.
  // localStorage/URL are browser-only, so this must run post-hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(getPlayerName());
    const join = new URLSearchParams(window.location.search).get("join");
    if (join) setCode(join.replace(/-/g, " "));
  }, []);

  // Blocked activations say why and send focus to the field that fixes it —
  // silence would leave a screen-reader user with no idea what went wrong.
  const create = async () => {
    if (creating) return;
    if (!named) {
      announce("Enter your name first.", "assertive");
      nameRef.current?.focus();
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const roomCode = await createRoom(name.trim(), DEFAULT_SIZE);
      router.push(`/room/${roomCode.toLowerCase()}`);
    } catch (e) {
      setError((e as { message?: string }).message ?? "Could not create a room.");
      setCreating(false);
    }
  };

  const join = () => {
    if (!named) {
      announce("Enter your name first.", "assertive");
      nameRef.current?.focus();
      return;
    }
    if (!normalized) {
      announce("Enter a room code first.", "assertive");
      codeRef.current?.focus();
      return;
    }
    setPlayerName(name.trim());
    router.push(`/room/${normalized.replace(/ /g, "-")}`);
  };

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <header className="flex justify-between items-center px-8 py-2.5 border-b-3 border-ink shrink-0">
        <span className="font-extrabold text-xl tracking-[0.04em]">BINGO</span>
      </header>
      <main className="w-full max-w-[560px] mx-auto px-6 py-3 flex-1 min-h-0 flex flex-col justify-center gap-[clamp(8px,2.2vh,20px)]">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-extrabold m-0 text-center tracking-tight text-[clamp(26px,5vh,40px)] outline-none"
        >
          Play bingo together
        </h1>
        <p className="text-base text-ink-soft text-center m-0">
          2–3 players · live voice · fully playable by ear
        </p>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="font-bold text-base">
            Your name
          </label>
          <input
            id="name"
            ref={nameRef}
            value={name}
            maxLength={24}
            onChange={(e) => setName(e.target.value)}
            className="h-[clamp(40px,7vh,52px)] text-xl font-bold px-4 border-3 border-ink rounded bg-surface text-ink shrink-0"
          />
        </div>
        <Button
          className="h-[clamp(48px,9vh,72px)] text-[clamp(18px,3.2vh,24px)] shrink-0"
          softDisabled={!named || creating}
          aria-label={named ? undefined : "Create a room. Enter your name first."}
          onClick={create}
        >
          {creating ? "Creating room…" : "Create a room"}
        </Button>
        {error && (
          <p role="alert" className="text-base font-bold text-danger m-0 text-center">
            {error}
          </p>
        )}
        <div className="flex flex-col gap-[clamp(6px,1.5vh,12px)]">
          <Button
            variant="secondary"
            className="h-[clamp(48px,9vh,72px)] text-[clamp(18px,3.2vh,24px)] shrink-0"
            softDisabled={!named || !normalized}
            aria-label={
              !named
                ? "Join a room. Enter your name first."
                : !normalized
                  ? "Join a room. Enter a room code first."
                  : undefined
            }
            onClick={join}
          >
            Join a room
          </Button>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="code" className="font-bold text-base">
              Room code
            </label>
            <input
              id="code"
              ref={codeRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") join();
              }}
              className="h-[clamp(40px,7vh,52px)] text-xl font-bold font-mono tracking-[0.06em] px-4 border-3 border-ink rounded bg-surface text-ink shrink-0"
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
              Joining {normalized?.toUpperCase()} —{" "}
              {named ? "press Enter" : "enter your name first"}
            </div>
          </div>
        </div>
        <div className="flex justify-center gap-8 pt-[clamp(8px,2vh,16px)] border-t-3 border-ink">
          <Link href="/how-to-play" className="text-base">
            How to play
          </Link>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="text-base text-accent font-bold bg-transparent border-0 cursor-pointer p-0 hover:text-accent-strong"
          >
            Keyboard shortcuts (?)
          </button>
        </div>
      </main>
      <Announcer />
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
