import { AccessToken } from "livekit-server-sdk";

export const DEFAULT_TOKEN_TTL_SECONDS = 21600; // 6h — reconnects mint fresh tokens anyway

export interface LiveKitConfig {
  apiKey: string;
  apiSecret: string;
  tokenTtlSeconds: number;
}

/**
 * Reads LiveKit credentials from the environment. Returns null when the
 * key/secret are absent so callers can disable voice without failing the
 * server. Must be called lazily (after Next's loadEnvConfig has populated
 * process.env), never at module scope.
 */
export function loadLiveKitConfig(
  env: Record<string, string | undefined> = process.env,
): LiveKitConfig | null {
  const apiKey = env.LIVEKIT_API_KEY?.trim();
  const apiSecret = env.LIVEKIT_API_SECRET?.trim();
  if (!apiKey || !apiSecret) return null;
  const ttl = Number(env.LIVEKIT_TOKEN_TTL_SECONDS);
  return {
    apiKey,
    apiSecret,
    tokenTtlSeconds:
      Number.isFinite(ttl) && ttl > 0 ? Math.floor(ttl) : DEFAULT_TOKEN_TTL_SECONDS,
  };
}

/**
 * Mints LiveKit access tokens for the voice room mirroring a game room.
 * Voice-only concerns live here — game logic must never leak in.
 */
export class LiveKitTokenService {
  constructor(private config: LiveKitConfig) {}

  async createToken(opts: {
    identity: string; // authenticated auth.users.id — same as the player id
    name: string; // display name from the authenticated profile
    roomCode: string; // canonical "TIGER-MOON" — doubles as the LiveKit room name
  }): Promise<string> {
    const token = new AccessToken(this.config.apiKey, this.config.apiSecret, {
      identity: opts.identity,
      name: opts.name,
      ttl: this.config.tokenTtlSeconds,
      metadata: JSON.stringify({ playerName: opts.name, roomCode: opts.roomCode }),
    });
    token.addGrant({
      roomJoin: true,
      room: opts.roomCode,
      canPublish: true,
      canSubscribe: true,
      canPublishData: false,
    });
    return token.toJwt();
  }
}
