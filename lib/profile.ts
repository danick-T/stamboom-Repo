/** Rules for usernames and the first and last name of an account. */

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
export const NAME_MAX = 40;
export const SEARCH_MIN = 3;

/** "Danick.T " → "danick.t"; null when it breaks the rules (3–30 of a-z 0-9 _ .). */
export function cleanUsername(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().replace(/^@/, "").toLowerCase();
  if (v.length < USERNAME_MIN || v.length > USERNAME_MAX) return null;
  if (!/^[a-z0-9_.]+$/.test(v)) return null;
  return v;
}

/** Why a username is refused, for a hint while typing. */
export function usernameProblem(value: string): "short" | "long" | "chars" | null {
  const v = value.trim().replace(/^@/, "");
  if (v.length < USERNAME_MIN) return "short";
  if (v.length > USERNAME_MAX) return "long";
  if (!/^[a-zA-Z0-9_.]+$/.test(v)) return "chars";
  return null;
}

/** A first or last name: trimmed, single spaces, 1–40 characters, no control characters. */
export function cleanPersonName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  if (!v || v.length > NAME_MAX) return null;
  return v;
}

export const fullName = (first: string, last: string) => `${first} ${last}`.trim();

/** Best guess for older accounts that only have one name field: "Danick Tchang" → Danick / Tchang. */
export function splitName(name: string | null | undefined): { first: string; last: string } {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first: parts[0] ?? "", last: "" };
  return { first: parts[0], last: parts.slice(1).join(" ") };
}

/** The search text, ready for a LIKE pattern (wildcards escaped); null when too short. */
export function searchPrefix(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().replace(/^@/, "").toLowerCase();
  if (v.length < SEARCH_MIN || v.length > 100) return null;
  return v.replace(/[\\%_]/g, (c) => `\\${c}`);
}

// ── Optional "about me" ───────────────────────────────────────────────────

export const ABOUT_MAX = { school: 80, city: 60, bio: 300 } as const;

/** Whole years between a birth date ("YYYY-MM-DD") and today; null when unknown or not a real date. */
export function ageFrom(birthDate: string | null | undefined, today: Date = new Date()): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [y, m, d] = birthDate.split("-").map(Number);
  const born = new Date(Date.UTC(y, m - 1, d));
  if (born.getUTCFullYear() !== y || born.getUTCMonth() !== m - 1 || born.getUTCDate() !== d) return null;
  let age = today.getUTCFullYear() - y;
  if (today.getUTCMonth() + 1 < m || (today.getUTCMonth() + 1 === m && today.getUTCDate() < d)) age--;
  return age >= 0 && age <= 130 ? age : null;
}
