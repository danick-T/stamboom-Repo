"use client";

/* eslint-disable @next/next/no-img-element -- private photos come from our own /api/photo */
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { displayName, type Family, initials } from "@/lib/family";
import { focusGroups, focusLayout, type FocusRole, LABEL_W } from "@/lib/focus";
import { dictionaries, shortLabel } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n/types";
import { type KinColor, kinColor, kinMap } from "@/lib/kin";
import type { Lang, Person, Relation, Side } from "@/lib/types";
import { DECEASED_FILTER, DoveBadge, Heart } from "./marks";

type Props = {
  lang: Lang;
  family: Family;
  relations: Map<string, Relation[]>;
  focusId: string;
  editable: boolean;
  /** The viewer owns this tree (the root is "Me"); otherwise the root is shown as the owner. */
  ownTree: boolean;
  onFocus: (id: string) => void;
  onOpen: () => void;
  onAdd: (kind: "parent" | "child") => void;
};

const MOVE = "450ms cubic-bezier(0.2, 0.7, 0.2, 1)";

export const tone: Record<Side, { bg: string; border: string; text: string }> = {
  mom: { bg: "var(--mom-soft)", border: "var(--mom)", text: "color-mix(in srgb, var(--mom) 72%, black)" },
  dad: { bg: "var(--dad-soft)", border: "var(--dad)", text: "color-mix(in srgb, var(--dad) 72%, black)" },
  self: { bg: "var(--self-soft)", border: "var(--self)", text: "color-mix(in srgb, var(--self) 60%, black)" },
};

/** The pill under a person: their relation and side, or "Owner" for the root. */
export function pillFor(d: Dictionary, family: Family, relations: Map<string, Relation[]>, id: string, ownTree: boolean) {
  const ui = d.ui;
  const person = family.byId.get(id)!;
  const relation = shortLabel(d, relations.get(id) ?? [], person.gender);
  if (id === family.rootId) return ownTree ? `${relation} · ${ui.owner}` : ui.owner;
  if (person.side === "mom") return `${relation} · ${ui.filterMom}`;
  if (person.side === "dad") return `${relation} · ${ui.filterDad}`;
  return relation;
}

/** Everyone's colour from their generation and link to the root, shared with the full view. */
export function useKinColors(family: Family): (id: string) => KinColor {
  const kin = useMemo(() => kinMap(family), [family]);
  return (id: string) => {
    const k = kin.get(id);
    return k ? kinColor(k.gen, k.kin) : kinColor(0, "step");
  };
}

/** One person large in the middle, their close family around them (see docs/style*.png). */
export function FocusView({ lang, family, relations, focusId, editable, ownTree, onFocus, onOpen, onAdd }: Props) {
  const d = dictionaries[lang];
  const ui = d.ui;
  const wrap = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const colorOf = useKinColors(family);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setArea({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const groups = focusGroups(family, focusId);
  const layout = focusLayout(groups, editable);
  const { box } = layout;

  // Fit everything, with the person in the middle kept in the middle.
  const half = Math.max(-box.minX, box.maxX);
  const needW = half * 2;
  const needH = box.maxY - box.minY;
  // Room for the toolbar above the drawing; on a phone it takes two rows.
  const narrow = area.w > 0 && area.w < 640;
  const toolbar = narrow ? 108 : 64;
  const room = { w: area.w - 28, h: area.h - toolbar - 18 };
  const minScale = narrow ? 0.75 : 0.62;
  const scale = area.w ? Math.min(1, Math.max(minScale, Math.min(room.w / needW, room.h / needH))) : 1;
  const drawW = needW * scale;
  const drawH = needH * scale;

  // On a narrow screen, scroll so the person in the middle is in view.
  useEffect(() => {
    const el = wrap.current;
    // From the final size: while zooming, the drawing is briefly wider than that.
    if (el) el.scrollTo({ left: Math.max(0, (drawW + 24 - el.clientWidth) / 2), behavior: "smooth" });
  }, [focusId, drawW]);

  const center = family.byId.get(focusId)!;
  const roleText: Record<FocusRole, string> = {
    center: "",
    parent: ui.roleParent,
    grandparent: "",
    auntUncle: ui.roleAuntUncle,
    sibling: ui.roleSibling,
    partner: ui.rolePartner,
    child: ui.roleChild,
  };
  const exPartner = (id: string) => center.partners.find((p) => p.id === id)?.status === "ex";

  const pill = pillFor(d, family, relations, focusId, ownTree);

  return (
    <div
      ref={wrap}
      className="absolute inset-0 overflow-auto [overflow-anchor:none]"
      style={{ background: "radial-gradient(ellipse 60% 55% at 50% 58%, color-mix(in srgb, var(--leaf-light) 26%, transparent), transparent 70%)" }}
    >
      <div className="grid min-h-full min-w-full w-max place-items-center px-3 pb-3" style={{ paddingTop: toolbar }}>
        <div className="relative" style={{ width: drawW, height: drawH }}>
        <div
          className="absolute left-0 top-0"
          style={{ transform: `translate(${half * scale}px, ${-box.minY * scale}px) scale(${scale})`, transformOrigin: "0 0", transition: `transform ${MOVE}` }}
        >
          {/* Lines behind the circles */}
          <svg key={`lines-${focusId}`} className="lines-enter pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1" aria-hidden>
            {layout.lines.map((l, i) => (
              <path
                key={i}
                d={l.d}
                fill="none"
                stroke="var(--line)"
                strokeWidth={l.style === "solid" ? 2.5 : 2}
                strokeLinecap="round"
                strokeDasharray={l.style === "dotted" ? "1 7" : l.style === "dashed" ? "5 6" : undefined}
              />
            ))}
          </svg>

          {/* Hearts between partners and between the parents: broken for exes. Outside the hidden svg so they keep their label. */}
          {layout.hearts.map((h, i) => (
            <span
              key={`heart-${focusId}-${i}`}
              className="lines-enter pointer-events-none absolute flex"
              style={{ left: h.x - h.size / 2, top: h.y - h.size / 2, filter: "drop-shadow(0 1px 1.5px rgba(60,40,20,0.25))" }}
            >
              <Heart broken={h.broken} size={h.size} label={h.broken ? ui.heartEx : ui.heartTogether} />
            </span>
          ))}

          {layout.noParents && (
            <p key={`np-${focusId}`} className="lines-enter absolute w-64 -translate-x-1/2 text-center text-sm italic text-muted" style={{ left: layout.noParents.x, top: layout.noParents.y - 10 }}>
              {ui.parentsUnknown}
            </p>
          )}

          {layout.people.map((p) => {
            const person = family.byId.get(p.id)!;
            const name = displayName(person);
            const isCenter = p.role === "center";
            const role = p.role === "partner" && exPartner(p.id) ? ui.partnerEx : roleText[p.role];
            const click = () => (isCenter ? onOpen() : onFocus(p.id));
            const color = colorOf(p.id);
            return (
              <div key={p.id} className="focus-move absolute left-0 top-0" style={{ transform: `translate(${p.x}px, ${p.y}px)`, transition: `transform ${MOVE}` }}>
                <div className="focus-enter relative">
                  <Circle
                    person={person}
                    size={p.size}
                    strong={isCenter}
                    faded={p.role === "grandparent"}
                    ring={color}
                    deceasedLabel={ui.deceased}
                    label={`${isCenter ? ui.openDetails : `${name ?? ui.unknownName}${role ? `, ${role}` : ""}`}${person.deceased ? `, ${ui.deceased}` : ""}${person.account ? `, ${ui.hasAccount}` : ""}`}
                    onClick={click}
                  />
                  {!isCenter && (
                    <div className="absolute left-0 -translate-x-1/2 text-center leading-tight" style={{ top: p.size / 2 + 6, width: LABEL_W - 6, opacity: p.role === "grandparent" ? 0.8 : 1 }}>
                      {/* Same as clicking the circle, which already carries the label for screen readers. */}
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-hidden
                        onClick={click}
                        className={`block w-full truncate font-display text-[13px] font-semibold hover:underline hover:decoration-line hover:underline-offset-2 ${name ? "text-ink" : "italic text-muted"}`}
                      >
                        {name ?? ui.unknownName}
                      </button>
                      {role && (
                        <p className="mt-0.5 truncate text-[11px] font-semibold" style={{ color: color.accent }}>
                          {role}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Name and relation under the person in the middle */}
          <div key={`name-${focusId}`} className="lines-enter absolute left-0 flex w-80 -translate-x-1/2 flex-col items-center" style={{ top: 56 + 12 }}>
            <h2 className={`font-display text-2xl font-semibold leading-tight ${displayName(center) ? "text-ink" : "italic text-muted"}`}>
              <button type="button" onClick={onOpen} className="rounded-lg hover:underline hover:decoration-line hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-glow">
                {displayName(center) ?? ui.unknownName}
              </button>
            </h2>
            <span className="mt-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide" style={{ background: tone[center.side].bg, color: tone[center.side].text }}>
              {pill}
            </span>
          </div>

          {layout.add.map((a) => (
            <div key={`add-${a.kind}`} className="focus-move absolute left-0 top-0" style={{ transform: `translate(${a.x}px, ${a.y}px)`, transition: `transform ${MOVE}` }}>
              <button
                type="button"
                onClick={() => onAdd(a.kind)}
                aria-label={`+ ${a.kind === "child" ? ui.addChildShort : ui.addParentShort}`}
                style={{ width: a.size, height: a.size, left: -a.size / 2, top: -a.size / 2 }}
                className="focus-enter absolute flex flex-col items-center justify-center rounded-full border-2 border-dashed border-line bg-card text-muted transition hover:border-ink/40 hover:text-ink"
              >
                <span className="text-lg leading-none">+</span>
                {a.kind === "parent" && <span className="mt-0.5 text-[11px] font-semibold">{ui.addParentShort}</span>}
              </button>
              {a.kind === "child" && (
                <p className="pointer-events-none absolute left-0 w-24 -translate-x-1/2 text-center text-[11px] font-semibold text-muted" style={{ top: a.size / 2 + 6 }}>
                  + {ui.addChildShort}
                </p>
              )}
            </div>
          ))}
        </div>
        </div>
      </div>
    </div>
  );
}

type CircleProps = { person: Person; size: number; strong: boolean; faded: boolean; ring: KinColor; deceasedLabel: string; label: string; onClick: () => void };

function Circle({ person, size, strong, faded, ring, deceasedLabel, label, onClick }: CircleProps) {
  // The account mark sits on the circle's edge, at the bottom right (45°); the dove at the top right.
  const dot = Math.max(12, Math.round(size * 0.16));
  const dove = Math.max(22, Math.round(size * 0.28));
  const edge = (size / 2) * Math.SQRT1_2;
  const t = tone[person.side];
  // Outer ring in the generation colour, a white gap between it and the circle.
  const ringW = strong ? 4 : 2.5;
  const gap = 2;
  const outer = size + 2 * (ringW + gap);
  const soft = person.deceased ? DECEASED_FILTER : undefined;
  const style: CSSProperties = {
    width: size,
    height: size,
    left: -size / 2,
    top: -size / 2,
    background: t.bg,
    borderColor: t.border,
    borderWidth: strong ? 4 : 2,
    borderStyle: person.name ? "solid" : "dashed",
    color: t.text,
    fontSize: size * (strong ? 0.3 : 0.32),
    opacity: faded ? 0.8 : 1,
    transition: `width ${MOVE}, height ${MOVE}, left ${MOVE}, top ${MOVE}, font-size ${MOVE}, border-width ${MOVE}, box-shadow 200ms`,
    boxShadow: strong ? "0 12px 30px -16px rgba(60,40,20,0.45)" : undefined,
  };
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute rounded-full"
        style={{
          width: outer,
          height: outer,
          left: -outer / 2,
          top: -outer / 2,
          border: `${ringW}px ${ring.dashed ? "dashed" : "solid"} ${ring.border}`,
          boxShadow: `inset 0 0 0 ${gap}px rgba(255,255,255,0.9)${strong ? `, 0 0 0 5px color-mix(in srgb, ${ring.border} 22%, transparent)` : ""}`,
          opacity: faded ? 0.8 : ring.dashed ? 0.85 : 1,
          transition: `width ${MOVE}, height ${MOVE}, left ${MOVE}, top ${MOVE}`,
        }}
      />
      <button type="button" onClick={onClick} aria-label={label} title={label} style={style} className="absolute flex items-center justify-center overflow-hidden rounded-full font-display font-semibold hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-offset-[7px] focus-visible:outline-glow">
        {person.photo ? (
          <img src={person.photo} alt="" className="h-full w-full object-cover" style={{ filter: soft }} draggable={false} />
        ) : (
          <span style={{ filter: soft, opacity: person.deceased ? 0.75 : undefined }}>{initials(person)}</span>
        )}
      </button>
      {person.deceased && (
        <span className="pointer-events-none absolute" style={{ width: dove, height: dove, left: edge - dove / 2, top: -edge - dove / 2, transition: `left ${MOVE}, top ${MOVE}` }}>
          <DoveBadge label={deceasedLabel} size={dove} className="left-0 top-0" />
        </span>
      )}
      {person.account && (
        <span
          aria-hidden
          className="pointer-events-none absolute rounded-full border-2 border-white bg-leaf shadow-sm"
          style={{ width: dot, height: dot, left: edge - dot / 2, top: edge - dot / 2, opacity: faded ? 0.8 : 1, transition: `left ${MOVE}, top ${MOVE}, width ${MOVE}, height ${MOVE}` }}
        />
      )}
    </>
  );
}
