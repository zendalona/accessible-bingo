import { describe, expect, it } from "vitest";
import {
  ValidationError,
  normalizeRoomCode,
  validateCalledNumber,
  validateName,
  validateSize,
} from "../validators";

describe("validateName", () => {
  it("trims and accepts 1–24 chars", () => {
    expect(validateName("  Priya ")).toBe("Priya");
  });
  it("rejects empty and too-long names", () => {
    expect(() => validateName("   ")).toThrow(ValidationError);
    expect(() => validateName("x".repeat(25))).toThrow(ValidationError);
    expect(() => validateName(42)).toThrow(ValidationError);
  });
});

describe("validateSize", () => {
  it("accepts 3..8 only", () => {
    expect(validateSize(5)).toBe(5);
    expect(() => validateSize(2)).toThrow(ValidationError);
    expect(() => validateSize(9)).toThrow(ValidationError);
    expect(() => validateSize(4.5)).toThrow(ValidationError);
  });
});

describe("normalizeRoomCode", () => {
  it("normalizes spacing/case to TIGER-MOON form", () => {
    expect(normalizeRoomCode("tiger moon")).toBe("TIGER-MOON");
    expect(normalizeRoomCode(" TIGER-MOON ")).toBe("TIGER-MOON");
    expect(normalizeRoomCode("tiger_moon")).toBe("TIGER-MOON");
  });
  it("rejects malformed codes", () => {
    expect(() => normalizeRoomCode("X7K2Q")).toThrow(ValidationError);
    expect(() => normalizeRoomCode("")).toThrow(ValidationError);
    expect(() => normalizeRoomCode(undefined)).toThrow(ValidationError);
  });
});

describe("validateCalledNumber", () => {
  it("bounds by size²", () => {
    expect(validateCalledNumber(25, 5)).toBe(25);
    expect(() => validateCalledNumber(26, 5)).toThrow(ValidationError);
    expect(() => validateCalledNumber(0, 5)).toThrow(ValidationError);
    expect(() => validateCalledNumber("17", 5)).toThrow(ValidationError);
  });
});
