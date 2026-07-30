import type { AudioRoomSnapshot } from "@/lib/livekit/audioRoom";
import type { MicMode } from "@/lib/settings";

/**
 * One title/detail pair per voice state, shared by the lobby panel and the
 * always-present room controls. The connected case names the current mic mode,
 * because "how do I talk right now?" has two different answers.
 */
export function voiceStatusText(
  voice: AudioRoomSnapshot,
  micMode: MicMode = "ptt",
): { title: string; detail: string } {
  switch (voice.state) {
    case "connected":
      if (micMode === "always") {
        return {
          title: voice.isMicOpen
            ? "Always Talk on — your mic is live"
            : "Always Talk on — opening your mic…",
          detail: "Press M to go back to push-to-talk.",
        };
      }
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
        detail:
          "You can hear the others. Allow the microphone in your browser, then hold Space.",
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
