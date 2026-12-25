import { describe, expect, it } from "vitest";
import { people, ROOT_ID } from "@/data/family";
import { buildFamily } from "@/lib/family";
import { CARD_W, layoutFamily } from "@/lib/layout";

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
