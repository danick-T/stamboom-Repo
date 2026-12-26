import { describe, expect, it } from "vitest";
import { buildFamily, computeRelations } from "@/lib/family";
import { kinColor, kinMap } from "@/lib/kin";
import type { Person } from "@/lib/types";

const p = (id: string, gender: "m" | "f", parents: string[] = [], partners: Person["partners"] = []): Person => ({
  id, name: id, gender, side: "self", parents, partners,
});

// Me with mom and dad (exes). Mom now lives with Gert, who has Kian with his ex.
// Dad has a daughter with his second wife. One grandmother has passed away.
const list: Person[] = [
  p("grandma", "f"),
  p("mom", "f", ["grandma"], [{ id: "dad", status: "ex" }, { id: "gert", status: "current" }]),
  p("dad", "m", [], [{ id: "wife2", status: "current" }]),
  p("gert", "m", [], [{ id: "gert-ex", status: "ex" }]),
  p("gert-ex", "f"),
  p("wife2", "f"),
  p("me", "m", ["mom", "dad"], [{ id: "my-ex", status: "ex" }]),
  p("my-ex", "f"),
  p("sis", "f", ["mom", "dad"]),
  p("half-sis", "f", ["dad", "wife2"]),
  p("kian", "m", ["gert", "gert-ex"]),
  p("aunt", "f", ["grandma"]),
  p("cousin", "m", ["aunt"]),
  p("child", "f", ["me", "my-ex"]),
];
const family = buildFamily(list, "me");
const kin = kinMap(family);

describe("kinMap", () => {
  it("gives every person a generation from the root", () => {
    expect(kin.get("grandma")!.gen).toBe(-2);
    expect(kin.get("mom")!.gen).toBe(-1);
    expect(kin.get("gert")!.gen).toBe(-1);
    expect(kin.get("kian")!.gen).toBe(0);
    expect(kin.get("cousin")!.gen).toBe(0);
    expect(kin.get("child")!.gen).toBe(1);
  });

  it("tells blood, half and step family apart", () => {
    expect(kin.get("me")!.kin).toBe("self");
    expect(kin.get("sis")!.kin).toBe("blood");
    expect(kin.get("cousin")!.kin).toBe("blood");
    expect(kin.get("half-sis")!.kin).toBe("half");
    expect(kin.get("kian")!.kin).toBe("step");
    expect(kin.get("gert-ex")!.kin).toBe("step");
  });

  it("marks partners and exes of the family", () => {
    expect(kin.get("gert")!.kin).toBe("partner");
    expect(kin.get("wife2")!.kin).toBe("partner");
    expect(kin.get("my-ex")!.kin).toBe("ex");
    // Mom and dad are blood, even though they split up.
    expect(kin.get("dad")!.kin).toBe("blood");
  });
});

describe("relations", () => {
  it("calls a step-parent's child a stepsibling, not a sibling", () => {
    const rel = computeRelations(family);
    expect(rel.get("kian")!.map((r) => r.key)).toEqual(["stepsibling"]);
    expect(rel.get("half-sis")!.map((r) => r.key)).toEqual(["sibling"]);
  });
});

describe("kinColor", () => {
  it("uses blue for the root's generation, teal for half and light blue for step", () => {
    expect(kinColor(0, "blood").fill).toMatch(/^hsl\(214 /);
    expect(kinColor(0, "half").fill).toMatch(/^hsl\(174 /);
    const step = kinColor(0, "step").fill;
    expect(step).toMatch(/^hsl\(214 /);
    expect(step).toContain("96%");
    expect(kinColor(0, "ex").dashed).toBe(true);
  });
});
