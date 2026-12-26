import { describe, expect, it } from "vitest";
import { ABOUT_MAX, ageFrom, cleanAbout, cleanPersonName, cleanUsername, searchPrefix, splitName, usernameProblem } from "@/lib/profile";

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

describe("about me", () => {
  const today = new Date(Date.UTC(2026, 11, 26));
  const empty = { birthDate: null, school: null, city: null, bio: null };

  it("leaves everything optional", () => {
    expect(cleanAbout({}, today)).toEqual({ ok: true, value: empty });
    expect(cleanAbout({ birthDate: "", school: "  ", city: "\t", bio: "\n\n" }, today)).toEqual({ ok: true, value: empty });
    expect(cleanAbout({ birthDate: null, school: null }, today)).toEqual({ ok: true, value: empty });
    expect(cleanAbout(null, today)).toEqual({ ok: true, value: empty });
  });

  it("cleans school and city to one tidy line", () => {
    const r = cleanAbout({ school: "  Sint-Jan \n  Berchmans  ", city: "Gent\u0000\u202e" }, today);
    expect(r).toEqual({ ok: true, value: { ...empty, school: "Sint-Jan Berchmans", city: "Gent" } });
  });

  it("keeps line breaks in the bio, at most 3 in a row", () => {
    const r = cleanAbout({ bio: "  Hello\r\nworld  \n\n\n\n\n\nbye\u0007 " }, today);
    expect(r).toEqual({ ok: true, value: { ...empty, bio: "Hello\nworld\n\n\nbye" } });
  });

  it("refuses texts that are too long", () => {
    expect(cleanAbout({ school: "x".repeat(ABOUT_MAX.school) }, today).ok).toBe(true);
    expect(cleanAbout({ school: "x".repeat(ABOUT_MAX.school + 1) }, today)).toEqual({ ok: false, field: "school" });
    expect(cleanAbout({ city: "x".repeat(ABOUT_MAX.city + 1) }, today)).toEqual({ ok: false, field: "city" });
    expect(cleanAbout({ bio: "x".repeat(ABOUT_MAX.bio) }, today).ok).toBe(true);
    expect(cleanAbout({ bio: "x".repeat(ABOUT_MAX.bio + 1) }, today)).toEqual({ ok: false, field: "bio" });
    // Counted after cleaning: extra spaces do not count.
    expect(cleanAbout({ city: `  ${"x".repeat(ABOUT_MAX.city)}   ` }, today).ok).toBe(true);
  });

  it("accepts only a real, past birth date", () => {
    expect(cleanAbout({ birthDate: "2000-12-26" }, today)).toEqual({ ok: true, value: { ...empty, birthDate: "2000-12-26" } });
    expect(cleanAbout({ birthDate: " 2026-12-26 " }, today)).toEqual({ ok: true, value: { ...empty, birthDate: "2026-12-26" } });
    expect(cleanAbout({ birthDate: "2026-12-27" }, today)).toEqual({ ok: false, field: "birthDate" });
    expect(cleanAbout({ birthDate: "2001-02-29" }, today)).toEqual({ ok: false, field: "birthDate" });
    expect(cleanAbout({ birthDate: "1890-01-01" }, today)).toEqual({ ok: false, field: "birthDate" });
    expect(cleanAbout({ birthDate: "26/12/2000" }, today)).toEqual({ ok: false, field: "birthDate" });
  });

  it("refuses values that are not text", () => {
    expect(cleanAbout({ birthDate: 2000 }, today)).toEqual({ ok: false, field: "birthDate" });
    expect(cleanAbout({ school: ["x"] }, today)).toEqual({ ok: false, field: "school" });
    expect(cleanAbout({ bio: { x: 1 } }, today)).toEqual({ ok: false, field: "bio" });
  });
});
