import { describe, expect, it } from "vitest";
import { people, ROOT_ID } from "./fixtures/danick-family";
import { buildFamily } from "@/lib/family";
import { kinMap } from "@/lib/kin";
import { CARD_W, layoutFamily, ROW_H, rowGenerations, unionId } from "@/lib/layout";

const family = buildFamily(people, ROOT_ID);

describe("tree layout", () => {
  const layout = layoutFamily(family);
  const pos = new Map(layout.people.map((p) => [p.id, p]));

  it("places every person exactly once", () => {
    expect(layout.people.length).toBe(people.length);
    expect(pos.size).toBe(people.length);
  });

  it("never puts two cards on top of each other", () => {
    const rows = new Map<number, number[]>();
    for (const p of layout.people) rows.set(p.y, [...(rows.get(p.y) ?? []), p.x]);
    for (const xs of rows.values()) {
      xs.sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(CARD_W);
    }
  });

  it("puts Danick in the middle: mom's side left, dad's side right", () => {
    expect(pos.get(ROOT_ID)!.x).toBe(0);
    expect(pos.get("aline")!.x).toBeLessThan(0);
    expect(pos.get("berthe")!.x).toBeLessThan(pos.get("lydie")!.x);
    expect(pos.get("anais")!.x).toBeGreaterThan(0);
    expect(pos.get("roger-dad")!.x).toBeGreaterThan(pos.get("william")!.x);
  });

  it("puts parents above children", () => {
    for (const p of people) {
      for (const parent of p.parents) expect(pos.get(parent)!.y, `${parent} above ${p.id}`).toBeLessThan(pos.get(p.id)!.y);
    }
  });

  it("marks an ex couple's union as ex", () => {
    const unions = new Map(layout.unions.map((u) => [u.id, u]));
    expect(unions.get(unionId("lydie", "william"))!.ex).toBe(true);
    expect(unions.get(unionId("william", "blandine"))!.ex).toBe(false);
    expect(unions.get(unionId("ma-so", "ma-so-ex"))!.ex).toBe(true);
  });

  it("gives every row the generation of most people in it", () => {
    const kin = kinMap(family);
    const rows = rowGenerations(layout.people, (id) => kin.get(id)?.gen);
    const rootRow = rows.find((r) => r.y === pos.get(ROOT_ID)!.y)!;
    expect(rootRow.gen).toBe(0);
    expect(rows.find((r) => r.y === pos.get("lydie")!.y)!.gen).toBe(-1);
    expect(rows.find((r) => r.y === pos.get("mbombo-sita")!.y)!.gen).toBe(-2);
  });

  it("shows only one side when filtered", () => {
    const mom = layoutFamily(family, "mom");
    const ids = new Set(mom.people.map((p) => p.id));
    expect(ids.has("aline")).toBe(true);
    expect(ids.has(ROOT_ID)).toBe(true);
    expect(ids.has("anais")).toBe(false);
    for (const e of mom.edges) {
      expect(ids.has(e.source) || e.source.startsWith("u:")).toBe(true);
    }
  });
});

describe("layout of a tree being built", () => {
  const base = { side: "self" as const, partners: [] };

  it("puts a stepfather's ex next to him, and their son under them", () => {
    const list = [
      { id: "me", name: "A", gender: "m" as const, parents: ["mom", "dad"], ...base },
      { id: "mom", name: "B", gender: "f" as const, parents: [], ...base, side: "mom" as const, partners: [{ id: "dad", status: "ex" as const }, { id: "gert", status: "current" as const }] },
      { id: "dad", name: "C", gender: "m" as const, parents: [], ...base, side: "dad" as const },
      { id: "gert", name: "Gert", gender: "m" as const, parents: [], ...base, side: "mom" as const, partners: [{ id: "gert-ex", status: "ex" as const }] },
      { id: "gert-ex", name: "E", gender: "f" as const, parents: [], ...base, side: "mom" as const },
      { id: "kian", name: "Kian", gender: "m" as const, parents: ["gert", "gert-ex"], ...base, side: "mom" as const },
    ];
    const l = layoutFamily(buildFamily(list, "me"));
    const at = new Map(l.people.map((p) => [p.id, p]));
    expect(at.size).toBe(list.length);
    // Gert's ex sits right next to Gert, on the outside.
    expect(at.get("gert-ex")!.y).toBe(at.get("gert")!.y);
    expect(at.get("gert")!.x - at.get("gert-ex")!.x).toBe(CARD_W + 18);
    // Kian is one row lower, under the point where Gert and his ex meet.
    const u = l.unions.find((x) => x.id === unionId("gert", "gert-ex"))!;
    expect(u.ex).toBe(true);
    expect(at.get("kian")!.y).toBe(at.get("gert")!.y + ROW_H);
    expect(Math.abs(at.get("kian")!.x + CARD_W / 2 - u.x)).toBeLessThan(CARD_W);
    expect(at.get("kian")!.x).toBeLessThan(at.get("me")!.x);
  });

  it("shows the root alone, and with only a father", () => {
    const alone = layoutFamily(buildFamily([{ id: "me", name: "A", gender: "m", parents: [], ...base }], "me"));
    expect(alone.people.map((p) => p.id)).toEqual(["me"]);
    const list = [
      { id: "me", name: "A", gender: "m" as const, parents: ["dad"], ...base },
      { id: "dad", name: "B", gender: "m" as const, parents: [], ...base, side: "dad" as const },
      { id: "dad-dad", name: "C", gender: "m" as const, parents: ["great"], ...base, side: "dad" as const },
      { id: "great", name: "D", gender: "m" as const, parents: [], ...base, side: "dad" as const },
    ];
    list[1].parents = ["dad-dad"];
    const l = layoutFamily(buildFamily(list, "me"));
    expect(l.people.map((p) => p.id).sort()).toEqual(["dad", "dad-dad", "great", "me"]);
    const y = (id: string) => l.people.find((p) => p.id === id)!.y;
    expect(y("great")).toBeLessThan(y("dad-dad"));
    // No two cards on the same spot.
    const spots = l.people.map((p) => `${p.x},${p.y}`);
    expect(new Set(spots).size).toBe(spots.length);
  });
});
