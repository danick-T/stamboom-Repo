import { buildEdges, type Family, type GraphEdge, parentsBySide, unionId } from "./family";

export const CARD_W = 172;
export const CARD_H = 68;
const GAP_X = 18; // between cards in one row
const GAP_BLOCK = 44; // between families next to each other
export const ROW_H = 190; // between generations
const UNION_DROP = 20; // union point sits this far below a couple

export type SideFilter = "all" | "mom" | "dad";

export type Placed = { id: string; x: number; y: number };
/** A couple's meeting point; `ex` when they are no longer together. */
export type PlacedUnion = Placed & { ex: boolean };
export type Layout = {
  people: Placed[];
  unions: PlacedUnion[];
  edges: GraphEdge[];
};

type Block = { row: string[]; kids: Block[] };

/**
 * Positions for every person. Rows are generations. Danick's parents and
 * brothers and sisters are in the middle, mom's family to the left and
 * dad's family to the right; every aunt or uncle gets a column with their
 * partner next to them and their children underneath.
 */
export function layoutFamily(f: Family, filter: SideFilter = "all"): Layout {
  const root = f.byId.get(f.rootId)!;
  const { mom: momId, dad: dadId } = parentsBySide(f);
  const placed = new Set<string>();
  const childrenOf = (id: string) => f.children.get(id) ?? [];
  const partnersOf = (id: string) => (f.byId.get(id)?.partners ?? []).map((p) => p.id);

  const grandMom = momId ? [...(f.byId.get(momId)?.parents ?? [])] : [];
  const grandDad = dadId ? [...(f.byId.get(dadId)?.parents ?? [])] : [];
  for (const id of [...grandMom, ...grandDad]) placed.add(id);

  const take = (ids: string[]) => ids.filter((id) => f.byId.has(id) && !placed.has(id));

  // A person with their partners, and each partner's other partners (a
  // stepfather's ex) right next to them, so the children of every couple
  // hang under that couple. Everyone returned is marked placed.
  const household = (id: string) => {
    const row = [id];
    for (const p of take(partnersOf(id))) {
      if (row.includes(p)) continue;
      row.push(p);
      placed.add(p);
      for (const q of take(partnersOf(p))) if (!row.includes(q)) row.push(q);
      for (const q of row) placed.add(q);
    }
    return row;
  };

  function buildBlock(row: string[]): Block {
    for (const id of row) placed.add(id);
    // Children of this row, grouped by their other parent in row order.
    const order = (id: string) => {
      const parents = f.byId.get(id)!.parents;
      return Math.max(...parents.map((p) => row.indexOf(p)));
    };
    const kids = take([...new Set(row.flatMap(childrenOf))]).sort((a, b) => order(a) - order(b));
    for (const k of kids) placed.add(k);
    return {
      row,
      kids: kids.map((k) => buildBlock(household(k))),
    };
  }

  const siblingBlocks = (grandparents: string[], parent: string | undefined) => {
    const sibs = take([...new Set(grandparents.flatMap(childrenOf))]).filter((id) => id !== parent && !root.parents.includes(id));
    for (const s of sibs) placed.add(s);
    return sibs.map((s) => buildBlock(household(s)));
  };

  // Middle: mom, dad and their other partners, each with their own exes
  // next to them (outwards), so a half brother sits under his two parents.
  const otherPartners = (id: string | undefined, not: string | undefined) =>
    id
      ? partnersOf(id)
          .filter((p) => p !== not && f.byId.has(p))
          .flatMap((p) => [p, ...take(partnersOf(p)).filter((q) => q !== id && q !== not)])
      : [];
  if (momId) placed.add(momId);
  if (dadId) placed.add(dadId);
  const momSide = filter !== "dad" ? siblingBlocks(grandMom, momId) : [];
  const dadSide = filter !== "mom" ? siblingBlocks(grandDad, dadId) : [];
  const centerRow = [
    ...otherPartners(momId, dadId).reverse(),
    ...(momId ? [momId] : []),
    ...(dadId ? [dadId] : []),
    ...otherPartners(dadId, momId),
  ].filter((id, i, all) => all.indexOf(id) === i);
  for (const id of centerRow) placed.delete(id);
  // No parents yet: the root and their partners are the middle row.
  const center = centerRow.length ? buildBlock(centerRow) : buildBlock([f.rootId, ...take(partnersOf(f.rootId))]);

  // Measure and place.
  const widths = new Map<Block, number>();
  const rowWidth = (n: number) => n * CARD_W + (n - 1) * GAP_X;
  const width = (b: Block): number => {
    if (widths.has(b)) return widths.get(b)!;
    const kidsW = b.kids.reduce((s, k) => s + width(k), 0) + Math.max(0, b.kids.length - 1) * GAP_BLOCK;
    const w = Math.max(rowWidth(b.row.length), kidsW);
    widths.set(b, w);
    return w;
  };

  const pos = new Map<string, Placed>();
  const put = (id: string, x: number, gen: number) => pos.set(id, { id, x, y: gen * ROW_H });
  const place = (b: Block, x: number, gen: number) => {
    const w = width(b);
    let rx = x + (w - rowWidth(b.row.length)) / 2;
    for (const id of b.row) {
      put(id, rx, gen);
      rx += CARD_W + GAP_X;
    }
    const kidsW = b.kids.reduce((s, k) => s + width(k), 0) + Math.max(0, b.kids.length - 1) * GAP_BLOCK;
    let kx = x + (w - kidsW) / 2;
    for (const k of b.kids) {
      place(k, kx, gen + 1);
      kx += width(k) + GAP_BLOCK;
    }
  };

  const sequence = [...[...momSide].reverse(), center, ...dadSide];
  let x = 0;
  for (const b of sequence) {
    place(b, x, 1);
    x += width(b) + GAP_BLOCK;
  }

  // Grandparents centered over their children.
  const span = (blocks: Block[], extra: string | undefined) => {
    const xs = [
      ...blocks.flatMap((b) => b.row.map((id) => pos.get(id)!.x)),
      ...(extra && pos.has(extra) ? [pos.get(extra)!.x] : []),
    ];
    return xs.length ? (Math.min(...xs) + Math.max(...xs) + CARD_W) / 2 : 0;
  };
  const putCouple = (ids: string[], middle: number) => {
    const visible = ids.filter((id) => f.byId.has(id));
    let gx = middle - rowWidth(visible.length) / 2;
    for (const id of visible) {
      put(id, gx, 0);
      gx += CARD_W + GAP_X;
    }
  };
  if (filter !== "dad") putCouple(grandMom, span(momSide, momId));
  if (filter !== "mom") putCouple(grandDad, span(dadSide, dadId));

  // Anyone not placed yet (in-laws, great-grandparents, loose people):
  // next to the person they are linked to, at the end of that row.
  const rowRight = new Map<number, number>();
  for (const p of pos.values()) rowRight.set(p.y, Math.max(rowRight.get(p.y) ?? -Infinity, p.x + CARD_W));
  const shown = (id: string) => {
    const side = f.byId.get(id)!.side;
    return filter === "all" || side === "self" || side === filter;
  };
  let left = f.people.filter((p) => !pos.has(p.id) && shown(p.id)).map((p) => p.id);
  while (left.length) {
    const next: string[] = [];
    let progress = false;
    for (const id of left) {
      const p = f.byId.get(id)!;
      const partner = partnersOf(id).map((x) => pos.get(x)).find(Boolean);
      const child = childrenOf(id).map((x) => pos.get(x)).find(Boolean);
      const parent = p.parents.map((x) => pos.get(x)).find(Boolean);
      const anchor = partner ?? child ?? parent;
      if (!anchor && next.length + 1 < left.length) {
        next.push(id); // wait for someone it is linked to
        continue;
      }
      const y = partner ? partner.y : child ? child.y - ROW_H : parent ? parent.y + ROW_H : ROW_H;
      const wanted = anchor ? anchor.x + (partner ? CARD_W + GAP_X : 0) : 0;
      const x = Math.max(wanted, (rowRight.get(y) ?? -Infinity) + GAP_BLOCK);
      pos.set(id, { id, x, y });
      rowRight.set(y, x + CARD_W);
      progress = true;
    }
    if (!progress) break;
    left = next;
  }

  // Put Danick at x = 0.
  const shift = pos.get(f.rootId)?.x ?? 0;
  for (const p of pos.values()) p.x -= shift;

  // Union points and edges between visible people.
  const all = buildEdges(f);
  const unions: PlacedUnion[] = [];
  const perPerson = new Map<string, number>();
  for (const u of all.unions) {
    const a = pos.get(u.a);
    const b = pos.get(u.b);
    if (!a || !b) continue;
    // Several partners of one person: drop each union a little lower.
    const n = Math.max(perPerson.get(u.a) ?? 0, perPerson.get(u.b) ?? 0);
    perPerson.set(u.a, n + 1);
    perPerson.set(u.b, n + 1);
    const ex = f.byId.get(u.a)?.partners.find((p) => p.id === u.b)?.status === "ex";
    unions.push({ id: u.id, x: (a.x + b.x) / 2 + CARD_W / 2, y: Math.max(a.y, b.y) + CARD_H + UNION_DROP + n * 12, ex });
  }
  const visible = new Set([...pos.keys(), ...unions.map((u) => u.id)]);
  const edges = all.edges.filter((e) => visible.has(e.source) && visible.has(e.target));

  return { people: [...pos.values()], unions, edges };
}

/**
 * The generation of every row of cards (most people in a row decide), for
 * the coloured bands behind the full tree. `genOf` comes from kinMap.
 */
export function rowGenerations(people: Placed[], genOf: (id: string) => number | undefined): { y: number; gen: number }[] {
  const counts = new Map<number, Map<number, number>>();
  for (const p of people) {
    const g = genOf(p.id);
    if (g === undefined) continue;
    const row = counts.get(p.y) ?? new Map<number, number>();
    row.set(g, (row.get(g) ?? 0) + 1);
    counts.set(p.y, row);
  }
  return [...counts]
    .map(([y, row]) => ({ y, gen: [...row].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0] }))
    .sort((a, b) => a.y - b.y);
}

export { unionId };
