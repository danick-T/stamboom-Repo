import type { Person, Relation, RelationKey, Side } from "./types";

/** A family graph built from the flat list of people. Pure, no server code. */
export type Family = {
  rootId: string;
  people: Person[];
  byId: Map<string, Person>;
  children: Map<string, string[]>;
};

/** Builds the graph and makes partner links go both ways. */
export function buildFamily(list: Person[], rootId: string): Family {
  const people = list.map((p) => ({ ...p, partners: [...p.partners] }));
  const byId = new Map(people.map((p) => [p.id, p]));
  for (const p of people) {
    for (const link of p.partners) {
      const other = byId.get(link.id);
      if (other && !other.partners.some((x) => x.id === p.id)) {
        other.partners.push({ id: p.id, status: link.status });
      }
    }
  }
  const children = new Map<string, string[]>();
  for (const p of people) {
    for (const parent of p.parents) {
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent)!.push(p.id);
    }
  }
  return { rootId, people, byId, children };
}

const childrenOf = (f: Family, id: string) => f.children.get(id) ?? [];
const partnersOf = (f: Family, id: string) => (f.byId.get(id)?.partners ?? []).map((x) => x.id);

/** All relations of one person to the root, from the links in the data. */
export function computeRelations(f: Family): Map<string, Relation[]> {
  const root = f.byId.get(f.rootId);
  if (!root) throw new Error(`Root person "${f.rootId}" not found`);
  const result = new Map<string, Relation[]>();
  const base = new Map<string, Relation>();
  const set = (id: string, rel: Relation) => {
    if (!base.has(id)) base.set(id, rel);
  };

  set(root.id, { key: "self" });
  const parents = root.parents;
  for (const id of parents) set(id, { key: "parent" });
  // Any shared parent makes a brother or sister — never "half".
  for (const parent of parents) for (const c of childrenOf(f, parent)) set(c, { key: "sibling" });
  const grandparents = parents.flatMap((id) => f.byId.get(id)?.parents ?? []);
  for (const id of grandparents) set(id, { key: "grandparent" });
  // Current partner of a parent who is not a parent.
  for (const parent of parents) {
    for (const link of f.byId.get(parent)?.partners ?? []) {
      if (link.status === "current") set(link.id, { key: "stepparent" });
    }
  }
  // Children of a parent's partner (now or before) who share no parent with the root.
  for (const parent of parents) {
    for (const partner of partnersOf(f, parent)) {
      for (const c of childrenOf(f, partner)) set(c, { key: "stepsibling" });
    }
  }

  const auntsUncles = new Set<string>();
  for (const gp of grandparents) {
    for (const c of childrenOf(f, gp)) {
      if (parents.includes(c)) continue;
      auntsUncles.add(c);
      for (const partner of partnersOf(f, c)) auntsUncles.add(partner);
    }
  }
  for (const id of auntsUncles) set(id, { key: "auntUncle" });

  const cousins = new Set<string>();
  for (const au of auntsUncles) for (const c of childrenOf(f, au)) cousins.add(c);
  for (const id of cousins) set(id, { key: "cousin" });
  for (const cousin of cousins) {
    const via = f.byId.get(cousin)!.gender;
    for (const partner of partnersOf(f, cousin)) set(partner, { key: "cousinPartner", via });
    for (const c of childrenOf(f, cousin)) set(c, { key: "cousinChild", via });
  }

  for (const p of f.people) {
    const rels: Relation[] = (p.roles ?? []).map((key) => ({ key: key as RelationKey }));
    rels.push(base.get(p.id) ?? { key: "relative" });
    result.set(p.id, rels);
  }
  return result;
}

// ── Drawing graph: people + "union" points for couples ────────────────────

export const unionId = (a: string, b: string) => `u:${[a, b].sort().join("+")}`;

export type GraphEdge = { id: string; source: string; target: string; kind: "partner" | "child" };

/**
 * Edges as they are drawn: each couple meets in a union point; children hang
 * from the union of their two parents, or directly from a single parent.
 */
export function buildEdges(f: Family): { unions: { id: string; a: string; b: string }[]; edges: GraphEdge[] } {
  const unions = new Map<string, { id: string; a: string; b: string }>();
  const addUnion = (a: string, b: string) => {
    const id = unionId(a, b);
    if (!unions.has(id)) {
      const [x, y] = [a, b].sort();
      unions.set(id, { id, a: x, b: y });
    }
    return id;
  };
  for (const p of f.people) for (const link of p.partners) addUnion(p.id, link.id);

  const edges: GraphEdge[] = [];
  for (const p of f.people) {
    const known = p.parents.filter((id) => f.byId.has(id));
    if (known.length >= 2) {
      const u = addUnion(known[0], known[1]);
      edges.push({ id: `c:${u}>${p.id}`, source: u, target: p.id, kind: "child" });
    } else if (known.length === 1) {
      edges.push({ id: `c:${known[0]}>${p.id}`, source: known[0], target: p.id, kind: "child" });
    }
  }
  for (const u of unions.values()) {
    edges.push({ id: `p:${u.a}>${u.id}`, source: u.a, target: u.id, kind: "partner" });
    edges.push({ id: `p:${u.b}>${u.id}`, source: u.b, target: u.id, kind: "partner" });
  }
  return { unions: [...unions.values()], edges };
}

/** Shortest line from a person to the root, as node ids and edge ids. */
export function findPath(edges: GraphEdge[], from: string, to: string): { nodes: string[]; edges: string[] } {
  const adj = new Map<string, { node: string; edge: string }[]>();
  const link = (a: string, b: string, edge: string) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push({ node: b, edge });
  };
  for (const e of edges) {
    link(e.source, e.target, e.id);
    link(e.target, e.source, e.id);
  }
  const prev = new Map<string, { node: string; edge: string } | null>([[from, null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === to) break;
    for (const next of adj.get(cur) ?? []) {
      if (prev.has(next.node)) continue;
      prev.set(next.node, { node: cur, edge: next.edge });
      queue.push(next.node);
    }
  }
  if (!prev.has(to)) return { nodes: [], edges: [] };
  const nodes: string[] = [];
  const edgeIds: string[] = [];
  let cur: string | undefined = to;
  while (cur !== undefined) {
    nodes.push(cur);
    const step = prev.get(cur);
    if (!step) break;
    edgeIds.push(step.edge);
    cur = step.node;
  }
  return { nodes: nodes.reverse(), edges: edgeIds };
}

/** "Tata Berthe", "Papa Docta", or null when the name is not known. */
export function displayName(p: Person): string | null {
  if (!p.name) return null;
  return p.prefix ? `${p.prefix} ${p.name}` : p.name;
}

// ── Sides ─────────────────────────────────────────────────────────────────

/** The root's mother and father (by gender; otherwise first = mom). */
export function parentsBySide(f: Family): { mom?: string; dad?: string } {
  const root = f.byId.get(f.rootId);
  const ps = (root?.parents ?? []).map((id) => f.byId.get(id)).filter((p): p is Person => !!p);
  let mom = ps.find((p) => p.gender === "f");
  let dad = ps.find((p) => p.gender === "m" && p !== mom);
  for (const p of ps) {
    if (!mom && p !== dad) mom = p;
    else if (!dad && p !== mom) dad = p;
  }
  return { mom: mom?.id, dad: dad?.id };
}

/**
 * Which side everyone is on, seen from the root: the root, brothers and
 * sisters, partners and descendants are "self"; everyone reached through
 * the mother is "mom", through the father "dad".
 */
export function computeSides(f: Family): Map<string, Side> {
  const sides = new Map<string, Side>();
  const neighbours = (id: string) => [
    ...(f.byId.get(id)?.parents ?? []),
    ...childrenOf(f, id),
    ...partnersOf(f, id),
  ].filter((n) => f.byId.has(n));

  // The root's own household.
  const { mom, dad } = parentsBySide(f);
  const root = f.byId.get(f.rootId);
  const self = new Set<string>([f.rootId]);
  for (const parent of root?.parents ?? []) for (const c of childrenOf(f, parent)) self.add(c);
  const down = [f.rootId];
  while (down.length) {
    const id = down.pop()!;
    for (const p of partnersOf(f, id)) self.add(p);
    for (const c of childrenOf(f, id)) if (!self.has(c)) {
      self.add(c);
      down.push(c);
    }
  }
  for (const id of self) sides.set(id, "self");

  // Breadth-first from both parents at once: the nearest one wins.
  const queue: string[] = [];
  if (mom) { sides.set(mom, "mom"); queue.push(mom); }
  if (dad) { sides.set(dad, "dad"); queue.push(dad); }
  while (queue.length) {
    const id = queue.shift()!;
    for (const n of neighbours(id)) {
      if (sides.has(n)) continue;
      sides.set(n, sides.get(id)!);
      queue.push(n);
    }
  }
  for (const p of f.people) if (!sides.has(p.id)) sides.set(p.id, "self");
  return sides;
}

/** The people with their side filled in. */
export function withSides(list: Person[], rootId: string): Person[] {
  const sides = computeSides(buildFamily(list, rootId));
  return list.map((p) => ({ ...p, side: sides.get(p.id) ?? "self" }));
}

// ── Focus view helpers ────────────────────────────────────────────────────

/** "AL" for Aline, "TB" for Tata Berthe, "AR" for Amos-rene, "?" when unknown. */
export function initials(p: Person): string {
  const name = displayName(p);
  if (!name) return "?";
  const words = name.split(/[\s-]+/).filter((w) => /\p{L}/u.test(w));
  const letters = words.length >= 2 ? words[0][0] + words[1][0] : (words[0] ?? name).slice(0, 2);
  return letters.toLocaleUpperCase();
}

/** A person's parents as [mother, father] (by gender; otherwise in order). */
export function orderedParents(f: Family, id: string): string[] {
  const ps = (f.byId.get(id)?.parents ?? []).filter((p) => f.byId.has(p));
  if (ps.length < 2) return ps;
  const [a, b] = ps.map((p) => f.byId.get(p)!);
  return a.gender === "m" || b.gender === "f" ? [b.id, a.id] : [a.id, b.id];
}

/**
 * The people between two people, both included. Goes through parents and
 * children first; partners only when there is no other way.
 */
export function personPath(f: Family, from: string, to: string): string[] {
  const search = (withPartners: boolean) => {
    const prev = new Map<string, string | null>([[from, null]]);
    const queue = [from];
    while (queue.length) {
      const cur = queue.shift()!;
      if (cur === to) break;
      const next = [
        ...(f.byId.get(cur)?.parents ?? []),
        ...childrenOf(f, cur),
        ...(withPartners ? partnersOf(f, cur) : []),
      ];
      for (const n of next) {
        if (!f.byId.has(n) || prev.has(n)) continue;
        prev.set(n, cur);
        queue.push(n);
      }
    }
    if (!prev.has(to)) return null;
    const path: string[] = [];
    for (let cur: string | null = to; cur !== null; cur = prev.get(cur) ?? null) path.push(cur);
    return path.reverse();
  };
  return search(false) ?? search(true) ?? [from];
}
