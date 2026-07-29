import { describe, expect, it } from "vitest";
import {
  DEFAULT_TOKEN_TTL_SECONDS,
  LiveKitTokenService,
  loadLiveKitConfig,
} from "../livekit/tokenService";

const CONFIG = { apiKey: "devkey", apiSecret: "secret", tokenTtlSeconds: 3600 };

function decodePayload(jwt: string): Record<string, unknown> {
  const [, payload] = jwt.split(".");
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
}

describe("loadLiveKitConfig", () => {
  it("returns null when key or secret is missing", () => {
    expect(loadLiveKitConfig({})).toBeNull();
    expect(loadLiveKitConfig({ LIVEKIT_API_KEY: "k" })).toBeNull();
    expect(loadLiveKitConfig({ LIVEKIT_API_SECRET: "s" })).toBeNull();
    expect(loadLiveKitConfig({ LIVEKIT_API_KEY: "  ", LIVEKIT_API_SECRET: "s" })).toBeNull();
  });

  it("parses credentials and TTL", () => {
    expect(
      loadLiveKitConfig({
        LIVEKIT_API_KEY: "k",
        LIVEKIT_API_SECRET: "s",
        LIVEKIT_TOKEN_TTL_SECONDS: "120",
      }),
    ).toEqual({ apiKey: "k", apiSecret: "s", tokenTtlSeconds: 120 });
  });

  it("falls back to the default TTL on absent or bad values", () => {
    const base = { LIVEKIT_API_KEY: "k", LIVEKIT_API_SECRET: "s" };
    expect(loadLiveKitConfig(base)?.tokenTtlSeconds).toBe(DEFAULT_TOKEN_TTL_SECONDS);
    expect(
      loadLiveKitConfig({ ...base, LIVEKIT_TOKEN_TTL_SECONDS: "nope" })?.tokenTtlSeconds,
    ).toBe(DEFAULT_TOKEN_TTL_SECONDS);
    expect(
      loadLiveKitConfig({ ...base, LIVEKIT_TOKEN_TTL_SECONDS: "-5" })?.tokenTtlSeconds,
    ).toBe(DEFAULT_TOKEN_TTL_SECONDS);
  });
});

describe("LiveKitTokenService.createToken", () => {
  const service = new LiveKitTokenService(CONFIG);
  const opts = {
    identity: "player-uuid-1",
    name: "Priya",
    roomCode: "TIGER-MOON",
  };

  it("mints a JWT with identity, name, and video grants", async () => {
    const jwt = await service.createToken(opts);
    const payload = decodePayload(jwt);
    expect(payload.sub).toBe("player-uuid-1");
    expect(payload.name).toBe("Priya");
    expect(payload.iss).toBe("devkey");
    expect(payload.video).toMatchObject({
      roomJoin: true,
      room: "TIGER-MOON",
      canPublish: true,
      canSubscribe: true,
      canPublishData: false,
    });
  });

  it("carries playerName and roomCode as metadata", async () => {
    const payload = decodePayload(await service.createToken(opts));
    expect(JSON.parse(payload.metadata as string)).toEqual({
      playerName: "Priya",
      roomCode: "TIGER-MOON",
    });
  });

  it("expires tokenTtlSeconds after issuance", async () => {
    const payload = decodePayload(await service.createToken(opts));
    expect((payload.exp as number) - (payload.nbf as number)).toBe(3600);
  });
});
