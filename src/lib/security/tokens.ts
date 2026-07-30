import { timingSafeEqual } from "node:crypto";

/** Constant-time string equality for capability tokens. */
export function safeEqualToken(expected: string | null | undefined, provided: string | null | undefined): boolean {
  if (!expected || !provided) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(provided);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function createOpaqueId(size = 16): string {
  const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz";
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export function createAccessToken(): string {
  return createOpaqueId(32);
}

export function createDeleteToken(): string {
  return createOpaqueId(40);
}

export function createShareToken(): string {
  return createOpaqueId(24);
}
