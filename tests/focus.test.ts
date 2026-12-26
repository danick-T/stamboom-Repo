import { describe, expect, it } from "vitest";
import { buildFamily, initials, personPath } from "@/lib/family";
import { focusGroups, focusLayout, LABEL_W } from "@/lib/focus";
import type { Person } from "@/lib/types";
import { people, ROOT_ID } from "./fixtures/danick-family";

const f = buildFamily(people, ROOT_ID);

/**
 * A blended family: my mother and father split up; my mother is now with Gert,
 * whose son Kian he had with his ex Ana. I have a partner and an ex.
 * Two loose parents, Zoe's, were never linked as a couple.
 */
function blendedFamily() {
  const p = (id: string, gender: Person["gender"], parents: string[] = [], partners: Person["partners"] = []): Person => ({
    id, name: id, gender, side: "self", parents, partners,
  });
  return buildFamily(
    [
      p("me", "m", ["mom", "dad"], [{ id: "love", status: "current" }, { id: "old", status: "ex" }]),
      p("love", "f"),
      p("old", "f"),
      p("mom", "f", [], [{ id: "dad", status: "ex" }, { id: "gert", status: "current" }]),
      p("dad", "m"),
      p("gert", "m", [], [{ id: "ana", status: "ex" }]),
      p("ana", "f"),
      p("kian", "m", ["gert", "ana"]),
      p("x", "m"),
      p("y", "f"),
      p("zoe", "f", ["x", "y"]),
      p("sam", "m", ["mom", "gert"]),
    ],
    "me",
  );
}

describe("focus view", () => {
  it("Danick: mom's family left, dad's family right", () => {
    const g = focusGroups(f, "danick");
    expect(g.parents).toEqual(["lydie", "william"]);
    expect(g.auntsLeft).toContain("berthe");
    expect(g.auntsLeft).toContain("famie");
    expect(g.auntsRight).not.toContain("berthe");
    expect(g.grandparents[0].sort()).toEqual(["amos-rene", "mbombo-sita"]);
    // Half-siblings through William on the right.
    expect(g.siblingsRight).toEqual(expect.arrayContaining(["dorise", "hillary", "william-jr"]));
    expect(g.siblingsLeft).not.toContain("dorise");
    expect([...g.siblingsLeft, ...g.siblingsRight]).toEqual(expect.arrayContaining(["lydiane", "gaelle"]));
  });

  it("Gracie: one parent, aunts on both sides, two sisters", () => {
    const g = focusGroups(f, "gracie");
    expect(g.parents).toEqual(["famie"]);
    expect(g.auntsLeft.length).toBeGreaterThan(0);
    expect(g.auntsRight.length).toBeGreaterThan(0);
    expect([...g.auntsLeft, ...g.auntsRight]).toContain("lydie");
    expect([...g.siblingsLeft, ...g.siblingsRight].sort()).toEqual(["aline", "noemi"]);
  });

  it("everyone is shown once and no circles overlap", () => {
    for (const id of ["danick", "gracie", "amos-rene", "william", "lydie"]) {
      const l = focusLayout(focusGroups(f, id), true);
      const ids = l.people.map((p) => p.id);
      expect(new Set(ids).size, id).toBe(ids.length);
      const spots = [...l.people, ...l.add];
      for (let i = 0; i < spots.length; i++) {
        for (let j = i + 1; j < spots.length; j++) {
          const [a, b] = [spots[i], spots[j]];
          if (a.y !== b.y) continue;
          const isCenter = (x: typeof a) => "role" in x && x.role === "center";
          const room = isCenter(a) || isCenter(b) ? (a.size + b.size) / 2 + 8 : Math.max((a.size + b.size) / 2, LABEL_W);
          expect(Math.abs(a.x - b.x), `${id}: ${"id" in a ? a.id : a.kind} / ${"id" in b ? b.id : b.kind}`).toBeGreaterThanOrEqual(room);
        }
      }
    }
  });

  it("knows which partners are exes, current partners first", () => {
    const fam = blendedFamily();
    const me = focusGroups(fam, "me");
    expect(me.partners).toEqual(["love", "old"]);
    expect(me.partnerEx).toEqual([false, true]);
    const gert = focusGroups(fam, "gert");
    expect(gert.partners).toEqual(["mom", "ana"]);
    expect(gert.partnerEx).toEqual([false, true]);
  });

  it("knows whether the two parents are still together", () => {
    const fam = blendedFamily();
    // Kian: Gert and his ex Ana above him, not Gert and my mother.
    const kian = focusGroups(fam, "kian");
    expect(kian.parents).toEqual(["ana", "gert"]);
    expect(kian.parentsSplit).toBe(true);
    expect(focusGroups(fam, "me").parentsSplit).toBe(true);
    expect(focusGroups(fam, "sam").parentsSplit).toBe(false);
    // Never linked as a couple: split too.
    expect(focusGroups(fam, "zoe").parentsSplit).toBe(true);
    // One parent or none: nothing to split.
    expect(focusGroups(fam, "mom").parentsSplit).toBe(false);
  });

  it("a heart before each partner and one between the parents, broken for exes", () => {
    const fam = blendedFamily();
    const l = focusLayout(focusGroups(fam, "me"), true);
    const at = (id: string) => l.people.find((p) => p.id === id)!;
    const [mom, dad, love, old] = ["mom", "dad", "love", "old"].map(at);
    expect(l.hearts).toHaveLength(3);
    const parentsHeart = l.hearts.find((h) => h.y === mom.y)!;
    expect(parentsHeart.broken).toBe(true);
    expect(parentsHeart.x).toBeGreaterThan(mom.x + mom.size / 2);
    expect(parentsHeart.x).toBeLessThan(dad.x - dad.size / 2);
    const partnerHearts = l.hearts.filter((h) => h.y === 0);
    expect(partnerHearts.map((h) => h.broken)).toEqual([false, true]);
    // In the gap before each partner, not on a circle.
    const center = at("me");
    expect(partnerHearts[0].x - partnerHearts[0].size / 2).toBeGreaterThan(center.size / 2);
    expect(partnerHearts[0].x + partnerHearts[0].size / 2).toBeLessThan(love.x - love.size / 2);
    expect(partnerHearts[1].x - partnerHearts[1].size / 2).toBeGreaterThan(love.x + love.size / 2);
    expect(partnerHearts[1].x + partnerHearts[1].size / 2).toBeLessThan(old.x - old.size / 2);
    // Parents still together: a whole heart.
    expect(focusLayout(focusGroups(fam, "sam"), false).hearts.map((h) => h.broken)).toEqual([false]);
    // No partners and no parents: no hearts.
    expect(focusLayout(focusGroups(fam, "x"), false).hearts).toEqual([]);
  });

  it("no parents: a '+ parent' circle, only in your own tree", () => {
    expect(focusLayout(focusGroups(f, "amos-rene"), true).add.map((a) => a.kind)).toEqual(["parent", "child"]);
    expect(focusLayout(focusGroups(f, "amos-rene"), false).add).toEqual([]);
  });

  it("the breadcrumb goes through blood links", () => {
    expect(personPath(f, "danick", "gracie")).toEqual(["danick", "lydie", "mbombo-sita", "famie", "gracie"]);
    expect(personPath(f, "danick", "danick")).toEqual(["danick"]);
  });

  it("makes initials like the mockups", () => {
    const by = (id: string) => initials(f.byId.get(id)!);
    expect(by("aline")).toBe("AL");
    expect(by("berthe")).toBe("TB");
    expect(by("amos-rene")).toBe("AR");
    expect(by("william-jr")).toBe("WJ");
    expect(by("little-sister")).toBe("?");
  });
});
