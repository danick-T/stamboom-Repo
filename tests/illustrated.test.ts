import { describe, expect, it } from "vitest";
import { buildFamily } from "@/lib/family";
import { focusGroups } from "@/lib/focus";
import { ILLU_LABEL_W, ILLU_MAX_SIDE, illustratedLayout, type IllustratedLayout } from "@/lib/illustrated";
import type { Person } from "@/lib/types";
import { people, ROOT_ID } from "./fixtures/danick-family";

const f = buildFamily(people, ROOT_ID);
const layoutFor = (id: string, editable = true, fam = f) => illustratedLayout(focusGroups(fam, id), editable);
const at = (l: IllustratedLayout, id: string) => l.people.find((p) => p.id === id)!;

/** A small made-up family: mom with five brothers and sisters, dad, one brother, a partner. */
function smallFamily(): ReturnType<typeof buildFamily> {
  const p = (id: string, gender: Person["gender"], parents: string[] = [], partners: Person["partners"] = []): Person => ({
    id, name: id, gender, side: "self", parents, partners,
  });
  const list: Person[] = [
    p("me", "m", ["mom", "dad"], [{ id: "love", status: "current" }]),
    p("love", "f"),
    p("mom", "f", ["gma", "gpa"]),
    p("dad", "m"),
    p("gma", "f"),
    p("gpa", "m"),
    p("bro", "m", ["mom", "dad"]),
    ...["a1", "a2", "a3", "a4", "a5"].map((id) => p(id, "f", ["gma", "gpa"])),
  ];
  return buildFamily(list, "me");
}

describe("illustrated tree layout", () => {
  it("mother on the left, father on the right, grandparents above them", () => {
    const l = layoutFor("danick");
    const mom = at(l, "lydie");
    const dad = at(l, "william");
    expect(mom.x).toBeLessThan(0);
    expect(dad.x).toBeGreaterThan(0);
    expect(mom.side).toBe("left");
    expect(dad.side).toBe("right");
    for (const id of ["mbombo-sita", "amos-rene"]) {
      expect(at(l, id).y).toBeLessThan(mom.y);
      expect(Math.abs(at(l, id).x - mom.x)).toBeLessThan(120);
    }
    expect(at(l, "grandpa-dad").y).toBeLessThan(dad.y);
  });

  it("more than three aunts on a side: three shown, the rest behind '+N'", () => {
    const fam = smallFamily();
    const l = layoutFor("me", true, fam);
    const aunts = l.people.filter((p) => p.role === "auntUncle");
    expect(aunts).toHaveLength(ILLU_MAX_SIDE);
    expect(aunts.every((a) => a.x < at(l, "mom").x)).toBe(true);
    const moreAunts = l.more.filter((m) => m.role === "auntUncle");
    expect(moreAunts).toHaveLength(1);
    expect(moreAunts[0].ids).toEqual(["a4", "a5"]);
    expect(moreAunts[0].x).toBeLessThan(Math.min(...aunts.map((a) => a.x)));
  });

  it("the partner sits right next to the middle, before the brothers and sisters", () => {
    const fam = smallFamily();
    const l = layoutFor("me", true, fam);
    const love = at(l, "love");
    expect(love.x).toBeGreaterThan(0);
    // One heart for the partner, one between the parents (never linked as a couple: broken).
    const partnerHearts = l.hearts.filter((h) => h.y > -100);
    expect(partnerHearts).toHaveLength(1);
    expect(partnerHearts[0].x).toBeGreaterThan(0);
    expect(partnerHearts[0].x).toBeLessThan(love.x);
    expect(partnerHearts[0].broken).toBe(false);
    expect(l.hearts.filter((h) => h.y < -100).map((h) => h.broken)).toEqual([true]);
    // William: two partners on the right, his brothers and sisters after them.
    const william = layoutFor("william");
    const partner = william.people.filter((p) => p.role === "partner").at(-1)!;
    expect(partner.x).toBeGreaterThan(0);
    const rightSibs = william.people.filter((p) => p.role === "sibling" && p.x > 0);
    for (const s of rightSibs) expect(s.x).toBeGreaterThan(partner.x);
  });

  it("a heart before each partner and between the parents, broken for exes", () => {
    const p = (id: string, gender: Person["gender"], parents: string[] = [], partners: Person["partners"] = []): Person => ({
      id, name: id, gender, side: "self", parents, partners,
    });
    const fam = buildFamily(
      [
        p("gert", "m", [], [{ id: "ana", status: "ex" }, { id: "mom", status: "current" }]),
        p("ana", "f"),
        p("mom", "f"),
        p("kian", "m", ["gert", "ana"]),
        p("sam", "m", ["gert", "mom"]),
      ],
      "gert",
    );
    // Gert: the current partner first with a whole heart, then the ex with a broken one.
    const g = layoutFor("gert", false, fam);
    const [mom, ana] = [at(g, "mom"), at(g, "ana")];
    expect(mom.x).toBeLessThan(ana.x);
    expect(g.hearts.map((h) => h.broken)).toEqual([false, true]);
    expect(g.hearts[0].x).toBeLessThan(mom.x - mom.size / 2);
    expect(g.hearts[1].x).toBeGreaterThan(mom.x + mom.size / 2);
    expect(g.hearts[1].x).toBeLessThan(ana.x - ana.size / 2);
    // Kian: Gert and his ex above him, with a broken heart between them.
    const k = layoutFor("kian", false, fam);
    expect(k.people.filter((x) => x.role === "parent").map((x) => x.id).sort()).toEqual(["ana", "gert"]);
    expect(k.hearts).toEqual([{ x: 0, y: at(k, "gert").y + 6, size: 24, broken: true }]);
    // Sam: parents still together.
    expect(layoutFor("sam", false, fam).hearts.map((h) => h.broken)).toEqual([false]);
  });

  it("at most three brothers and sisters per side", () => {
    const l = layoutFor("danick");
    const right = l.people.filter((p) => p.role === "sibling" && p.x > 0);
    expect(right.length).toBeLessThanOrEqual(ILLU_MAX_SIDE);
    const shown = l.people.filter((p) => p.role === "sibling").length;
    const hidden = l.more.filter((m) => m.role === "sibling").reduce((n, m) => n + m.ids.length, 0);
    const g = focusGroups(f, "danick");
    expect(shown + hidden).toBe(g.siblingsLeft.length + g.siblingsRight.length);
  });

  it("'+ parent' and '+ child' spots only when editable", () => {
    expect(layoutFor("amos-rene", true).add.map((a) => a.kind)).toEqual(["parent", "child"]);
    expect(layoutFor("amos-rene", false).add).toEqual([]);
    expect(layoutFor("amos-rene", false).noParents).not.toBeNull();
    expect(layoutFor("danick", true).add.map((a) => a.kind)).toEqual(["child"]);
  });

  it("everyone once, and name cards in the same row never overlap", () => {
    for (const id of ["danick", "gracie", "amos-rene", "william", "lydie", "berthe"]) {
      const l = layoutFor(id);
      const ids = [...l.people.map((p) => p.id), ...l.more.flatMap((m) => m.ids)];
      expect(new Set(ids).size, id).toBe(ids.length);
      const rows: Record<string, { x: number; name: string }[]> = {};
      const row = (role: string) => (role === "partner" ? "sibling" : role);
      for (const p of l.people) (rows[`${row(p.role)}:${p.y < 0 ? "up" : "down"}`] ??= []).push({ x: p.x, name: p.id });
      for (const m of l.more) (rows[`${m.role}:${m.y < 0 ? "up" : "down"}`] ??= []).push({ x: m.x, name: "more" });
      for (const a of l.add) (rows[a.kind === "child" ? "child:down" : "parent:up"] ??= []).push({ x: a.x, name: `add-${a.kind}` });
      for (const list of Object.values(rows)) {
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            expect(Math.abs(list[i].x - list[j].x), `${id}: ${list[i].name} / ${list[j].name}`).toBeGreaterThanOrEqual(ILLU_LABEL_W);
          }
        }
      }
    }
  });

  it("the same family gives exactly the same drawing", () => {
    expect(layoutFor("danick")).toEqual(layoutFor("danick"));
    expect(JSON.stringify(layoutFor("gracie", false))).toBe(JSON.stringify(layoutFor("gracie", false)));
  });

  it("everything fits in the box", () => {
    for (const id of ["danick", "gracie", "amos-rene"]) {
      const l = layoutFor(id);
      for (const p of [...l.people, ...l.more, ...l.add]) {
        expect(p.x - ILLU_LABEL_W / 2).toBeGreaterThanOrEqual(l.box.minX);
        expect(p.x + ILLU_LABEL_W / 2).toBeLessThanOrEqual(l.box.maxX);
        expect(p.y - p.size / 2).toBeGreaterThanOrEqual(l.box.minY);
      }
    }
  });
});
