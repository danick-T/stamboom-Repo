import { buildFamily, type Family, parentsBySide } from "./family";
import type { AddRequest, Person, PersonDraft } from "./types";

/** A person to create. `ref` is "new:0", "new:1", … until the database gives an id. */
export type NewPerson = PersonDraft & { ref: string };

export type Plan = {
  create: NewPerson[];
  /** Ids or refs. */
  parentLinks: { parent: string; child: string }[];
  partnerships: { a: string; b: string; status: "current" | "ex" }[];
  /** The person the user asked for (not the placeholders made on the way). */
  main: string;
};

export type PlanError = "notFound" | "twoParents" | "notPartner" | "noSide";

export const isRef = (id: string) => id.startsWith("new:");

/** Everyone below a person: children, grandchildren, … */
function descendants(f: Family, id: string): Set<string> {
  const found = new Set<string>();
  const todo = [id];
  while (todo.length) {
    for (const c of f.children.get(todo.pop()!) ?? []) {
      if (found.has(c)) continue;
      found.add(c);
      todo.push(c);
    }
  }
  return found;
}

/** May `parent` be a parent of `child`? Not themself, not someone of another tree, never a loop. */
export function canBeParent(f: Family, child: string, parent: string): boolean {
  if (parent === child || !f.byId.has(parent) || !f.byId.has(child)) return false;
  return !descendants(f, child).has(parent);
}

/** A person's new parents: at most two different people who can be their parent, or null. */
export function cleanParents(f: Family, child: string, ids: string[]): string[] | null {
  const unique = [...new Set(ids)];
  if (unique.length > 2) return null;
  return unique.every((p) => canBeParent(f, child, p)) ? unique : null;
}

/**
 * What to create when a relative is added. Missing people in between (for
 * an aunt: the grandparents) are made as "name not known yet".
 */
export function planAddRelative(f: Family, req: AddRequest): Plan | { error: PlanError } {
  const plan: Plan = { create: [], parentLinks: [], partnerships: [], main: "" };
  // Parents in this plan, also of people that don't exist yet.
  const parentsOf = (id: string) => [
    ...(isRef(id) ? [] : (f.byId.get(id)?.parents ?? []).filter((p) => f.byId.has(p))),
    ...plan.parentLinks.filter((l) => l.child === id).map((l) => l.parent),
  ];
  const create = (draft: PersonDraft) => {
    const ref = `new:${plan.create.length}`;
    plan.create.push({ ...draft, ref });
    return ref;
  };
  const exists = (id: string | undefined): id is string => !!id && (isRef(id) || f.byId.has(id));

  const addParent = (child: string, draft: PersonDraft): string | PlanError => {
    if (parentsOf(child).length >= 2) return "twoParents";
    const id = create(draft);
    plan.parentLinks.push({ parent: id, child });
    return id;
  };
  const ensureParents = (child: string) => {
    if (parentsOf(child).length === 0) {
      for (const g of ["f", "m"] as const) addParent(child, { name: null, gender: g });
    }
    return parentsOf(child);
  };
  const addSibling = (of: string, draft: PersonDraft) => {
    const parents = ensureParents(of);
    const id = create(draft);
    for (const parent of parents) plan.parentLinks.push({ parent, child: id });
    return id;
  };
  /** A half-brother or half-sister: one parent in common, maybe another of their own. */
  const addHalfSibling = (of: string, draft: PersonDraft, share: string, other?: string | null): string | PlanError => {
    const parents = parentsOf(of);
    if (!parents.includes(share)) return "notFound";
    if (other && (!f.byId.has(other) || parents.includes(other) || other === of)) return "notFound";
    const id = create(draft);
    plan.parentLinks.push({ parent: share, child: id });
    if (other) plan.parentLinks.push({ parent: other, child: id });
    return id;
  };
  const addChild =(of: string, draft: PersonDraft, other?: string | null): string | PlanError => {
    if (other) {
      const partners = f.byId.get(of)?.partners.map((p) => p.id) ?? [];
      if (!partners.includes(other)) return "notPartner";
    }
    const id = create(draft);
    plan.parentLinks.push({ parent: of, child: id });
    if (other) plan.parentLinks.push({ parent: other, child: id });
    return id;
  };
  /** The root's mother or father, made as a placeholder when missing. */
  const parentOnSide = (side: "mom" | "dad") => {
    const known = parentsBySide(f)[side];
    if (known) return known;
    if (parentsOf(f.rootId).length >= 2) return null;
    return addParent(f.rootId, { name: null, gender: side === "mom" ? "f" : "m" }) as string;
  };

  const target = req.targetId ?? f.rootId;
  let result: string | PlanError | null;
  switch (req.kind) {
    case "parent":
      result = exists(target) ? addParent(target, req.person) : "notFound";
      break;
    case "partner":
      if (!exists(target)) { result = "notFound"; break; }
      result = create(req.person);
      plan.partnerships.push({ a: target, b: result, status: req.partnerStatus ?? "current" });
      break;
    case "child":
      result = exists(target) ? addChild(target, req.person, req.otherParentId) : "notFound";
      break;
    case "sibling":
      if (!exists(target)) result = "notFound";
      else if (req.shareParent) result = addHalfSibling(target, req.person, req.shareParent, req.otherParentId);
      else result = addSibling(target, req.person);
      break;
    case "grandparent":
    case "auntUncle": {
      if (req.side !== "mom" && req.side !== "dad") { result = "noSide"; break; }
      const parent = parentOnSide(req.side);
      if (!parent) { result = "noSide"; break; }
      result = req.kind === "grandparent" ? addParent(parent, req.person) : addSibling(parent, req.person);
      break;
    }
    case "cousin":
    case "cousinChild":
      result = exists(req.viaId) ? addChild(req.viaId, req.person, req.otherParentId) : "notFound";
      break;
    default:
      result = "notFound";
  }
  if (result === null) return { error: "noSide" };
  if (result === "notFound" || result === "twoParents" || result === "notPartner" || result === "noSide") return { error: result };
  plan.main = result;
  return plan;
}

/** The family as it would be after the plan (for the preview sentence and tests). */
export function applyPlan(f: Family, plan: Plan): Family {
  const people: Person[] = f.people.map((p) => ({ ...p, parents: [...p.parents], partners: [...p.partners] }));
  for (const n of plan.create) {
    people.push({ id: n.ref, name: n.name, gender: n.gender, side: "self", parents: [], partners: [], prefix: n.prefix, nickname: n.nickname });
  }
  const byId = new Map(people.map((p) => [p.id, p]));
  for (const l of plan.parentLinks) byId.get(l.child)?.parents.push(l.parent);
  for (const p of plan.partnerships) byId.get(p.a)?.partners.push({ id: p.b, status: p.status });
  return buildFamily(people, f.rootId);
}
