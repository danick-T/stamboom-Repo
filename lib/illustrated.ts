import type { FocusGroups, FocusRole } from "./focus";

/**
 * The "illustrated tree" (docs/style7.png): the focus groups drawn as a real
 * tree with a trunk, branches, leaves and two canopies. Pure functions, so
 * they can be tested. Drawing units, with the person in the middle at (0, 0).
 */

export type IlluSide = "left" | "right" | "center";
export type BranchTone = "trunk" | "mom" | "dad" | "self";
export type LeafTone = "mom" | "dad" | "self";

export type IlluPerson = { id: string; role: FocusRole; x: number; y: number; size: number; side: IlluSide };
export type IlluMore = { x: number; y: number; size: number; ids: string[]; role: FocusRole; side: "left" | "right" };
export type IlluAdd = { kind: "parent" | "child"; x: number; y: number; size: number };
/** `d` is the centre line; `outline`, when set, is a filled tapered shape around it. */
export type IlluBranch = { d: string; width: number; tone: BranchTone; outline?: string };
export type IlluLeaf = { x: number; y: number; angle: number; size: number; tone: LeafTone; shade: number; sway: boolean };
export type IlluBlob = { x: number; y: number; r: number; tone: "mom" | "dad" };
/** A heart between two partners; `broken` for exes (or two parents who are not a couple). */
export type IlluHeart = { x: number; y: number; size: number; broken: boolean };

export type IllustratedLayout = {
  people: IlluPerson[];
  more: IlluMore[];
  add: IlluAdd[];
  branches: IlluBranch[];
  leaves: IlluLeaf[];
  canopy: IlluBlob[];
  /** One heart on the branch before each partner, and one between the two parents. */
  hearts: IlluHeart[];
  /** Where "parents not filled in" is written, when there are none. */
  noParents: { x: number; y: number } | null;
  box: { minX: number; maxX: number; minY: number; maxY: number };
};

export const ILLU_SIZE = { center: 150, parent: 86, grandparent: 68, auntUncle: 64, sibling: 66, partner: 66, child: 58, more: 56, add: 58 };
/** Widest name card under a circle; neighbours in a row are at least this far apart. */
export const ILLU_LABEL_W = 136;
const LABEL_H = 46;
/** At most this many aunts/uncles or brothers/sisters per side, then a "+N" bubble. */
export const ILLU_MAX_SIDE = 3;

const Y = { grandparent: -410, parent: -238, center: 0, child: 250 };
const PARENT_X = 150;
const GRAND_DX = 70;
const AUNT_GAP = 140;
const ROW_STEP = 140;
const AUNT_ZIG = -18;
const SIB_START = 200;
const SIB_ZIG = [28, -8];
const CHILD_STEP = 140;

/** A repeatable "random" number in [0, 1) for decoration, so nothing jumps between renders. */
export function noise(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

const r1 = (n: number) => Math.round(n * 10) / 10;

type Pt = { x: number; y: number };

function cubicAt(p: Pt[], t: number): Pt {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return { x: a * p[0].x + b * p[1].x + c * p[2].x + d * p[3].x, y: a * p[0].y + b * p[1].y + c * p[2].y + d * p[3].y };
}

const cubicPath = (p: Pt[]) => `M ${r1(p[0].x)} ${r1(p[0].y)} C ${r1(p[1].x)} ${r1(p[1].y)} ${r1(p[2].x)} ${r1(p[2].y)} ${r1(p[3].x)} ${r1(p[3].y)}`;

/** A filled shape around a cubic curve, `w0` wide at the start and `w1` at the end. */
export function taperedOutline(p: Pt[], w0: number, w1: number, steps = 20): string {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = cubicAt(p, Math.max(0, t - 0.01));
    const b = cubicAt(p, Math.min(1, t + 0.01));
    const m = cubicAt(p, t);
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const w = (w0 + (w1 - w0) * t) / 2;
    left.push({ x: m.x + nx * w, y: m.y + ny * w });
    right.push({ x: m.x - nx * w, y: m.y - ny * w });
  }
  const pts = [...left, ...right.reverse()];
  return `M ${pts.map((q) => `${r1(q.x)} ${r1(q.y)}`).join(" L ")} Z`;
}

export function illustratedLayout(g: FocusGroups, editable: boolean): IllustratedLayout {
  const people: IlluPerson[] = [];
  const more: IlluMore[] = [];
  const add: IlluAdd[] = [];
  const branches: IlluBranch[] = [];
  const leaves: IlluLeaf[] = [];
  const hearts: IlluHeart[] = [];
  let seed = 1;

  const put = (id: string, role: FocusRole, x: number, y: number, side: IlluSide) => {
    const p = { id, role, x, y, size: ILLU_SIZE[role], side };
    people.push(p);
    return p;
  };

  /** Leaves around a circle, pointing outward, none at the bottom where the name card is. */
  const ring = (x: number, y: number, size: number, tone: LeafTone, count: number, mix?: LeafTone) => {
    const base = noise(seed++) * 360;
    for (let i = 0; i < count; i++) {
      let a = base + (i * 360) / count + (noise(seed++) - 0.5) * 24;
      a = ((a % 360) + 360) % 360;
      if (a > 52 && a < 128) a = a < 90 ? 52 - noise(seed++) * 20 : 128 + noise(seed++) * 20;
      const rad = (a * Math.PI) / 180;
      const rr = size / 2 - 3;
      leaves.push({
        x: r1(x + Math.cos(rad) * rr),
        y: r1(y + Math.sin(rad) * rr),
        angle: r1(a + (noise(seed++) - 0.5) * 50),
        size: r1(Math.min(30, Math.max(17, size * 0.26)) * (0.85 + noise(seed++) * 0.35)),
        tone: mix && i % 3 === 1 ? mix : tone,
        shade: Math.floor(noise(seed++) * 3),
        sway: i % 3 === 0,
      });
    }
  };

  /** Leaves along a curve, alternating above and below it. */
  const along = (p: Pt[], tone: LeafTone, count: number, size: number, from = 0.2, to = 0.85) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? (from + to) / 2 : from + ((to - from) * i) / (count - 1);
      const a = cubicAt(p, Math.max(0, t - 0.02));
      const b = cubicAt(p, Math.min(1, t + 0.02));
      const m = cubicAt(p, t);
      const dir = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      const flip = i % 2 === 0 ? -1 : 1;
      leaves.push({
        x: r1(m.x),
        y: r1(m.y),
        angle: r1(dir + flip * (55 + noise(seed++) * 25)),
        size: r1(size * (0.85 + noise(seed++) * 0.35)),
        tone,
        shade: Math.floor(noise(seed++) * 3),
        sway: i % 2 === 1,
      });
    }
  };

  /** A branch through a row of points, thinner towards the end. */
  const chain = (pts: Pt[], tone: BranchTone, leafTone: LeafTone, w0: number, w1: number) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const mx = (a.x + b.x) / 2;
      const curve = [a, { x: mx, y: a.y + 6 }, { x: mx, y: b.y + 6 }, b];
      const w = w0 + ((w1 - w0) * i) / Math.max(1, pts.length - 2);
      branches.push({ d: cubicPath(curve), width: r1(w), tone });
      along(curve, leafTone, 4, 17, 0.22, 0.78);
    }
  };

  const tones = (side: IlluSide): { branch: BranchTone; leaf: LeafTone } =>
    side === "right" ? { branch: "dad", leaf: "dad" } : side === "left" ? { branch: "mom", leaf: "mom" } : { branch: "self", leaf: "self" };

  // ── The trunk and the person in the middle ──
  const center = put(g.center, "center", 0, Y.center, "center");
  const R = center.size / 2;
  const trunk = [{ x: 4, y: 1600 }, { x: -6, y: 700 }, { x: 6, y: 200 }, { x: 0, y: -20 }];
  branches.push({ d: cubicPath(trunk), width: 50, tone: "trunk", outline: taperedOutline(trunk, 66, 46, 28) });

  // ── Parents, grandparents, aunts and uncles ──
  const canopy: IlluBlob[] = [];
  let noParents: IllustratedLayout["noParents"] = null;
  const parentSpots: { x: number; y: number; side: IlluSide }[] = [];
  if (g.parents.length === 2) {
    parentSpots.push({ x: -PARENT_X, y: Y.parent, side: "left" }, { x: PARENT_X, y: Y.parent, side: "right" });
  } else if (g.parents.length === 1) {
    parentSpots.push({ x: 0, y: Y.parent, side: "center" });
  }

  const mainBranch = (x: number, y: number, tone: BranchTone, leafTone: LeafTone, size: number) => {
    const s = Math.sign(x);
    const p = [{ x: s * 12, y: -R + 30 }, { x: s * 22, y: -R - 40 }, { x: x * 0.62, y: y + size / 2 + 70 }, { x, y }];
    branches.push({ d: cubicPath(p), width: 20, tone, outline: taperedOutline(p, 30, 14) });
    along(p, leafTone, 5, 20, 0.2, 0.72);
  };

  g.parents.forEach((id, i) => {
    const spot = parentSpots[i];
    // One parent: the tone follows the parent's place in the drawing; it sits on the trunk.
    const side: IlluSide = spot.side;
    const t = tones(side === "center" ? "left" : side);
    const parent = put(id, "parent", spot.x, spot.y, side === "center" ? "left" : side);
    if (spot.x === 0) {
      const p = [{ x: 0, y: -R + 20 }, { x: 4, y: -R - 40 }, { x: -4, y: parent.y + parent.size / 2 + 40 }, { x: 0, y: parent.y }];
      branches.push({ d: cubicPath(p), width: 20, tone: t.branch, outline: taperedOutline(p, 32, 16) });
      along(p, t.leaf, 4, 17, 0.25, 0.75);
    } else mainBranch(parent.x, parent.y, t.branch, t.leaf, parent.size);
    ring(parent.x, parent.y, parent.size, t.leaf, 8);

    // Grandparents above, on two thin twigs.
    const gps = g.grandparents[i] ?? [];
    const gxs = gps.length === 2 ? [parent.x - GRAND_DX, parent.x + GRAND_DX] : [parent.x + (parent.x < 0 ? -GRAND_DX / 2 : parent.x > 0 ? GRAND_DX / 2 : 0)];
    gps.forEach((gid, j) => {
      const gp = put(gid, "grandparent", gxs[j], Y.grandparent, parent.side);
      const top = parent.y - parent.size / 2 + 6;
      const p = [{ x: parent.x, y: top }, { x: parent.x, y: top - 50 }, { x: gp.x, y: gp.y + gp.size / 2 + 60 }, { x: gp.x, y: gp.y }];
      branches.push({ d: cubicPath(p), width: 7, tone: t.branch });
      along(p, t.leaf, 3, 17, 0.25, 0.65);
      ring(gp.x, gp.y, gp.size, t.leaf, 6);
    });

    // Aunts and uncles along a branch going outward.
    const rows: [string[], -1 | 1][] = g.parents.length === 2 ? [[i === 0 ? g.auntsLeft : g.auntsRight, i === 0 ? -1 : 1]] : [[g.auntsLeft, -1], [g.auntsRight, 1]];
    for (const [ids, dir] of rows) {
      if (!ids.length) continue;
      const rowSide: IlluSide = dir < 0 ? "left" : "right";
      const rt = g.parents.length === 2 ? t : tones(rowSide);
      const start = parent.x + dir * (g.parents.length === 2 ? AUNT_GAP : AUNT_GAP + 30);
      const shown = ids.slice(0, ILLU_MAX_SIDE);
      const pts: Pt[] = [{ x: parent.x + dir * (parent.size / 2 - 6), y: parent.y + 4 }];
      shown.forEach((aid, k) => {
        const a = put(aid, "auntUncle", start + dir * k * ROW_STEP, parent.y + (k % 2 === 0 ? AUNT_ZIG : 0), rowSide);
        pts.push({ x: a.x, y: a.y });
        ring(a.x, a.y, a.size, rt.leaf, 6);
      });
      const hidden = ids.slice(ILLU_MAX_SIDE);
      if (hidden.length) {
        const k = shown.length;
        const m = { x: start + dir * k * ROW_STEP, y: parent.y + (k % 2 === 0 ? AUNT_ZIG : 0), size: ILLU_SIZE.more, ids: hidden, role: "auntUncle" as FocusRole, side: rowSide as "left" | "right" };
        more.push(m);
        pts.push({ x: m.x, y: m.y });
      }
      chain(pts, rt.branch, rt.leaf, 10, 6);
    }
  });

  // A heart between the two parents, broken when they are not together.
  if (g.parents.length === 2) hearts.push({ x: 0, y: Y.parent + 6, size: 24, broken: g.parentsSplit });

  if (!g.parents.length) {
    if (editable) {
      const spot = { x: -PARENT_X, y: Y.parent };
      add.push({ kind: "parent", ...spot, size: ILLU_SIZE.parent });
      mainBranch(spot.x, spot.y, "mom", "mom", ILLU_SIZE.parent);
    } else {
      noParents = { x: 0, y: Y.parent };
      // A short stump of a crown so the trunk does not just stop.
      for (const s of [-1, 1]) {
        const p = [{ x: s * 8, y: -R + 30 }, { x: s * 14, y: -R - 30 }, { x: s * 50, y: -R - 60 }, { x: s * 80, y: -R - 90 }];
        branches.push({ d: cubicPath(p), width: 12, tone: s < 0 ? "mom" : "dad", outline: taperedOutline(p, 20, 8) });
        along(p, s < 0 ? "mom" : "dad", 3, 16, 0.4, 1);
      }
    }
  }

  // Two canopies behind everything: mom's side lighter on the left, dad's side darker on the right.
  const blobs: [number, number, number][] = [
    [-120, -395, 120], [-290, -335, 165], [-445, -270, 130], [-470, -130, 135], [-290, -150, 185], [-170, -120, 125],
  ];
  const blobsRight: [number, number, number][] = [
    [115, -415, 120], [320, -310, 200], [480, -235, 140], [250, -140, 190], [455, -105, 130], [150, -170, 120],
  ];
  // Without grandparents the crown sinks and shrinks a little, so it stays around the people.
  const crownTop = Math.min(-R - 60, ...[...people, ...add].map((p) => p.y - p.size / 2));
  const sink = Math.max(0, crownTop - (Y.grandparent - ILLU_SIZE.grandparent / 2)) * 0.6;
  const k = 1 - sink / 900;
  for (const [list, tone] of [[blobs, "mom"], [blobsRight, "dad"]] as const) {
    for (const [x, y, r] of list) canopy.push({ x: r1(x * k), y: r1(y * k + sink * 0.5), r: r1(r * k), tone });
  }

  // ── Partners and brothers and sisters, on low branches ──
  const rightPts: Pt[] = [{ x: R - 10, y: 18 }];
  const leftPts: Pt[] = [{ x: -R + 10, y: 18 }];
  let slotR = 0;
  const zig = (k: number) => SIB_ZIG[k % 2];
  g.partners.forEach((id, k) => {
    const p = put(id, "partner", SIB_START + slotR * ROW_STEP, zig(slotR), "center");
    // A heart on the branch just before each partner (broken for an ex).
    const prev = k === 0 ? { x: R, y: 18, edge: 0 } : { x: rightPts[rightPts.length - 1].x, y: rightPts[rightPts.length - 1].y, edge: p.size / 2 };
    hearts.push({ x: r1((prev.x + prev.edge + p.x - p.size / 2) / 2), y: r1((prev.y + p.y) / 2 + 4), size: k === 0 ? 26 : 22, broken: !!g.partnerEx[k] });
    rightPts.push({ x: p.x, y: p.y });
    ring(p.x, p.y, p.size, "self", 7);
    slotR++;
  });
  const siblings = (ids: string[], dir: -1 | 1, pts: Pt[], first: number) => {
    const shown = ids.slice(0, ILLU_MAX_SIDE);
    shown.forEach((id, k) => {
      const slot = first + k;
      const s = put(id, "sibling", dir * (SIB_START + slot * ROW_STEP), zig(slot), "center");
      pts.push({ x: s.x, y: s.y });
      ring(s.x, s.y, s.size, "self", 7);
    });
    const hidden = ids.slice(ILLU_MAX_SIDE);
    if (hidden.length) {
      const slot = first + shown.length;
      const m = { x: dir * (SIB_START + slot * ROW_STEP), y: zig(slot), size: ILLU_SIZE.more, ids: hidden, role: "sibling" as FocusRole, side: (dir < 0 ? "left" : "right") as "left" | "right" };
      more.push(m);
      pts.push({ x: m.x, y: m.y });
    }
  };
  siblings(g.siblingsLeft, -1, leftPts, 0);
  siblings(g.siblingsRight, 1, rightPts, slotR);
  if (leftPts.length > 1) chain(leftPts, "self", "self", 14, 7);
  if (rightPts.length > 1) chain(rightPts, "self", "self", 14, 7);

  ring(0, 0, center.size, "self", 14, "dad");

  // ── Children on the grass, on roots from the foot of the trunk ──
  const n = g.children.length + (editable ? 1 : 0);
  if (n) {
    const shift = n % 2 === 1 ? CHILD_STEP / 2 : 0;
    const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * CHILD_STEP + shift);
    g.children.forEach((id, i) => {
      const c = put(id, "child", xs[i], Y.child, "center");
      const p = [{ x: Math.sign(c.x) * 14, y: R + 66 }, { x: Math.sign(c.x) * 26, y: R + 112 }, { x: c.x, y: c.y - 80 }, { x: c.x, y: c.y - c.size / 2 + 4 }];
      branches.push({ d: cubicPath(p), width: 7, tone: "self" });
      along(p, "self", 2, 13, 0.45, 0.8);
      ring(c.x, c.y, c.size, "self", 6);
    });
    if (editable) {
      const x = xs[n - 1];
      add.push({ kind: "child", x, y: Y.child, size: ILLU_SIZE.add });
    }
  }

  // ── Bounding box, with room for the name cards ──
  const spots = [...people, ...more, ...add];
  const half = (p: { size: number }) => Math.max(p.size, ILLU_LABEL_W) / 2;
  const box = {
    minX: Math.min(...spots.map((p) => p.x - half(p))) - 16,
    maxX: Math.max(...spots.map((p) => p.x + half(p))) + 16,
    minY: Math.min(noParents ? noParents.y - 40 : 0, ...spots.map((p) => p.y - p.size / 2)) - 40,
    maxY: Math.max(R + 70, ...spots.map((p) => p.y + p.size / 2 + LABEL_H)) + 20,
  };

  return { people, more, add, branches, leaves, canopy, hearts, noParents, box };
}
