import { type Family, orderedParents } from "./family";

/**
 * The "focus view": one person in the middle with their close family
 * around them. Pure functions, so they can be tested.
 */
export type FocusRole = "center" | "parent" | "grandparent" | "auntUncle" | "sibling" | "partner" | "child";

export type FocusGroups = {
  center: string;
  /** [mother, father], or one parent. */
  parents: string[];
  /** The parents of each parent, in the same order as `parents`. */
  grandparents: string[][];
  auntsLeft: string[];
  auntsRight: string[];
  siblingsLeft: string[];
  siblingsRight: string[];
  partners: string[];
  /** For each of `partners`: are they an ex? */
  partnerEx: boolean[];
  /** The two parents are exes, or not a couple at all (a broken heart between them). */
  parentsSplit: boolean;
  children: string[];
};

export function focusGroups(f: Family, center: string): FocusGroups {
  const used = new Set([center]);
  const take = (ids: string[]) => {
    const out = ids.filter((id) => f.byId.has(id) && !used.has(id));
    for (const id of out) used.add(id);
    return out;
  };
  const kids = (id: string) => f.children.get(id) ?? [];
  const person = f.byId.get(center)!;

  const parents = take(orderedParents(f, center));
  const partners = take(
    [...person.partners].sort((a, b) => (a.status === b.status ? 0 : a.status === "current" ? -1 : 1)).map((p) => p.id),
  );

  // Brothers and sisters: through the mother on the left, through the father on the right.
  const [mom, dad] = parents.length === 2 ? parents : [parents[0], undefined];
  const siblingsLeft: string[] = [];
  const siblingsRight: string[] = [];
  const full: string[] = [];
  for (const id of take([...new Set(parents.flatMap(kids))])) {
    const ps = f.byId.get(id)!.parents;
    const viaMom = !!mom && ps.includes(mom);
    const viaDad = !!dad && ps.includes(dad);
    if (viaMom && viaDad) full.push(id);
    else if (viaDad) siblingsRight.push(id);
    else if (viaMom && dad) siblingsLeft.push(id);
    else full.push(id);
  }
  for (const id of full) (siblingsLeft.length <= siblingsRight.length ? siblingsLeft : siblingsRight).push(id);

  const children = take(kids(center));
  const grandparents = parents.map((p) => take(orderedParents(f, p)));

  // Aunts and uncles: the parents' brothers and sisters.
  const siblingsOf = (id: string) => [...new Set((f.byId.get(id)?.parents ?? []).flatMap(kids))].filter((x) => x !== id);
  let auntsLeft: string[] = [];
  let auntsRight: string[] = [];
  if (parents.length === 2) {
    auntsLeft = take(siblingsOf(parents[0]));
    auntsRight = take(siblingsOf(parents[1]));
  } else if (parents.length === 1) {
    const all = take(siblingsOf(parents[0]));
    auntsLeft = all.filter((_, i) => i % 2 === 0);
    auntsRight = all.filter((_, i) => i % 2 === 1);
  }

  const partnerEx = partners.map((id) => person.partners.find((p) => p.id === id)?.status === "ex");
  let parentsSplit = false;
  if (parents.length === 2) {
    const link = f.byId.get(parents[0])!.partners.find((p) => p.id === parents[1]);
    parentsSplit = !link || link.status === "ex";
  }

  return { center, parents, grandparents, auntsLeft, auntsRight, siblingsLeft, siblingsRight, partners, partnerEx, parentsSplit, children };
}

// ── Positions ─────────────────────────────────────────────────────────────

export const SIZE = { center: 112, parent: 64, auntUncle: 40, grandparent: 38, sibling: 52, partner: 52, child: 44, add: 44 };
const Y = { grandparent: -258, parent: -165, center: 0, child: 182 };
/** Room for the name and role under a circle. */
export const LABEL_W = 88;
const LABEL_H = 36;

export type Placed = { id: string; role: FocusRole; x: number; y: number; size: number };
export type AddSpot = { kind: "parent" | "child"; x: number; y: number; size: number };
export type Line = { d: string; style: "solid" | "dotted" | "dashed" };
/** A heart between two partners; `broken` for exes (or two parents who are not a couple). */
export type HeartSpot = { x: number; y: number; size: number; broken: boolean };

export type FocusLayout = {
  people: Placed[];
  add: AddSpot[];
  lines: Line[];
  /** One heart in the gap before each partner, and one between the two parents. */
  hearts: HeartSpot[];
  /** Where "parents not filled in" is written, when there are none. */
  noParents: { x: number; y: number } | null;
  box: { minX: number; maxX: number; minY: number; maxY: number };
};

export function focusLayout(g: FocusGroups, editable: boolean): FocusLayout {
  const people: Placed[] = [];
  const add: AddSpot[] = [];
  const lines: Line[] = [];
  const hearts: HeartSpot[] = [];
  const put = (id: string, role: FocusRole, x: number, y: number) => {
    const p = { id, role, x, y, size: SIZE[role] };
    people.push(p);
    return p;
  };
  const row = (ids: string[], role: FocusRole, start: number, step: number, y: number) =>
    ids.map((id, i) => put(id, role, start + i * step, y));

  const center = put(g.center, "center", 0, Y.center);
  const r = center.size / 2;

  // Parents and their families.
  const parentX = g.parents.length === 2 ? [-50, 50] : [0];
  const parents = g.parents.map((id, i) => put(id, "parent", parentX[i], Y.parent));
  // A small heart in the gap between the two parents, broken when they are not together.
  if (parents.length === 2) hearts.push({ x: (parents[0].x + parents[1].x) / 2, y: Y.parent, size: 16, broken: g.parentsSplit });
  const leftEdge = parents.length ? parents[0].x : 0;
  const rightEdge = parents.length ? parents[parents.length - 1].x : 0;
  row(g.auntsLeft, "auntUncle", leftEdge - 98, -LABEL_W - 4, Y.parent);
  row(g.auntsRight, "auntUncle", rightEdge + 98, LABEL_W + 4, Y.parent);

  g.grandparents.forEach((ids, i) => {
    const parent = parents[i];
    const shift = parents.length === 2 ? (i === 0 ? -40 : 40) : 0;
    const mid = parent.x + shift;
    const placed = ids.length === 2 ? row(ids, "grandparent", mid - 44, 88, Y.grandparent) : row(ids, "grandparent", mid, 0, Y.grandparent);
    for (const gp of placed) {
      const top = parent.y - parent.size / 2;
      lines.push({ d: `M ${gp.x} ${gp.y + gp.size / 2} Q ${gp.x} ${top - 16} ${parent.x + (gp.x - parent.x) * 0.25} ${top}`, style: "dotted" });
    }
  });

  // Curves from the parents into the top of the middle circle.
  const topY = -r;
  if (parents.length === 2) {
    for (const p of parents) {
      const y0 = p.y + p.size / 2;
      lines.push({ d: `M ${p.x} ${y0} C ${p.x} ${y0 + 55} 0 ${topY - 55} 0 ${topY}`, style: "solid" });
    }
  } else if (parents.length === 1) {
    const p = parents[0];
    const y0 = p.y + p.size / 2 - 4;
    for (const s of [-1, 1]) {
      lines.push({ d: `M ${p.x + s * 18} ${y0} C ${p.x + s * 22} ${y0 + 48} ${s * 4} ${topY - 34} 0 ${topY}`, style: "solid" });
    }
  }

  let noParents: FocusLayout["noParents"] = null;
  if (!parents.length) {
    noParents = { x: 0, y: Y.parent - 56 };
    if (editable) {
      add.push({ kind: "parent", x: 0, y: Y.parent, size: SIZE.parent });
      for (const s of [-1, 1]) lines.push({ d: `M ${s * 18} ${Y.parent + 30} C ${s * 22} ${Y.parent + 70} ${s * 4} ${topY - 30} 0 ${topY}`, style: "solid" });
    }
  }

  // Decorative dotted arcs going outward from the top row.
  const top = people.filter((p) => p.role === "grandparent");
  const arcL = top.length ? Math.min(...top.map((p) => p.x)) - 26 : -70;
  const arcR = top.length ? Math.max(...top.map((p) => p.x)) + 26 : 70;
  const arcY = top.length ? Y.grandparent - 8 : Y.grandparent + 10;
  lines.push({ d: `M ${arcL} ${arcY} Q ${arcL - 110} ${arcY + 8} ${arcL - 175} ${arcY + 82}`, style: "dotted" });
  lines.push({ d: `M ${arcR} ${arcY} Q ${arcR + 110} ${arcY + 8} ${arcR + 175} ${arcY + 82}`, style: "dotted" });

  // Partners right next to the middle, then brothers and sisters.
  const partners = row(g.partners, "partner", 150, LABEL_W, Y.center);
  // A heart in the gap just before each partner (broken for an ex).
  partners.forEach((p, i) => {
    const before = i === 0 ? r : partners[i - 1].x + SIZE.partner / 2;
    hearts.push({ x: (before + p.x - SIZE.partner / 2) / 2, y: Y.center, size: i === 0 ? 20 : 18, broken: !!g.partnerEx[i] });
  });
  const sibStart = 118;
  const left = row(g.siblingsLeft, "sibling", -sibStart, -LABEL_W, Y.center);
  const rightStart = partners.length ? partners[partners.length - 1].x + LABEL_W : sibStart;
  const right = row(g.siblingsRight, "sibling", rightStart, LABEL_W, Y.center);
  const farL = left.length ? left[left.length - 1].x - 58 : -r - 130;
  const farR = right.length ? right[right.length - 1].x + 58 : partners.length ? partners[partners.length - 1].x + 58 : r + 130;
  const wave = (from: number, to: number) => {
    const m = (from + to) / 2;
    return `M ${from} 2 C ${(from + m) / 2} -8 ${(m + to) / 2} 12 ${to} -4`;
  };
  lines.push({ d: wave(-r - 6, farL), style: "solid" });
  if (!partners.length) lines.push({ d: wave(r + 6, farR), style: "solid" });
  else if (right.length) lines.push({ d: wave(partners[partners.length - 1].x + SIZE.partner / 2 + 4, farR), style: "solid" });

  // Children underneath, with the "+ child" circle at the end.
  const count = g.children.length + (editable ? 1 : 0);
  const step = LABEL_W;
  const startX = -((count - 1) * step) / 2;
  row(g.children, "child", startX, step, Y.child);
  if (editable) add.push({ kind: "child", x: startX + g.children.length * step, y: Y.child, size: SIZE.add });
  if (count) lines.push({ d: `M 0 ${r + 62} L 0 ${Y.child - SIZE.child / 2 - 8}`, style: "dashed" });

  // Bounding box with room for the labels.
  const all = [...people, ...add];
  const box = {
    minX: Math.min(farL, ...all.map((p) => p.x - Math.max(p.size, LABEL_W) / 2)) - 10,
    maxX: Math.max(farR, ...all.map((p) => p.x + Math.max(p.size, LABEL_W) / 2)) + 10,
    minY: Math.min(arcY, ...all.map((p) => p.y - p.size / 2)) - 24,
    maxY: Math.max(r + 70, ...all.map((p) => p.y + p.size / 2 + LABEL_H)) + 16,
  };
  return { people, add, lines, hearts, noParents, box };
}
