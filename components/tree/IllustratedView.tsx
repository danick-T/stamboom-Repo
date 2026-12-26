"use client";

/* eslint-disable @next/next/no-img-element -- private photos come from our own /api/photo */
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { displayName, type Family, initials } from "@/lib/family";
import { focusGroups, type FocusRole } from "@/lib/focus";
import { dictionaries } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n/types";
import { type BranchTone, ILLU_LABEL_W, illustratedLayout, type IlluSide, type LeafTone } from "@/lib/illustrated";
import type { KinColor } from "@/lib/kin";
import type { Lang, Person, Relation } from "@/lib/types";
import { pillFor, useKinColors } from "./FocusView";
import { DECEASED_FILTER, Dove, DoveBadge, Heart } from "./marks";

export type IllustratedViewProps = {
  lang: Lang;
  family: Family;
  relations: Map<string, Relation[]>;
  focusId: string;
  /** Owner and editors: show the "+ parent" / "+ child" spots. */
  editable: boolean;
  /** The viewer owns this tree. */
  ownTree: boolean;
  /** Put someone else in the middle. */
  onFocus: (id: string) => void;
  /** The person in the middle was clicked: open the person column. */
  onOpen: () => void;
  onAdd: (kind: "parent" | "child") => void;
};

const MOVE = "450ms cubic-bezier(0.2, 0.7, 0.2, 1)";

/** Circle colours, as in docs/style7.png: light green for mom's side, sage for dad's, peach for the middle row. */
const circleTone: Record<IlluSide, { bg: string; border: string; text: string }> = {
  left: { bg: "#f2f9ea", border: "#9fcf80", text: "#3f6b2c" },
  right: { bg: "#e2eee2", border: "#4f8a60", text: "#2c5839" },
  center: { bg: "var(--self-soft)", border: "#d29b65", text: "#6e4523" },
};

const branchColour: Record<BranchTone, { outer: string; inner: string }> = {
  trunk: { outer: "#c5ad80", inner: "#dccba2" },
  mom: { outer: "#cdb88e", inner: "#e6d9b6" },
  dad: { outer: "#c8b287", inner: "#e2d4ae" },
  self: { outer: "#d1b791", inner: "#ead9bb" },
};

const leafColour: Record<LeafTone, string[]> = {
  mom: ["#8dc86b", "#a8d78a", "#79bb59"],
  dad: ["#3e7c54", "#2e6a46", "#53916a"],
  self: ["#d5a06b", "#c78953", "#e0b27f"],
};

const LEAF = "M 0 0 C 5 -5.5 12 -5.5 18 0 C 12 5.5 5 5.5 0 0 Z";

const genderIndex = (p: Person) => (p.gender === "m" ? 0 : p.gender === "f" ? 1 : 2);

/** "mama", "oom", "zus": the relation to the person in the middle (not to the tree's owner). */
function roleWord(d: Dictionary, lang: Lang, role: FocusRole, person: Person, center: Person): string {
  const i = genderIndex(person);
  let word = "";
  if (role === "parent" || role === "grandparent" || role === "auntUncle" || role === "sibling") word = d.relation[role].short[i];
  else if (role === "partner") word = center.partners.find((p) => p.id === person.id)?.status === "ex" ? d.ui.partnerEx : d.ui.rolePartner;
  else if (role === "child") word = d.ui.childWord[i];
  return word.toLocaleLowerCase(lang);
}

/** The family of one person drawn as an illustrated tree (docs/style7.png). */
export function IllustratedView({ lang, family, relations, focusId, editable, ownTree, onFocus, onOpen, onAdd }: IllustratedViewProps) {
  const d = dictionaries[lang];
  const ui = d.ui;
  const wrap = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ w: 0, h: 0 });
  // The open "+N" list, remembered with the person it belongs to so it closes when the middle changes.
  const [openMore, setOpenMore] = useState<{ focusId: string; index: number } | null>(null);
  const moreIndex = openMore && openMore.focusId === focusId ? openMore.index : null;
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

  // Escape or a click elsewhere closes the "+N" list.
  useEffect(() => {
    if (moreIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMore(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.("[data-illu-more]")) setOpenMore(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [moreIndex]);

  const groups = focusGroups(family, focusId);
  const layout = illustratedLayout(groups, editable);
  const { box } = layout;

  // Fit everything, with the person in the middle kept in the middle.
  const half = Math.max(-box.minX, box.maxX);
  const needW = half * 2;
  const needH = box.maxY - box.minY;
  // Room for the toolbar above the drawing; on a phone it takes two rows.
  const narrow = area.w > 0 && area.w < 640;
  const toolbar = narrow ? 108 : 64;
  const room = { w: area.w - 28, h: area.h - toolbar - 18 };
  const minScale = narrow ? 0.6 : 0.55;
  const scale = area.w ? Math.min(1, Math.max(minScale, Math.min(room.w / needW, room.h / needH))) : 1;
  const drawW = needW * scale;
  const drawH = needH * scale;

  // On a narrow screen, scroll so the person in the middle is in view.
  useEffect(() => {
    const el = wrap.current;
    if (el) el.scrollTo({ left: Math.max(0, (drawW + 24 - el.clientWidth) / 2), behavior: "smooth" });
  }, [focusId, drawW]);

  const center = family.byId.get(focusId)!;
  const centerName = displayName(center);
  const pill = pillFor(d, family, relations, focusId, ownTree);
  const openList = moreIndex !== null ? layout.more[moreIndex] : null;

  return (
    <div ref={wrap} className="absolute inset-0 overflow-auto [overflow-anchor:none]">
      <div className="relative grid min-h-full min-w-full w-max place-items-center overflow-hidden px-3 pb-3" style={{ paddingTop: toolbar }}>
        <Scenery />

        <div className="relative" style={{ width: drawW, height: drawH }}>
          <div
            className="absolute left-0 top-0"
            style={{ transform: `translate(${half * scale}px, ${-box.minY * scale}px) scale(${scale})`, transformOrigin: "0 0", transition: `transform ${MOVE}` }}
          >
            <div key={focusId} className="illu-enter absolute left-0 top-0">
              {/* Canopies, trunk, branches and leaves */}
              <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1" aria-hidden>
                <g opacity="0.95">
                  {layout.canopy
                    .filter((b) => b.tone === "mom")
                    .map((b, i) => (
                      <circle key={`m${i}`} cx={b.x} cy={b.y} r={b.r} fill="#d3e7c0" />
                    ))}
                </g>
                <g opacity="0.92">
                  {layout.canopy
                    .filter((b) => b.tone === "dad")
                    .map((b, i) => (
                      <circle key={`d${i}`} cx={b.x} cy={b.y} r={b.r} fill="#c1dbb0" />
                    ))}
                </g>

                {layout.branches.map((b, i) => {
                  const c = branchColour[b.tone];
                  return b.outline ? (
                    <g key={i}>
                      <path d={b.outline} fill={c.outer} />
                      <path d={b.d} fill="none" stroke={c.inner} strokeWidth={b.width * 0.28} strokeLinecap="round" opacity="0.9" transform={b.tone === "trunk" ? "translate(-7 0)" : undefined} />
                    </g>
                  ) : (
                    <g key={i} fill="none" strokeLinecap="round">
                      <path d={b.d} stroke={c.outer} strokeWidth={b.width} />
                      <path d={b.d} stroke={c.inner} strokeWidth={Math.max(1.5, b.width * 0.4)} />
                    </g>
                  );
                })}

                {layout.leaves.map((l, i) => {
                  const colours = leafColour[l.tone];
                  return (
                    <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.angle}) scale(${l.size / 18})`}>
                      <g className={l.sway ? "illu-leaf" : undefined} style={l.sway ? { animationDelay: `${-((i * 0.77) % 5)}s` } : undefined}>
                        <path d={LEAF} fill={colours[l.shade % colours.length]} />
                        <path d="M 1.5 0 L 15 0" stroke="rgba(0,0,0,0.12)" strokeWidth="0.8" />
                      </g>
                    </g>
                  );
                })}
              </svg>

              {/* Hearts between partners and between the parents: broken for exes. Outside the hidden svg so they keep their label. */}
              {layout.hearts.map((h, i) => (
                <span
                  key={`heart-${i}`}
                  className="pointer-events-none absolute flex items-center justify-center rounded-full bg-[#fffdf7]/85"
                  style={{ width: h.size + 8, height: h.size + 8, left: h.x - h.size / 2 - 4, top: h.y - h.size / 2 - 4, boxShadow: "0 3px 8px -5px rgba(60,50,20,0.55)" }}
                >
                  <Heart broken={h.broken} size={h.size} label={h.broken ? ui.heartEx : ui.heartTogether} />
                </span>
              ))}

              {layout.noParents && (
                <p className="absolute w-64 -translate-x-1/2 rounded-xl bg-card/85 px-3 py-1.5 text-center text-sm italic text-muted" style={{ left: layout.noParents.x, top: layout.noParents.y - 16 }}>
                  {ui.parentsUnknown}
                </p>
              )}

              {layout.people.map((p) => {
                const person = family.byId.get(p.id)!;
                const name = displayName(person);
                const isCenter = p.role === "center";
                const role = isCenter ? "" : roleWord(d, lang, p.role, person, center);
                const click = () => (isCenter ? onOpen() : onFocus(p.id));
                const label = `${name ?? ui.unknownName}, ${isCenter ? ui.openDetails : role}${person.deceased ? `, ${ui.deceased}` : ""}${person.account ? `, ${ui.hasAccount}` : ""}`;
                const color = colorOf(p.id);
                return (
                  <div key={p.id} className="absolute left-0 top-0" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
                    <Circle person={person} size={p.size} side={p.side} strong={isCenter} ring={color} deceasedLabel={ui.deceased} label={label} onClick={click} />
                    {isCenter ? (
                      <div className="absolute left-0 flex w-max -translate-x-1/2 flex-col items-center" style={{ top: p.size / 2 + 8 }}>
                        <button
                          type="button"
                          tabIndex={-1}
                          aria-hidden
                          onClick={onOpen}
                          className="flex max-w-[220px] flex-col items-center rounded-xl bg-card/95 px-4 pb-1.5 pt-1 shadow-[0_6px_18px_-12px_rgba(60,50,20,0.5)] transition hover:bg-card"
                        >
                          <span className={`max-w-full truncate font-display text-[26px] font-semibold leading-tight ${centerName ? "text-ink" : "italic text-muted"}`}>{centerName ?? ui.unknownName}</span>
                          <span className="max-w-full truncate text-[10px] font-semibold uppercase tracking-wide text-muted">{pill}</span>
                        </button>
                      </div>
                    ) : (
                      <NameCard top={p.size / 2 + 10} name={name ?? ui.unknownName} known={!!name} role={role} accent={color.accent} onClick={click} />
                    )}
                  </div>
                );
              })}

              {layout.more.map((m, i) => {
                const t = circleTone[m.side === "left" && m.role === "auntUncle" ? "left" : m.role === "auntUncle" ? "right" : "center"];
                const open = moreIndex === i;
                return (
                  <div key={`more-${i}`} data-illu-more className="absolute left-0 top-0" style={{ transform: `translate(${m.x}px, ${m.y}px)` }}>
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-label={`${ui.moreHidden(m.ids.length)}, ${ui.more}`}
                      onClick={() => setOpenMore(open ? null : { focusId, index: i })}
                      className="absolute flex items-center justify-center rounded-full bg-[#fffdf7] font-display text-xl font-semibold shadow-[0_6px_16px_-10px_rgba(60,50,20,0.5)] transition hover:brightness-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow"
                      style={{ width: m.size, height: m.size, left: -m.size / 2, top: -m.size / 2, border: `2.5px solid ${t.border}`, color: t.text }}
                    >
                      +{m.ids.length}
                    </button>
                    <NameCard top={m.size / 2 + 6} name={ui.more} known role="" onClick={() => setOpenMore(open ? null : { focusId, index: i })} />
                  </div>
                );
              })}

              {layout.add.map((a) => (
                <div key={`add-${a.kind}`} className="absolute left-0 top-0" style={{ transform: `translate(${a.x}px, ${a.y}px)` }}>
                  <button
                    type="button"
                    onClick={() => onAdd(a.kind)}
                    aria-label={`+ ${a.kind === "child" ? ui.addChildShort : ui.addParentShort}`}
                    style={{ width: a.size, height: a.size, left: -a.size / 2, top: -a.size / 2 }}
                    className="absolute flex flex-col items-center justify-center rounded-full border-2 border-dashed border-[#c9b48a] bg-card/90 text-muted transition hover:border-forest/50 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow"
                  >
                    <span className="text-xl leading-none">+</span>
                  </button>
                  <p
                    aria-hidden
                    className="pointer-events-none absolute left-0 -translate-x-1/2 whitespace-nowrap rounded-lg bg-card/90 px-2.5 py-0.5 text-center text-[12px] font-semibold text-muted"
                    style={{ top: a.size / 2 + 6 }}
                  >
                    + {a.kind === "child" ? ui.addChildShort : ui.addParentShort}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* The "+N" list, outside the zoom so it stays readable */}
          {openList && (
            <div
              data-illu-more
              role="dialog"
              aria-label={ui.moreHidden(openList.ids.length)}
              className="illu-pop absolute z-20 w-60 rounded-2xl border border-line bg-card p-1.5 shadow-[0_18px_40px_-18px_rgba(40,40,20,0.45)]"
              style={{
                left: (openList.x + half) * scale + (openList.side === "left" ? -openList.size * scale * 0.5 : openList.size * scale * 0.5),
                top: (openList.y - box.minY + openList.size / 2 + 50) * scale,
                transform: openList.side === "left" ? undefined : "translateX(-100%)",
              }}
            >
              <div className="flex items-center justify-between px-2.5 pb-1 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{ui.moreHidden(openList.ids.length)}</p>
                <button type="button" onClick={() => setOpenMore(null)} aria-label={ui.close} className="rounded-full px-1.5 text-lg leading-none text-muted hover:text-ink">
                  ×
                </button>
              </div>
              <ul className="max-h-64 overflow-auto">
                {openList.ids.map((id) => {
                  const person = family.byId.get(id);
                  if (!person) return null;
                  const name = displayName(person);
                  const t = circleTone[openList.role === "auntUncle" ? (openList.side === "left" ? "left" : "right") : "center"];
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMore(null);
                          onFocus(id);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left hover:bg-leaf-soft focus-visible:outline-2 focus-visible:outline-glow"
                      >
                        <span
                          className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full font-display text-[12px] font-semibold"
                          style={{ background: t.bg, border: `2px ${name ? "solid" : "dashed"} ${t.border}`, color: t.text }}
                        >
                          {person.photo ? (
                            <img src={person.photo} alt="" className="h-full w-full object-cover" style={{ filter: person.deceased ? DECEASED_FILTER : undefined }} draggable={false} />
                          ) : (
                            initials(person)
                          )}
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className={`flex items-center gap-1 font-display text-sm font-semibold ${name ? "text-ink" : "italic text-muted"}`}>
                            <span className="truncate">{name ?? ui.unknownName}</span>
                            {person.deceased && (
                              <span className="flex shrink-0" title={ui.deceased}>
                                <Dove size={15} />
                                <span className="sr-only">{ui.deceased}</span>
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-[12px] font-semibold" style={{ color: colorOf(id).accent }}>
                            {roleWord(d, lang, openList.role, person, center)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Sky, sun and hills: they fill the whole area and do not zoom with the tree. */
function Scenery() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, #d8e8dc 0%, #e2ebd9 38%, #ecefdb 70%, #f1efdb 100%)" }}>
      <div
        className="absolute rounded-full"
        style={{
          right: "11%",
          top: "7%",
          width: "clamp(110px, 14vw, 220px)",
          aspectRatio: "1",
          background: "radial-gradient(circle, #f5e7b7 0%, #f4e5b4 62%, rgba(244,229,180,0.55) 70%, rgba(244,229,180,0) 74%)",
        }}
      />
      <svg className="absolute bottom-0 left-0 h-[30%] min-h-[150px] w-full" viewBox="0 0 1000 300" preserveAspectRatio="none">
        <path d="M 0 52 C 140 30 260 70 400 96 C 520 118 640 104 760 70 C 860 44 940 36 1000 44 V 300 H 0 Z" fill="#dbe7c1" />
        <path d="M 0 140 C 160 112 330 118 480 140 C 620 160 760 150 880 128 C 940 118 980 116 1000 116 V 300 H 0 Z" fill="#c3d9a0" />
        <path d="M 0 210 C 180 190 380 188 560 200 C 740 212 880 196 1000 186 V 300 H 0 Z" fill="#adc98a" />
        <path d="M 0 286 C 220 266 520 262 760 270 C 880 274 960 268 1000 264 V 300 H 0 Z" fill="#86b067" />
      </svg>
    </div>
  );
}

function NameCard({ top, name, known, role, accent, onClick }: { top: number; name: string; known: boolean; role: string; accent?: string; onClick: () => void }) {
  return (
    // Same as clicking the circle, which already carries the label for screen readers.
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      onClick={onClick}
      className="group absolute left-0 flex w-max -translate-x-1/2 flex-col items-center rounded-lg bg-card/92 px-2.5 pb-1 pt-0.5 text-center leading-tight shadow-[0_4px_12px_-10px_rgba(60,50,20,0.6)] transition hover:bg-card"
      style={{ top, maxWidth: ILLU_LABEL_W, boxShadow: accent ? `inset 0 -2.5px 0 ${accent}, 0 4px 12px -10px rgba(60,50,20,0.6)` : undefined }}
    >
      <span className={`line-clamp-2 max-w-full break-words font-display text-[15px] font-semibold ${known ? "text-ink" : "italic text-ink/80"}`}>{name}</span>
      {role && (
        <span className={`max-w-full truncate text-[12px] ${accent ? "font-semibold" : "text-muted"}`} style={accent ? { color: accent } : undefined}>
          {role}
        </span>
      )}
    </button>
  );
}

type CircleProps = { person: Person; size: number; side: IlluSide; strong: boolean; ring: KinColor; deceasedLabel: string; label: string; onClick: () => void };

function Circle({ person, size, side, strong, ring, deceasedLabel, label, onClick }: CircleProps) {
  // The account mark sits on the circle's edge, at the bottom right (45°); the dove at the top right.
  const dot = Math.max(12, Math.round(size * 0.14));
  const dove = Math.max(24, Math.round(size * 0.26));
  const edge = (size / 2) * Math.SQRT1_2;
  const t = circleTone[side];
  // Outer ring in the generation colour, a light gap between it and the circle.
  const ringW = strong ? 5 : 3;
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
    borderWidth: strong ? 6 : 3,
    borderStyle: person.name ? "solid" : "dashed",
    color: t.text,
    fontSize: size * (strong ? 0.3 : 0.3),
    boxShadow: strong ? "0 14px 30px -16px rgba(80,50,20,0.5)" : "0 6px 14px -10px rgba(40,50,20,0.45)",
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
          boxShadow: `inset 0 0 0 ${gap}px rgba(255,253,247,0.95)${strong ? `, 0 0 0 6px color-mix(in srgb, ${ring.border} 25%, transparent)` : ""}`,
          opacity: ring.dashed ? 0.85 : 1,
        }}
      />
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        title={label}
        style={style}
        className="absolute flex items-center justify-center overflow-hidden rounded-full font-display font-semibold transition-[filter,transform] duration-200 hover:scale-[1.04] hover:brightness-[0.98] focus-visible:outline-2 focus-visible:outline-offset-[8px] focus-visible:outline-glow"
      >
        {person.photo ? (
          <img src={person.photo} alt="" className="h-full w-full object-cover" style={{ filter: soft }} draggable={false} />
        ) : (
          <span style={{ filter: soft, opacity: person.deceased ? 0.75 : undefined }}>{initials(person)}</span>
        )}
      </button>
      {person.deceased && (
        <span className="pointer-events-none absolute" style={{ width: dove, height: dove, left: edge - dove / 2, top: -edge - dove / 2 }}>
          <DoveBadge label={deceasedLabel} size={dove} className="left-0 top-0" />
        </span>
      )}
      {person.account && (
        <span
          aria-hidden
          className="pointer-events-none absolute rounded-full border-2 border-white bg-leaf shadow-sm"
          style={{ width: dot, height: dot, left: edge - dot / 2, top: edge - dot / 2 }}
        />
      )}
    </>
  );
}
