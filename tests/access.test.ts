import { describe, expect, it } from "vitest";
import { canEditTree, canOwnTree, canUseSite, canViewTree, isAdmin } from "@/lib/access";

describe("access", () => {
  it("verified, not blocked accounts may use the site", () => {
    expect(canUseSite(null)).toBe(false);
    expect(canUseSite({ emailVerified: false, status: "active" })).toBe(false);
    expect(canUseSite({ emailVerified: true, status: "blocked" })).toBe(false);
    expect(canUseSite({ emailVerified: true, status: "rejected" })).toBe(false);
    expect(canUseSite({ emailVerified: true, status: "active" })).toBe(true);
    // Accounts from before friend requests existed.
    expect(canUseSite({ emailVerified: true, status: "pending" })).toBe(true);
    expect(canUseSite({ emailVerified: true, status: "approved" })).toBe(true);
  });

  it("only a usable admin account is admin", () => {
    expect(isAdmin({ emailVerified: true, status: "active", role: "member" })).toBe(false);
    expect(isAdmin({ emailVerified: true, status: "blocked", role: "admin" })).toBe(false);
    expect(isAdmin({ emailVerified: true, status: "active", role: "admin" })).toBe(true);
  });

  it("an admin has no tree of their own", () => {
    expect(canOwnTree({ emailVerified: true, status: "active", role: "admin" })).toBe(false);
    expect(canOwnTree({ emailVerified: true, status: "active", role: "member" })).toBe(true);
  });

  it("a tree is seen by its owner and friends, and changed only by its owner", () => {
    expect(canViewTree("me", "me", false)).toBe(true);
    expect(canViewTree("stranger", "me", false)).toBe(false);
    expect(canViewTree("friend", "me", true)).toBe(true);
    expect(canEditTree("me", "me")).toBe(true);
    expect(canEditTree("friend", "me")).toBe(false);
  });
});
