import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "../validators";

// authenticateSocket talks to Supabase, so the client factory is stubbed. The
// logic under test is the trust decision: which claims are accepted, and which
// username ends up on the player.
const getClaims = vi.fn();
const maybeSingle = vi.fn();

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getClaims },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle }) }),
    }),
  }),
}));

const { authenticateSocket } = await import("../auth");

const VALID = {
  sub: "11111111-1111-4111-8111-111111111111",
  role: "authenticated",
  email: "john.doe@example.com",
  exp: 2_000_000_000,
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  getClaims.mockReset();
  maybeSingle.mockReset().mockResolvedValue({ data: null });
});

async function expectUnauthorized(token: unknown) {
  await expect(authenticateSocket(token)).rejects.toMatchObject({
    code: "unauthorized",
  });
  await expect(authenticateSocket(token)).rejects.toBeInstanceOf(ValidationError);
}

describe("authenticateSocket", () => {
  it("rejects a missing or non-string token without calling Supabase", async () => {
    await expectUnauthorized(undefined);
    await expectUnauthorized("");
    await expectUnauthorized(42);
    await expectUnauthorized({ accessToken: "nice try" });
    expect(getClaims).not.toHaveBeenCalled();
  });

  it("rejects an unverifiable token", async () => {
    getClaims.mockResolvedValue({ data: null, error: { message: "bad jwt" } });
    await expectUnauthorized("forged.token.here");
  });

  it("rejects the no-session result, where both data and error are null", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    await expectUnauthorized("stale.token.here");
  });

  it("rejects a token that is not for an authenticated user", async () => {
    getClaims.mockResolvedValue({ data: { claims: { ...VALID, role: "anon" } } });
    await expectUnauthorized("anon.token.here");
  });

  it("rejects anonymous sign-ins, which also carry the authenticated role", async () => {
    getClaims.mockResolvedValue({
      data: { claims: { ...VALID, is_anonymous: true } },
    });
    await expectUnauthorized("anonymous.token.here");
  });

  it("verifies the supplied token explicitly, so no refresh can be triggered", async () => {
    getClaims.mockResolvedValue({ data: { claims: VALID } });
    await authenticateSocket("good.token.here");
    expect(getClaims).toHaveBeenCalledWith("good.token.here");
  });

  it("prefers the stored username, which may carry a collision suffix", async () => {
    getClaims.mockResolvedValue({ data: { claims: VALID } });
    maybeSingle.mockResolvedValue({ data: { username: "john.doe2" } });

    await expect(authenticateSocket("good.token.here")).resolves.toEqual({
      userId: VALID.sub,
      username: "john.doe2",
      expiresAtMs: VALID.exp * 1000,
    });
  });

  it("falls back to the derived name when the profile row is missing", async () => {
    getClaims.mockResolvedValue({ data: { claims: VALID } });
    maybeSingle.mockResolvedValue({ data: null });

    const identity = await authenticateSocket("good.token.here");
    expect(identity.username).toBe("john.doe");
  });

  it("falls back rather than letting a malformed profile row through", async () => {
    getClaims.mockResolvedValue({ data: { claims: VALID } });
    maybeSingle.mockResolvedValue({ data: { username: "x".repeat(200) } });

    const identity = await authenticateSocket("good.token.here");
    expect(identity.username).toBe("john.doe");
  });

  it("still resolves an identity when the token carries no email", async () => {
    getClaims.mockResolvedValue({
      data: { claims: { ...VALID, email: undefined } },
    });

    const identity = await authenticateSocket("good.token.here");
    expect(identity.username).toBe("player");
    expect(identity.userId).toBe(VALID.sub);
  });
});
