import { MAX_SIZE, MIN_SIZE } from "./bingoGame";

export class ValidationError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

/**
 * Guards a display name. Names are no longer typed in by players — they are
 * derived from the signup email — but a username read back from the profiles
 * table still passes through here so a malformed row cannot push an oversized
 * name into a room snapshot.
 */
export function validateName(raw: unknown): string {
  if (typeof raw !== "string") throw new ValidationError("bad_name", "Name is required.");
  const name = raw.trim();
  if (name.length < 1 || name.length > 24) {
    throw new ValidationError("bad_name", "Name must be 1–24 characters.");
  }
  return name;
}

export function validateSize(raw: unknown): number {
  if (!Number.isInteger(raw) || (raw as number) < MIN_SIZE || (raw as number) > MAX_SIZE) {
    throw new ValidationError(
      "bad_size",
      `Board size must be between ${MIN_SIZE} and ${MAX_SIZE}.`,
    );
  }
  return raw as number;
}

/** Canonical room codes look like "TIGER-MOON". */
export function normalizeRoomCode(raw: unknown): string {
  if (typeof raw !== "string") throw new ValidationError("bad_code", "Room code is required.");
  const code = raw.trim().toUpperCase().replace(/[\s_]+/g, "-");
  if (!/^[A-Z]+-[A-Z]+$/.test(code)) {
    throw new ValidationError("bad_code", "Room codes are two words, like TIGER-MOON.");
  }
  return code;
}

export function validateCalledNumber(raw: unknown, size: number): number {
  if (!Number.isInteger(raw) || (raw as number) < 1 || (raw as number) > size * size) {
    throw new ValidationError(
      "bad_number",
      `Numbers go from 1 to ${size * size}.`,
    );
  }
  return raw as number;
}
