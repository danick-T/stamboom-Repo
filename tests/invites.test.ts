import { describe, expect, it } from "vitest";
import { hashToken, INVITE_DAYS, inviteExpiry, isExpired, isTokenShape, newToken } from "@/lib/invites";

describe("join links", () => {
  it("makes long, URL-safe, different tokens", () => {
    const a = newToken();
    const b = newToken();
    expect(a).toHaveLength(43);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(a).not.toBe(b);
    expect(isTokenShape(a)).toBe(true);
  });

  it("stores only a fixed hash of the token", () => {
    const t = newToken();
    expect(hashToken(t)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toBe(hashToken(newToken()));
    expect(hashToken(t)).not.toContain(t);
  });

  it("refuses anything that is not a token", () => {
    expect(isTokenShape("")).toBe(false);
    expect(isTokenShape("short")).toBe(false);
    expect(isTokenShape("a".repeat(44))).toBe(false);
    expect(isTokenShape("a".repeat(42) + "/")).toBe(false);
    expect(isTokenShape("a".repeat(42) + "=")).toBe(false);
    expect(isTokenShape("../../" + "a".repeat(37))).toBe(false);
    expect(isTokenShape(null)).toBe(false);
    expect(isTokenShape(123)).toBe(false);
    expect(isTokenShape("a".repeat(43))).toBe(true);
  });

  it("stays open for 14 days", () => {
    const now = new Date("2026-01-01T12:00:00Z");
    const until = inviteExpiry(now);
    expect(INVITE_DAYS).toBe(14);
    expect(until.toISOString()).toBe("2026-01-15T12:00:00.000Z");
    expect(isExpired(until, now)).toBe(false);
    expect(isExpired(until, new Date("2026-01-15T11:59:59Z"))).toBe(false);
    expect(isExpired(until, until)).toBe(true);
    expect(isExpired(until, new Date("2026-02-01T00:00:00Z"))).toBe(true);
  });
});
