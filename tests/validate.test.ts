import { describe, expect, it } from "vitest";
import { cleanAddRequest, cleanDraft, cleanPhoto, MAX_PHOTO_BYTES } from "@/lib/validate";

describe("checking input", () => {
  it("cleans a person", () => {
    expect(cleanDraft({ name: "  Aline  ", gender: "f", nickname: "" })).toEqual({
      name: "Aline", gender: "f", prefix: undefined, nickname: undefined, realName: undefined, location: undefined, description: undefined,
    });
    expect(cleanDraft({ name: "", gender: "u" })!.name).toBeNull();
    expect(cleanDraft({ name: "X", gender: "x" })).toBeNull();
    expect(cleanDraft({ name: "X", gender: "m", description: "a".repeat(900) })!.description).toHaveLength(500);
  });

  it("keeps 'passed away' only when it is really true", () => {
    expect(cleanDraft({ name: "Jean", gender: "m", deceased: true })!.deceased).toBe(true);
    expect(cleanDraft({ name: "Jean", gender: "m", deceased: "yes" })!.deceased).toBeUndefined();
    expect(cleanDraft({ name: "Jean", gender: "m" })!.deceased).toBeUndefined();
  });

  it("keeps the shared parent of a half-sibling", () => {
    const r = cleanAddRequest({ kind: "sibling", shareParent: "gert", otherParentId: "lisa", person: { name: "Kian", gender: "m", deceased: true } })!;
    expect(r.shareParent).toBe("gert");
    expect(r.otherParentId).toBe("lisa");
    expect(r.person.deceased).toBe(true);
    expect(cleanAddRequest({ kind: "sibling", shareParent: "x'; drop", person: { name: "K", gender: "m" } })!.shareParent).toBeUndefined();
  });

  it("refuses unknown kinds and odd ids", () => {
    expect(cleanAddRequest({ kind: "boss", person: { name: "X", gender: "m" } })).toBeNull();
    expect(cleanAddRequest({ kind: "child", targetId: "a'; drop", person: { name: "X", gender: "m" } })!.targetId).toBeUndefined();
  });

  it("only takes real, small images", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]).toString("base64");
    expect(cleanPhoto(`data:image/png;base64,${png}`)).toEqual({ mime: "image/png", data: png });
    expect(cleanPhoto(`data:image/jpeg;base64,${png}`)).toBeNull(); // says jpeg, is png
    expect(cleanPhoto(`data:image/svg+xml;base64,${png}`)).toBeNull();
    const big = Buffer.alloc(MAX_PHOTO_BYTES + 10, 0xff).toString("base64");
    expect(cleanPhoto(`data:image/jpeg;base64,${big}`)).toBeNull();
  });
});

describe("safeNext", () => {
  it("only allows paths on this site", async () => {
    const { safeNext } = await import("@/lib/validate");
    expect(safeNext("/join/abc_DEF-123")).toBe("/join/abc_DEF-123");
    expect(safeNext("/friends?x=1")).toBe("/friends?x=1");
    expect(safeNext("https://evil.com")).toBeNull();
    expect(safeNext("//evil.com")).toBeNull();
    expect(safeNext("/\\evil.com")).toBeNull();
    expect(safeNext("/a b")).toBeNull();
    expect(safeNext("javascript:alert(1)")).toBeNull();
    expect(safeNext(undefined)).toBeNull();
  });
});
