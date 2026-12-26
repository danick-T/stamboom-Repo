import { describe, expect, it } from "vitest";
import { applyPlan, canBeParent, cleanParents, planAddRelative, type Plan } from "@/lib/editing";
import { buildFamily, computeRelations, computeSides } from "@/lib/family";
import type { AddRequest, Person } from "@/lib/types";
import { people as danick, ROOT_ID } from "./fixtures/danick-family";

const me: Person = { id: "me", name: "Alex", gender: "m", side: "self", parents: [], partners: [] };
const draft = (name: string, gender: "m" | "f" | "u" = "f") => ({ name, gender });

function add(list: Person[], req: AddRequest) {
  const f = buildFamily(list, "me");
  const plan = planAddRelative(f, req);
  if ("error" in plan) throw new Error(plan.error);
  const after = applyPlan(f, plan);
  return { plan, after, rel: computeRelations(after).get(plan.main)!, side: computeSides(after).get(plan.main) };
}

let counter = 0;
/** Turns a plan into people with real ids, like the database would. */
function materialize(list: Person[], plan: Plan): Person[] {
  const ids = new Map(plan.create.map((n) => [n.ref, `p${++counter}`]));
  const real = (id: string) => ids.get(id) ?? id;
  return applyPlan(buildFamily(list, "me"), plan).people.map((p) => ({
    ...p,
    id: real(p.id),
    parents: p.parents.map(real),
    partners: p.partners.map((x) => ({ ...x, id: real(x.id) })),
  }));
}

describe("adding relatives", () => {
  it("starts with the parents", () => {
    const mom = add([me], { kind: "parent", person: draft("Marie") });
    expect(mom.rel[0].key).toBe("parent");
    expect(mom.plan.create).toHaveLength(1);
  });

  it("refuses a third parent", () => {
    let list = materialize([me], add([me], { kind: "parent", person: draft("Marie") }).plan);
    list = materialize(list, add(list, { kind: "parent", person: draft("Paul", "m") }).plan);
    const f = buildFamily(list, "me");
    expect(planAddRelative(f, { kind: "parent", person: draft("X") })).toEqual({ error: "twoParents" });
  });

  it("an aunt on dad's side makes the missing dad and grandparents", () => {
    const aunt = add([me], { kind: "auntUncle", side: "dad", person: draft("Berthe") });
    expect(aunt.rel[0].key).toBe("auntUncle");
    expect(aunt.side).toBe("dad");
    // dad + two grandparents as "name not known yet", then the aunt.
    expect(aunt.plan.create.filter((p) => p.name === null)).toHaveLength(3);
    expect(aunt.plan.create.find((p) => p.gender === "m" && p.name === null)).toBeTruthy();
  });

  it("an aunt on mom's side uses the mother that is already there", () => {
    const list = materialize([me], add([me], { kind: "parent", person: draft("Marie") }).plan);
    const aunt = add(list, { kind: "auntUncle", side: "mom", person: draft("Jeanne") });
    expect(aunt.side).toBe("mom");
    expect(aunt.plan.create.filter((p) => p.name === null)).toHaveLength(2); // only the grandparents
  });

  it("a brother shares the same parents", () => {
    let list = materialize([me], add([me], { kind: "parent", person: draft("Marie") }).plan);
    list = materialize(list, add(list, { kind: "parent", person: draft("Paul", "m") }).plan);
    const bro = add(list, { kind: "sibling", person: draft("Léo", "m") });
    expect(bro.rel[0].key).toBe("sibling");
    expect(bro.plan.create).toHaveLength(1);
    expect(bro.after.byId.get(bro.plan.main)!.parents.sort()).toEqual(bro.after.byId.get("me")!.parents.sort());
  });

  it("a cousin hangs under the chosen aunt, a cousin's child under the cousin", () => {
    let list = materialize([me], add([me], { kind: "auntUncle", side: "mom", person: draft("Jeanne") }).plan);
    const jeanne = list.find((p) => p.name === "Jeanne")!.id;
    const cousin = add(list, { kind: "cousin", viaId: jeanne, person: draft("Aline") });
    expect(cousin.rel[0].key).toBe("cousin");
    list = materialize(list, cousin.plan);
    const aline = list.find((p) => p.name === "Aline")!.id;
    const child = add(list, { kind: "cousinChild", viaId: aline, person: draft("Enzo", "m") });
    expect(child.rel[0]).toEqual({ key: "cousinChild", via: "f" });
  });

  it("a child's other parent must be a partner", () => {
    const list = materialize([me], add([me], { kind: "partner", person: draft("Sara") }).plan);
    const sara = list.find((p) => p.name === "Sara")!.id;
    const f = buildFamily(list, "me");
    expect("error" in planAddRelative(f, { kind: "child", otherParentId: sara, person: draft("Noa") })).toBe(false);
    expect(planAddRelative(f, { kind: "child", otherParentId: "nobody", person: draft("Noa") })).toEqual({ error: "notPartner" });
  });

  it("works on a real family: a new cousin under Tata Berthe", () => {
    const f = buildFamily(danick, ROOT_ID);
    const plan = planAddRelative(f, { kind: "cousin", viaId: "berthe", person: draft("Nouvelle") });
    if ("error" in plan) throw new Error(plan.error);
    const after = applyPlan(f, plan);
    expect(computeRelations(after).get(plan.main)![0].key).toBe("cousin");
    expect(computeSides(after).get(plan.main)).toBe("mom");
  });
});

/** Me with mom Marie and dad Gert; Gert also has an ex, Lisa; I have a son, Kian. */
const household: Person[] = [
  { ...me, parents: ["marie", "gert"] },
  { id: "marie", name: "Marie", gender: "f", side: "mom", parents: [], partners: [{ id: "gert", status: "current" }] },
  { id: "gert", name: "Gert", gender: "m", side: "dad", parents: [], partners: [{ id: "lisa", status: "ex" }] },
  { id: "lisa", name: "Lisa", gender: "f", side: "dad", parents: [], partners: [] },
  { id: "kian", name: "Kian", gender: "m", side: "self", parents: ["me"], partners: [] },
];

describe("choosing parents", () => {
  const f = buildFamily(household, "me");

  it("nobody is their own parent, nor the parent of an ancestor", () => {
    expect(canBeParent(f, "me", "me")).toBe(false);
    expect(canBeParent(f, "me", "kian")).toBe(false); // my son can't be my parent
    expect(canBeParent(f, "gert", "kian")).toBe(false); // nor my dad's
    expect(canBeParent(f, "me", "nobody")).toBe(false);
    expect(canBeParent(f, "me", "lisa")).toBe(true);
    expect(canBeParent(f, "kian", "gert")).toBe(true);
  });

  it("cleans a list of parents", () => {
    expect(cleanParents(f, "kian", ["gert", "lisa", "gert"])).toEqual(["gert", "lisa"]);
    expect(cleanParents(f, "kian", [])).toEqual([]);
    expect(cleanParents(f, "kian", ["gert", "lisa", "marie"])).toBeNull();
    expect(cleanParents(f, "me", ["kian"])).toBeNull();
    expect(cleanParents(f, "me", ["me", "lisa"])).toBeNull();
  });
});

describe("half-brothers and half-sisters", () => {
  const f = buildFamily(household, "me");

  it("shares only the chosen parent", () => {
    const half = add(household, { kind: "sibling", shareParent: "gert", person: draft("Kian", "m") });
    expect(half.after.byId.get(half.plan.main)!.parents).toEqual(["gert"]);
    expect(half.rel[0].key).toBe("sibling");
  });

  it("gets their own other parent when given", () => {
    const half = add(household, { kind: "sibling", shareParent: "gert", otherParentId: "lisa", person: draft("Kian", "m") });
    expect(half.after.byId.get(half.plan.main)!.parents.sort()).toEqual(["gert", "lisa"]);
    expect(half.plan.create).toHaveLength(1);
  });

  it("refuses a parent who is not shared, or an odd other parent", () => {
    expect(planAddRelative(f, { kind: "sibling", shareParent: "lisa", person: draft("X") })).toEqual({ error: "notFound" });
    expect(planAddRelative(f, { kind: "sibling", shareParent: "gert", otherParentId: "marie", person: draft("X") })).toEqual({ error: "notFound" });
    expect(planAddRelative(f, { kind: "sibling", shareParent: "gert", otherParentId: "nobody", person: draft("X") })).toEqual({ error: "notFound" });
  });
});

describe("sides", () => {
  it("match the sides written in Danick's family", () => {
    const sides = computeSides(buildFamily(danick, ROOT_ID));
    const wrong = danick.filter((p) => sides.get(p.id) !== p.side).map((p) => `${p.id}: ${p.side} ≠ ${sides.get(p.id)}`);
    expect(wrong).toEqual([]);
  });
});
