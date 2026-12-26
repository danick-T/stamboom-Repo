import { createHash, randomBytes } from "node:crypto";

/** Join links and invites. Pure (no database), so it can be tested. */

/** How long a join link or an invite to an account stays open. */
export const INVITE_DAYS = 14;

/** A new secret for a join link: 32 random bytes, 43 characters, safe in a URL. */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Only this is stored, so a stolen database cannot be used to join a tree. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Looks like a token made by `newToken` (checked before touching the database). */
export function isTokenShape(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}

/** When an invite made now stops working. */
export function inviteExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + INVITE_DAYS * 24 * 60 * 60 * 1000);
}

export function isExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}
