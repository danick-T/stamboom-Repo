import { describe, expect, it } from "vitest";
import { ageFrom, cleanPersonName, cleanUsername, searchPrefix, splitName, usernameProblem } from "@/lib/profile";

describe("usernames", () => {
  it("normalizes and checks the rules", () => {
    expect(cleanUsername(" Danick.T ")).toBe("danick.t");
    expect(cleanUsername("@danick_t")).toBe("danick_t");
    expect(cleanUsername("da")).toBeNull();
    expect(cleanUsername("a".repeat(31))).toBeNull();
    expect(cleanUsername("dan ick")).toBeNull();
    expect(cleanUsername("danïck")).toBeNull();
    expect(cleanUsername("dan@x")).toBeNull();
    expect(cleanUsername(42)).toBeNull();
  });
  it("explains what is wrong", () => {
    expect(usernameProblem("ab")).toBe("short");
    expect(usernameProblem("a-b-c")).toBe("chars");
    expect(usernameProblem("Danick")).toBeNull();
  });
});

describe("names", () => {
  it("cleans first and last names", () => {
    expect(cleanPersonName("  Jean   Pierre ")).toBe("Jean Pierre");
    expect(cleanPersonName("Gaëlle")).toBe("Gaëlle");
    expect(cleanPersonName("   ")).toBeNull();
    expect(cleanPersonName("x".repeat(41))).toBeNull();
    expect(cleanPersonName("a\u0000b")).toBe("ab");
  });
  it("splits an old single name", () => {
    expect(splitName("Danick Tchang")).toEqual({ first: "Danick", last: "Tchang" });
    expect(splitName("Jean de la Fontaine")).toEqual({ first: "Jean", last: "de la Fontaine" });
    expect(splitName("Alpha")).toEqual({ first: "Alpha", last: "" });
    expect(splitName(null)).toEqual({ first: "", last: "" });
  });
});

describe("search", () => {
  it("needs 3 characters and escapes wildcards", () => {
    expect(searchPrefix("da")).toBeNull();
    expect(searchPrefix(" Dan ")).toBe("dan");
    expect(searchPrefix("@dan_t")).toBe("dan\\_t");
    expect(searchPrefix("50%")).toBe("50\\%");
  });
});

describe("age", () => {
  const today = new Date(Date.UTC(2026, 11, 26));
  it("counts whole years", () => {
    expect(ageFrom("2000-12-26", today)).toBe(26);
    expect(ageFrom("2000-12-27", today)).toBe(25);
    expect(ageFrom("2026-12-26", today)).toBe(0);
  });
  it("refuses impossible dates", () => {
    expect(ageFrom("2001-02-30", today)).toBeNull();
    expect(ageFrom("2030-01-01", today)).toBeNull();
    expect(ageFrom("1800-01-01", today)).toBeNull();
    expect(ageFrom("26/12/2000", today)).toBeNull();
    expect(ageFrom(null, today)).toBeNull();
  });
});
