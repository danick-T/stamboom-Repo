import type { AddKind, AddRequest, Gender, PersonDraft } from "./types";

/** Checks everything that comes from the browser. Pure, so it can be tested. */

const KINDS: AddKind[] = ["parent", "partner", "child", "sibling", "grandparent", "auntUncle", "cousin", "cousinChild"];
export const LIMITS = { name: 80, prefix: 20, nickname: 60, realName: 80, location: 80, description: 500 } as const;
export const MAX_PHOTO_BYTES = 300 * 1024;

const text = (v: unknown, max: number): string | undefined => {
  if (typeof v !== "string") return undefined;
  const t = v.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : undefined;
};
const id = (v: unknown): string | undefined => (typeof v === "string" && /^[\w:-]{1,64}$/.test(v) ? v : undefined);

export function cleanDraft(input: unknown): PersonDraft | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  const gender = o.gender;
  if (gender !== "m" && gender !== "f" && gender !== "u") return null;
  // A description keeps its line breaks.
  const description =
    typeof o.description === "string" ? o.description.replace(/\r\n/g, "\n").trim().slice(0, LIMITS.description) || undefined : undefined;
  return {
    name: text(o.name, LIMITS.name) ?? null,
    gender: gender as Gender,
    prefix: text(o.prefix, LIMITS.prefix),
    nickname: text(o.nickname, LIMITS.nickname),
    realName: text(o.realName, LIMITS.realName),
    location: text(o.location, LIMITS.location),
    description,
    deceased: o.deceased === true || undefined,
  };
}

export function cleanAddRequest(input: unknown): AddRequest | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  if (!KINDS.includes(o.kind as AddKind)) return null;
  const person = cleanDraft(o.person);
  if (!person) return null;
  return {
    kind: o.kind as AddKind,
    targetId: id(o.targetId),
    viaId: id(o.viaId),
    otherParentId: id(o.otherParentId) ?? null,
    shareParent: id(o.shareParent),
    side: o.side === "mom" || o.side === "dad" ? o.side : undefined,
    partnerStatus: o.partnerStatus === "ex" ? "ex" : "current",
    person,
  };
}

export const cleanId = id;

/** A small JPEG/PNG/WebP sent as a data URL. Returns the parts to store, or null. */
export function cleanPhoto(dataUrl: unknown): { mime: string; data: string } | null {
  if (typeof dataUrl !== "string") return null;
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!m) return null;
  const [, mime, data] = m;
  const bytes = Buffer.from(data, "base64");
  if (bytes.length === 0 || bytes.length > MAX_PHOTO_BYTES) return null;
  // The bytes must really be that kind of image.
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  const ok = (mime === "image/jpeg" && isJpeg) || (mime === "image/png" && isPng) || (mime === "image/webp" && isWebp);
  return ok ? { mime, data } : null;
}

/**
 * A "return to" address after logging in, from a ?next= parameter: only a path
 * on this site (no other domains, no "//evil.com", no "/\\evil.com"), else null.
 */
export function safeNext(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 300) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\s]/.test(value)) return null;
  return value;
}
