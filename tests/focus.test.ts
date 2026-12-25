import { describe, expect, it } from "vitest";
import { buildFamily, initials, personPath } from "@/lib/family";
import { focusGroups, focusLayout, LABEL_W } from "@/lib/focus";
import { people, ROOT_ID } from "./fixtures/danick-family";

const f = buildFamily(people, ROOT_ID);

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
