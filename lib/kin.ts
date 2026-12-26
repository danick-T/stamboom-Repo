import type { Family } from "./family";
import type { Dictionary } from "./i18n/types";

/**
 * How everyone is linked to the root, for colours that every view shares:
 * the generation (root = 0, parents −1, children +1, partners as their
 * partner) and the kind of link. Pure functions, so they can be tested.
 */
export type Kin = "self" | "blood" | "half" | "step" | "partner" | "ex";
export type KinInfo = { gen: number; kin: Kin };

export function kinMap(f: Family): Map<string, KinInfo> {
  const out = new Map<string, KinInfo>();
  if (!f.byId.has(f.rootId)) return out;
  const parentsOf = (id: string) => (f.byId.get(id)?.parents ?? []).filter((p) => f.byId.has(p));
  const childrenOf = (id: string) => f.children.get(id) ?? [];
  const partnersOf = (id: string) => (f.byId.get(id)?.partners ?? []).filter((p) => f.byId.has(p.id));

  // ── Generations: parent/child links first, partners only to reach the rest ──
  const gen = new Map<string, number>([[f.rootId, 0]]);
  const queue = [f.rootId];
  while (queue.length) {
    while (queue.length) {
      const id = queue.shift()!;
      const g = gen.get(id)!;
      for (const p of parentsOf(id)) if (!gen.has(p)) { gen.set(p, g - 1); queue.push(p); }
      for (const c of childrenOf(id)) if (!gen.has(c)) { gen.set(c, g + 1); queue.push(c); }
    }
    for (const [id, g] of [...gen]) {
      for (const p of partnersOf(id)) if (!gen.has(p.id)) { gen.set(p.id, g); queue.push(p.id); }
    }
  }

  // ── Kinds ──
  const descendants = (starts: string[]) => {
    const seen = new Set<string>();
    const todo = [...starts];
    while (todo.length) {
      const id = todo.pop()!;
      for (const c of childrenOf(id)) if (!seen.has(c)) { seen.add(c); todo.push(c); }
    }
    return seen;
  };
  const ancestors = new Set<string>();
  const up = [f.rootId];
  while (up.length) for (const p of parentsOf(up.pop()!)) if (!ancestors.has(p)) { ancestors.add(p); up.push(p); }

  const blood = new Set<string>([f.rootId, ...ancestors, ...descendants([...ancestors]), ...descendants([f.rootId])]);

  // Half: shares exactly one of the root's two parents (and has another), and their descendants.
  const rootParents = parentsOf(f.rootId);
  const halfStarts: string[] = [];
  if (rootParents.length === 2) {
    for (const parent of rootParents) {
      for (const c of childrenOf(parent)) {
        if (c === f.rootId) continue;
        const ps = parentsOf(c);
        const shared = ps.filter((p) => rootParents.includes(p)).length;
        if (shared === 1 && ps.length === 2) halfStarts.push(c);
      }
    }
  }
  const half = new Set([...halfStarts, ...descendants(halfStarts)]);

  for (const p of f.people) {
    const g = gen.get(p.id) ?? 0;
    let kin: Kin;
    if (p.id === f.rootId) kin = "self";
    else if (half.has(p.id)) kin = "half";
    else if (blood.has(p.id)) kin = "blood";
    else {
      const links = partnersOf(p.id).filter((l) => blood.has(l.id) || half.has(l.id));
      kin = !links.length ? "step" : links.every((l) => l.status === "ex") ? "ex" : "partner";
    }
    out.set(p.id, { gen: g, kin });
  }
  return out;
}

// ── Colours ───────────────────────────────────────────────────────────────

/** Hue per generation, and the neighbouring hue for half brothers and sisters. */
const HUES: Record<number, { base: number; half: number }> = {
  [-3]: { base: 18, half: 355 }, // ancestors: terracotta
  [-2]: { base: 38, half: 58 }, // grandparents: amber
  [-1]: { base: 272, half: 300 }, // parents: violet
  0: { base: 214, half: 174 }, // the root's generation: blue (half: teal)
  1: { base: 138, half: 92 }, // children: green
  2: { base: 340, half: 12 }, // grandchildren: rose
  3: { base: 190, half: 160 }, // further down: cyan
};
const hueFor = (gen: number) => HUES[Math.max(-3, Math.min(3, gen))];

export type KinColor = {
  /** Card or circle background. */
  fill: string;
  /** Border and ring. */
  border: string;
  /** Text on a small chip, dots in the legend, lines. Readable on white. */
  accent: string;
  /** Ex-partners get a dashed border. */
  dashed: boolean;
};

export function kinColor(gen: number, kin: Kin): KinColor {
  const { base, half } = hueFor(gen);
  switch (kin) {
    case "self":
      return { fill: `hsl(${base} 80% 86%)`, border: `hsl(${base} 60% 42%)`, accent: `hsl(${base} 65% 32%)`, dashed: false };
    case "blood":
      return { fill: `hsl(${base} 75% 91%)`, border: `hsl(${base} 50% 58%)`, accent: `hsl(${base} 60% 34%)`, dashed: false };
    case "half":
      return { fill: `hsl(${half} 62% 88%)`, border: `hsl(${half} 50% 45%)`, accent: `hsl(${half} 70% 25%)`, dashed: false };
    case "step":
      return { fill: `hsl(${base} 85% 96%)`, border: `hsl(${base} 55% 76%)`, accent: `hsl(${base} 45% 38%)`, dashed: false };
    case "partner":
      return { fill: `hsl(${base} 25% 93%)`, border: `hsl(${base} 18% 66%)`, accent: `hsl(${base} 20% 34%)`, dashed: false };
    case "ex":
      return { fill: `hsl(${base} 8% 96%)`, border: `hsl(${base} 8% 66%)`, accent: `hsl(${base} 8% 36%)`, dashed: true };
  }
}

/** "Grands-parents", "Génération de Danick", "Enfants"… */
export function generationLabel(ui: Dictionary["ui"], gen: number, rootName: string): string {
  if (gen <= -3) return ui.genOlder;
  if (gen === -2) return ui.genGrandparents;
  if (gen === -1) return ui.genParents;
  if (gen === 0) return ui.genSelf(rootName);
  if (gen === 1) return ui.genChildren;
  if (gen === 2) return ui.genGrandchildren;
  return ui.genYounger;
}

/** The small word on a card: "Demi", "Recomposée", "Par alliance", "Ex"; nothing for blood family. */
export function kinChip(ui: Dictionary["ui"], kin: Kin): string | null {
  return kin === "half" ? ui.chipHalf : kin === "step" ? ui.chipStep : kin === "partner" ? ui.chipPartner : kin === "ex" ? ui.chipEx : null;
}

/** Generations shown in the legend, oldest first. */
export const LEGEND_GENS = [-2, -1, 0, 1, 2];
export const LEGEND_KINDS: Kin[] = ["blood", "half", "step", "partner", "ex"];

export function kinName(ui: Dictionary["ui"], kin: Kin): string {
  return { self: ui.kinBlood, blood: ui.kinBlood, half: ui.kinHalf, step: ui.kinStep, partner: ui.kinPartner, ex: ui.kinEx }[kin];
}
