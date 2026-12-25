import { describe, expect, it } from "vitest";
import { people, ROOT_ID } from "./fixtures/danick-family";

describe("family data file", () => {
  const ids = new Set(people.map((p) => p.id));

  it("has unique ids", () => {
    expect(ids.size).toBe(people.length);
  });

  it("contains Danick", () => {
    expect(ids.has(ROOT_ID)).toBe(true);
  });

  it("only links to people that exist", () => {
    for (const p of people) {
      for (const parent of p.parents) expect(ids.has(parent), `${p.id} → parent ${parent}`).toBe(true);
      for (const partner of p.partners) expect(ids.has(partner.id), `${p.id} → partner ${partner.id}`).toBe(true);
    }
  });

  it("has at most two parents per person", () => {
    for (const p of people) expect(p.parents.length, p.id).toBeLessThanOrEqual(2);
  });

  it("has no one who is their own ancestor", () => {
    const byId = new Map(people.map((p) => [p.id, p]));
    const visit = (id: string, trail: Set<string>) => {
      if (trail.has(id)) throw new Error(`Cycle: ${[...trail, id].join(" → ")}`);
      const next = new Set(trail).add(id);
      for (const parent of byId.get(id)?.parents ?? []) visit(parent, next);
    };
    for (const p of people) expect(() => visit(p.id, new Set())).not.toThrow();
  });
});
