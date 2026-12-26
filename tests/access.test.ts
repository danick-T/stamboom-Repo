import { describe, expect, it } from "vitest";
import { canEditRole, canEditTree, canJoinTree, canManageRole, canOwnTree, canSeeProfile, canUseSite, canViewRole, canViewTree, isAdmin, treeRole } from "@/lib/access";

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

describe("tree members", () => {
  it("gives each person a role", () => {
    expect(treeRole("me", "me")).toBe("owner");
    expect(treeRole("aunt", "me", { member: "editor" })).toBe("editor");
    expect(treeRole("cousin", "me", { member: "viewer", friends: true })).toBe("viewer");
    expect(treeRole("friend", "me", { friends: true })).toBe("friend");
    expect(treeRole("stranger", "me")).toBeNull();
  });
  it("decides who may look, edit and manage", () => {
    expect(canViewRole("viewer")).toBe(true);
    expect(canViewRole(null)).toBe(false);
    expect(canEditRole("editor")).toBe(true);
    expect(canEditRole("viewer")).toBe(false);
    expect(canEditRole("friend")).toBe(false);
    expect(canManageRole("owner")).toBe(true);
    expect(canManageRole("editor")).toBe(false);
    expect(canViewTree("cousin", "me", false, "viewer")).toBe(true);
    expect(canEditTree("aunt", "me", "editor")).toBe(true);
    expect(canEditTree("cousin", "me", "viewer")).toBe(false);
  });
  it("shows a profile only to people who know each other", () => {
    expect(canSeeProfile("me", "me")).toBe(true);
    expect(canSeeProfile("a", "b", { friends: true })).toBe(true);
    expect(canSeeProfile("a", "b", { sharedTree: true })).toBe(true);
    expect(canSeeProfile("a", "b")).toBe(false);
  });
  it("keeps admins out of trees", () => {
    expect(canJoinTree({ emailVerified: true, role: "member" })).toBe(true);
    expect(canJoinTree({ emailVerified: true, role: "admin" })).toBe(false);
    expect(canJoinTree({ emailVerified: false, role: "member" })).toBe(false);
  });
});
