import { describe, expect, it } from "vitest";
import { MAX_USERNAME_LENGTH, usernameFromEmail } from "../username";
import { safePath } from "../safePath";

describe("usernameFromEmail", () => {
  it("takes the email local part", () => {
    expect(usernameFromEmail("john.doe@gmail.com")).toBe("john.doe");
  });

  it("lowercases and keeps dots, dashes and underscores", () => {
    expect(usernameFromEmail("John_Doe-2@Example.COM")).toBe("john_doe-2");
  });

  it("strips characters a screen reader cannot read predictably", () => {
    expect(usernameFromEmail("j!o#h$n%+tag@x.com")).toBe("johntag");
    expect(usernameFromEmail("añdrés@x.com")).toBe("adrs");
  });

  it("trims leading and trailing separators", () => {
    expect(usernameFromEmail("._-jane-_.@x.com")).toBe("jane");
  });

  it("clamps to the display ceiling", () => {
    const long = "a".repeat(60);
    expect(usernameFromEmail(`${long}@x.com`)).toHaveLength(MAX_USERNAME_LENGTH);
  });

  it("falls back to 'player' when nothing usable survives", () => {
    expect(usernameFromEmail("@x.com")).toBe("player");
    expect(usernameFromEmail("...@x.com")).toBe("player");
    expect(usernameFromEmail("!!!@x.com")).toBe("player");
    expect(usernameFromEmail("")).toBe("player");
  });

  it("never returns something validateName would reject", () => {
    for (const email of ["@x.com", "a@x.com", `${"z".repeat(80)}@x.com`]) {
      const name = usernameFromEmail(email);
      expect(name.length).toBeGreaterThanOrEqual(1);
      expect(name.length).toBeLessThanOrEqual(MAX_USERNAME_LENGTH);
    }
  });
});

describe("safePath", () => {
  it("keeps same-origin paths", () => {
    expect(safePath("/room/tiger-moon")).toBe("/room/tiger-moon");
    expect(safePath("/")).toBe("/");
  });

  it("rejects off-site redirects", () => {
    expect(safePath("//evil.com")).toBe("/");
    expect(safePath("/\\evil.com")).toBe("/");
    expect(safePath("https://evil.com")).toBe("/");
    expect(safePath("javascript:alert(1)")).toBe("/");
  });

  it("rejects non-strings", () => {
    expect(safePath(null)).toBe("/");
    expect(safePath(undefined)).toBe("/");
    expect(safePath(42)).toBe("/");
  });
});
