"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { LobbyPlayerCard } from "@/components/ui/PlayerCard";
import { MicMeter } from "@/components/ui/MicMeter";
import { LevelPicker } from "@/components/ui/LevelPicker";
import { MAX_PLAYERS, MIN_PLAYERS } from "@/server/types";
import { SEAT_SYMBOLS } from "@/lib/levels";
import type { useGameRoom } from "@/lib/hooks/useGameRoom";
import { useFocusOnMount } from "@/lib/hooks/useFocusOnMount";
import { useAudioRoom } from "@/lib/hooks/useAudioRoom";
import type { AudioRoomSnapshot } from "@/lib/livekit/audioRoom";

function voiceStatusText(voice: AudioRoomSnapshot): { title: string; detail: string } {
  switch (voice.state) {
    case "connected":
      return {
        title: voice.isMicOpen ? "Voice on — you are talking" : "Voice connected",
        detail: "Hold Space to talk to the other players.",
      };
    case "connecting":
      return { title: "Connecting voice…", detail: "You can play while it connects." };
    case "reconnecting":
      return { title: "Voice reconnecting…", detail: "Hang tight — the game keeps going." };
    case "mic_denied":
      return {
        title: "Microphone blocked",
        detail: "You can hear the others. Allow the microphone in your browser, then hold Space.",
      };
    case "superseded":
      return {
        title: "Voice active in another tab",
        detail: "Close the other tab to talk from this one.",
      };
    default:
      return {
        title: "Voice unavailable",
        detail: "Game announcements carry everything essential.",
      };
  }
}

export function LobbyScreen({
  code,
  room,
}: {
  code: string;
  room: ReturnType<typeof useGameRoom>;
}) {
  const [copied, setCopied] = useState(false);
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const { snapshot, players, playerId, me, isHost, canStart } = room;
  const size = snapshot?.size ?? 5;
  const voice = useAudioRoom();
  const voiceById = new Map(voice.participants.map((p) => [p.id, p]));
  const localVoice = voice.participants.find((p) => p.isLocal);
  const voiceStatus = voiceStatusText(voice);

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — the code on screen is the fallback.
    }
  };

  const notReady = players.filter((p) => !p.ready);
  const hint =
    players.length < MIN_PLAYERS
      ? "Waiting for more players to join."
      : notReady.length > 0
        ? `Waiting for ${notReady
            .map((p) => (p.id === playerId ? "you" : p.name))
            .join(" and ")} to be ready.`
        : isHost
          ? "Everyone is ready — start when you like."
          : `Waiting for ${players.find((p) => p.id === snapshot?.hostId)?.name ?? "the host"} to start the game.`;

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <header className="flex justify-between items-center px-8 py-2.5 border-b-3 border-ink shrink-0">
        <span className="font-extrabold text-xl tracking-[0.04em]">BINGO</span>
        <span className="font-bold text-base text-ink-soft">Lobby</span>
      </header>
      <main className="w-full max-w-[960px] mx-auto px-6 py-3 flex-1 min-h-0 flex flex-col justify-center gap-[clamp(8px,2.2vh,20px)]">
        <div className="flex items-center justify-center gap-6 flex-wrap">
          <h1
            ref={headingRef}
            tabIndex={-1}
            aria-label={`Lobby. Room code ${code}.`}
            className="font-extrabold m-0 tracking-[0.06em] font-mono leading-none outline-none"
            style={{ fontSize: "clamp(36px, 8vh, 72px)" }}
          >
            {code}
          </h1>
          <Button variant="secondary" className="h-12 px-5 text-lg" onClick={copyInvite}>
            <span aria-hidden="true">{copied ? "✓ " : "⧉ "}</span>
            {copied ? "Copied" : "Copy invite link"}
          </Button>
        </div>
        <div className="flex flex-col sm:flex-row gap-5">
          {Array.from({ length: MAX_PLAYERS }, (_, seat) => {
            const player = players.find((p) => p.seat === seat);
            if (!player) {
              return (
                <div
                  key={seat}
                  className="flex-1 border-3 border-dashed border-ink-soft rounded p-4 flex items-center justify-center"
                >
                  <span className="text-lg font-bold text-ink-soft text-center">
                    Waiting for player {seat + 1}…
                  </span>
                </div>
              );
            }
            const isYou = player.id === playerId;
            return (
              <LobbyPlayerCard
                key={player.id}
                player={{
                  symbol: SEAT_SYMBOLS[player.seat],
                  name: isYou ? "You" : player.name,
                  letters: 0,
                  micOn: voiceById.get(player.id)?.micOn ?? false,
                  speaking: voiceById.get(player.id)?.speaking,
                  connected: player.connected,
                }}
                ready={player.ready}
                onToggleReady={isYou ? () => room.setReady(!me?.ready) : undefined}
              />
            );
          })}
        </div>
        <Panel className="px-6 py-3 flex items-center gap-6 flex-wrap">
          <div className="flex flex-col gap-1 flex-1 min-w-[260px]" role="status">
            <span className="text-lg font-extrabold">{voiceStatus.title}</span>
            <span className="text-base text-ink-soft">{voiceStatus.detail}</span>
          </div>
          <MicMeter level={localVoice?.audioLevel ?? 0} micOn={voice.isMicOpen} />
        </Panel>
        <LevelPicker
          selectedSize={size}
          onSelect={isHost ? room.setLevel : undefined}
          disabled={!isHost}
        />
        <div className="flex items-center gap-5 flex-wrap">
          <Button
            softDisabled={!canStart}
            aria-label={canStart ? undefined : `Start game. ${hint}`}
            className="h-14 px-8 text-xl"
            onClick={() => canStart && room.startGame()}
          >
            Start game
          </Button>
          <span className="text-base font-bold text-ink-soft">{hint}</span>
        </div>
      </main>
    </div>
  );
}
