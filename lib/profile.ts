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

export type AboutField = "birthDate" | "school" | "city" | "bio";
export type About = { birthDate: string | null; school: string | null; city: string | null; bio: string | null };

// Control characters and invisible text-direction marks (they can make text look like something else).
const INVISIBLE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

/** One line of text: no control characters, single spaces, trimmed; "" for nothing. */
function oneLine(v: string): string {
  return v.replace(/[\t\n\r]/g, " ").replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
}

/** A short text with line breaks: at most 3 empty-ish breaks in a row, no spaces at line ends. */
function multiLine(v: string): string {
  return v
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(INVISIBLE, "")
    .replace(/[ \u00a0]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

/**
 * The optional "about me" from the browser. Everything may be left empty (→ null).
 * Refuses (with the field) a text that is too long or a birth date that is not a real, past date.
 */
export function cleanAbout(
  input: unknown,
  today: Date = new Date(),
): { ok: true; value: About } | { ok: false; field: AboutField } {
  const o = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const value: About = { birthDate: null, school: null, city: null, bio: null };

  const raw = (k: AboutField): string | null | false => {
    const v = o[k];
    if (v === undefined || v === null) return null;
    return typeof v === "string" ? v : false;
  };

  const date = raw("birthDate");
  if (date === false) return { ok: false, field: "birthDate" };
  if (date !== null && date.trim()) {
    const d = date.trim();
    if (ageFrom(d, today) === null) return { ok: false, field: "birthDate" };
    value.birthDate = d;
  }

  for (const k of ["school", "city", "bio"] as const) {
    const v = raw(k);
    if (v === false) return { ok: false, field: k };
    if (v === null) continue;
    const t = k === "bio" ? multiLine(v) : oneLine(v);
    if (t.length > ABOUT_MAX[k]) return { ok: false, field: k };
    value[k] = t || null;
  }
  return { ok: true, value };
}
