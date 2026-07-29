"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LobbyScreen } from "@/components/screens/LobbyScreen";
import { SetupScreen } from "@/components/screens/SetupScreen";
import { PlayScreen } from "@/components/screens/PlayScreen";
import { GameOverScreen } from "@/components/screens/GameOverScreen";
import { Announcer } from "@/components/ui/Announcer";
import { SpeechToggle } from "@/components/ui/SpeechToggle";
import { ShortcutsDialog } from "@/components/ui/ShortcutsDialog";
import { useGameShortcuts } from "@/lib/hooks/useGameShortcuts";
import { useGameRoom } from "@/lib/hooks/useGameRoom";
import { useBingoGame } from "@/lib/hooks/useBingoGame";
import { useAudioRoom } from "@/lib/hooks/useAudioRoom";
import { usePushToTalk } from "@/lib/hooks/usePushToTalk";
import { displayCode } from "@/lib/levels";
import { getPlayerName } from "@/lib/player";

export function RoomView({ code }: { code: string }) {
  const router = useRouter();
  const canonical = useMemo(
    () => code.trim().toUpperCase().replace(/[\s_]+/g, "-"),
    [code],
  );
  const display = displayCode(canonical);

  // Registration gate: no name yet → collect it on the home screen first.
  const [named, setNamed] = useState(false);
  useEffect(() => {
    if (!getPlayerName()) {
      router.replace(`/?join=${canonical.toLowerCase()}`);
    } else {
      // localStorage is browser-only; this gate must run post-hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNamed(true);
    }
  }, [canonical, router]);

  const room = useGameRoom(named ? canonical : undefined);
  const game = useBingoGame();

  const [helpOpen, setHelpOpen] = useState(false);

  // Voice joins once the game room join succeeded; leaving/unmounting
  // disconnects. Push-to-talk only transmits while voice is actually up
  // and the help dialog is closed.
  const voice = useAudioRoom(room.snapshot ? canonical : undefined);
  usePushToTalk({
    enabled: (voice.state === "connected" || voice.state === "mic_denied") && !helpOpen,
  });

  useGameShortcuts({
    isMyTurn: game.isMyTurn,
    helpOpen,
    onOpenHelp: () => setHelpOpen(true),
  });

  // Server errors surface in an alert banner, then clear.
  useEffect(() => {
    if (!room.lastError) return;
    const timer = setTimeout(room.clearError, 5000);
    return () => clearTimeout(timer);
  }, [room.lastError, room.clearError]);

  let screen: React.ReactNode;
  if (room.joinError) {
    screen = (
      <div className="flex flex-col h-dvh overflow-hidden items-center justify-center gap-5 px-6">
        <h1 className="text-3xl font-extrabold m-0 text-center">
          {room.joinError.message}
        </h1>
        <Link href="/" className="text-lg">
          Back to home
        </Link>
      </div>
    );
  } else if (!room.snapshot) {
    screen = (
      <div className="flex flex-col h-dvh overflow-hidden items-center justify-center gap-3">
        <p className="text-2xl font-extrabold m-0" role="status">
          Joining <span className="font-mono">{display}</span>…
        </p>
        {!room.connected && (
          <p className="text-base font-bold text-ink-soft m-0">Connecting…</p>
        )}
      </div>
    );
  } else {
    switch (room.status) {
      case "lobby":
        screen = <LobbyScreen code={display} room={room} />;
        break;
      case "setup":
        screen = <SetupScreen code={display} game={game} />;
        break;
      case "playing":
        screen = <PlayScreen code={display} game={game} />;
        break;
      case "finished":
        screen = <GameOverScreen code={display} game={game} room={room} />;
        break;
    }
  }

  return (
    <>
      {/* Live regions must exist before the first announcement and survive
          phase changes — keep the Announcer outside the screen switch. */}
      <Announcer />
      {screen}
      <SpeechToggle />
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      {room.lastError && (
        <div
          role="alert"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 bg-surface border-3 border-ink rounded shadow-hard px-4 py-2 text-base font-extrabold text-danger"
        >
          {room.lastError.message}
        </div>
      )}
    </>
  );
}
