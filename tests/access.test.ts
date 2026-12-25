import { describe, expect, it } from "vitest";
import { canViewTree, isAdmin } from "@/lib/access";

describe("access", () => {
  it("only approved, verified accounts see the tree", () => {
    expect(canViewTree(null)).toBe(false);
    expect(canViewTree({ emailVerified: true, status: "pending" })).toBe(false);
    expect(canViewTree({ emailVerified: true, status: "rejected" })).toBe(false);
    expect(canViewTree({ emailVerified: false, status: "approved" })).toBe(false);
    expect(canViewTree({ emailVerified: true, status: "approved" })).toBe(true);
  });

  it("only an approved admin manages access", () => {
    expect(isAdmin({ emailVerified: true, status: "approved", role: "member" })).toBe(false);
    expect(isAdmin({ emailVerified: false, status: "approved", role: "admin" })).toBe(false);
    expect(isAdmin({ emailVerified: true, status: "approved", role: "admin" })).toBe(true);
  });
});
