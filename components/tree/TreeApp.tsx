"use client";

import "@xyflow/react/dist/style.css";
import { Background, Controls, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node } from "@xyflow/react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AppHeader } from "@/components/nav/AppHeader";
import type { NavBadges, NavItem } from "@/components/nav/types";
import { canEditRole, canManageRole, type TreeRole } from "@/lib/access";
import { buildFamily, computeRelations, displayName, findPath, personPath } from "@/lib/family";
import { dictionaries, shortLabel } from "@/lib/i18n";
import { generationLabel, kinChip, kinColor, kinMap } from "@/lib/kin";
import { CARD_H, CARD_W, layoutFamily, ROW_H, rowGenerations, type SideFilter } from "@/lib/layout";
import type { Lang, Person } from "@/lib/types";
import { AddDialog, type AddStart } from "./AddDialog";
import { EditDialog } from "./EditDialog";
import { FocusView } from "./FocusView";
import { IllustratedView } from "./IllustratedView";
import { InviteDialog } from "./InviteDialog";
import { edgeTypes } from "./edges";
import { Legend } from "./Legend";
import { nodeTypes, type BandData, type PersonData, type UnionData } from "./nodes";
import { PersonPanel, setPanelFolded } from "./PersonPanel";
import { SearchBox } from "./SearchBox";

type Props = {
  lang: Lang;
  people: Person[];
  rootId: string;
  /** Who the focused view starts on (a linked member: themselves); the root when left out. */
  startId?: string;
  admin: boolean;
  /** What you are to this tree: owner, linked editor or viewer, or a friend of the owner. */
  role: TreeRole;
  /** Badges in the top bar: friend requests and tree invitations. */
  counts: NavBadges;
  /** The signed-in user's name, for the initials on the account menu. */
  viewerName: string;
};

export function TreeApp(props: Props) {
  return (
    <ReactFlowProvider>
      <Tree {...props} />
    </ReactFlowProvider>
  );
}

function Tree({ lang, people, rootId, startId, admin, role, counts, viewerName }: Props) {
  // Owner and editors add and change people; only the owner deletes, invites and manages accounts.
  const editable = canEditRole(role);
  const manage = canManageRole(role);
  const d = dictionaries[lang];
  const ui = d.ui;
  const flow = useReactFlow();
  const family = useMemo(() => buildFamily(people, rootId), [people, rootId]);
  const relations = useMemo(() => computeRelations(family), [family]);
  // Generation and kind of link of everyone, for the colours of the full tree.
  const kin = useMemo(() => kinMap(family), [family]);
  const [filter, setFilter] = useState<SideFilter>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState<AddStart | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [inviting, setInviting] = useState<string | null>(null);
  const [hideStart, setHideStart] = useState(false);
  const view = useStoredView();
  // The illustrated tree and "Vue centrée" both show one person in the middle.
  const centered = view !== "full";
  const [focusWanted, setFocusWanted] = useState(startId ?? rootId);
  // The person in the middle may have been deleted: then back to the root.
  const focusId = family.byId.has(focusWanted) ? focusWanted : rootId;
  const root = family.byId.get(rootId)!;
  const rootName = displayName(root) ?? "";
  const layout = useMemo(() => layoutFamily(family, filter), [family, filter]);
  const path = useMemo(
    () => (selected && selected !== rootId ? findPath(layout.edges, selected, rootId) : null),
    [layout, selected, rootId],
  );
  // The selected person's own parents light up too (with the point where
  // they meet), even when the line to the root goes another way.
  const parentsLit = useMemo(() => {
    const nodes = new Set<string>();
    const edges = new Set<string>();
    if (!selected) return { nodes, edges };
    for (const e of layout.edges) {
      if (e.kind !== "child" || e.target !== selected) continue;
      nodes.add(e.source);
      edges.add(e.id);
      if (!e.source.startsWith("u:")) continue;
      for (const p of layout.edges) {
        if (p.kind === "partner" && p.target === e.source) {
          nodes.add(p.source);
          edges.add(p.id);
        }
      }
    }
    return { nodes, edges };
  }, [layout, selected]);

  const nodes = useMemo<Node[]>(() => {
    const onPath = new Set([...(path?.nodes ?? []), ...parentsLit.nodes]);
    const people: Node<PersonData>[] = layout.people.map((p) => {
      const person = family.byId.get(p.id)!;
      const state: PersonData["state"] =
        p.id === selected ? "selected" : !selected ? "normal" : onPath.has(p.id) || (selected === rootId && p.id === rootId) ? "path" : "dim";
      const k = kin.get(p.id) ?? { gen: 0, kin: "blood" as const };
      const color = kinColor(k.gen, k.kin);
      return {
        id: p.id,
        type: "person",
        position: { x: p.x, y: p.y },
        draggable: false,
        data: {
          label: displayName(person) ?? ui.unknownName,
          // Relations are seen from the owner: for anyone else the root is "Owner", not "Me".
          sub: p.id === rootId && role !== "owner" ? ui.owner : shortLabel(d, relations.get(p.id) ?? [], person.gender),
          side: person.side,
          photo: person.photo,
          initial: person.name,
          placeholder: !person.name,
          root: p.id === rootId,
          account: person.account ? ui.hasAccount : undefined,
          state,
          fill: color.fill,
          border: color.border,
          accent: color.accent,
          dashed: color.dashed,
          chip: kinChip(ui, k.kin),
          deceased: person.deceased ? ui.deceased : undefined,
        },
      };
    });
    const unions: Node<UnionData>[] = layout.unions.map((u) => ({
      id: u.id,
      type: "union",
      position: { x: u.x - 2, y: u.y },
      draggable: false,
      selectable: false,
      data: { ex: u.ex, label: u.ex ? ui.heartEx : ui.heartTogether, dim: !!selected && !onPath.has(u.id) },
    }));
    // A faint band behind every generation, wide enough for the whole tree.
    const bands: Node<BandData>[] = [];
    if (layout.people.length) {
      const labelWidth = 240;
      const minX = Math.min(...layout.people.map((p) => p.x)) - labelWidth;
      const maxX = Math.max(...layout.people.map((p) => p.x)) + CARD_W + 60;
      for (const row of rowGenerations(layout.people, (id) => kin.get(id)?.gen)) {
        const c = kinColor(row.gen, "blood");
        const width = maxX - minX;
        bands.push({
          id: `band:${row.y}`,
          type: "band",
          position: { x: minX, y: row.y + CARD_H / 2 - (ROW_H - 12) / 2 },
          draggable: false,
          selectable: false,
          focusable: false,
          zIndex: -1,
          // Clicks and drags go through to the background (pan, close the person).
          style: { pointerEvents: "none" },
          data: {
            label: generationLabel(ui, row.gen, displayName(family.byId.get(rootId)!) ?? ""),
            width,
            height: ROW_H - 12,
            fill: `color-mix(in srgb, ${c.fill} 50%, transparent)`,
            accent: c.accent,
            labelWidth,
          },
        });
      }
    }
    return [...bands, ...people, ...unions];
  }, [layout, family, relations, kin, selected, path, parentsLit, rootId, d, ui, role]);

  const edges = useMemo<Edge[]>(() => {
    const lit = new Set([...(path?.edges ?? []), ...parentsLit.edges]);
    const exUnion = new Set(layout.unions.filter((u) => u.ex).map((u) => u.id));
    return layout.edges.map((e) => {
      const on = lit.has(e.id);
      const ex = e.kind === "partner" && exUnion.has(e.target);
      // Lines to children in the colour of the child's generation; partners in a quiet tone.
      const stroke =
        e.kind === "child" ? kinColor(kin.get(e.target)?.gen ?? 0, "blood").border : ex ? "#b9a7ad" : "#a7b09c";
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: "b",
        targetHandle: "t",
        type: e.kind,
        selectable: false,
        focusable: false,
        zIndex: on ? 10 : 0,
        data: { ex },
        style: {
          stroke: on ? "var(--glow)" : stroke,
          strokeWidth: on ? 4 : 2,
          strokeDasharray: ex ? "6 5" : undefined,
          opacity: selected && !on ? 0.3 : 1,
          transition: "opacity 300ms, stroke 300ms",
        },
      };
    });
  }, [layout, path, parentsLit, selected, kin]);

  // Show the selected person and the whole line to Danick.
  const focus = useCallback(
    (id: string) => {
      const ids = new Set([id, ...(path?.nodes ?? [])].filter((n) => !n.startsWith("u:")));
      const shown = layout.people.filter((p) => ids.has(p.id));
      if (!shown.length) return;
      if (shown.length === 1) {
        const p = shown[0];
        flow.setCenter(p.x + CARD_W / 2, p.y + CARD_H / 2, { zoom: 0.9, duration: 600 });
        return;
      }
      const wide = window.innerWidth >= 640;
      flow.fitView({
        nodes: shown.map((p) => ({ id: p.id })),
        duration: 600,
        maxZoom: 0.9,
        minZoom: 0.2,
        // On a wide screen the person column sits next to the tree, not over it.
        padding: wide ? { top: 0.15, bottom: 0.15, left: 0.1, right: 0.1 } : { top: 0.1, bottom: "60%", left: 0.08, right: 0.08 },
      });
    },
    [layout, flow, path],
  );

  const select = useCallback(
    (id: string) => {
      const person = family.byId.get(id);
      if (!person) return;
      // Picked from search while that side is hidden: show everyone.
      if (filter !== "all" && person.side !== "self" && person.side !== filter && !layout.people.some((p) => p.id === id)) {
        setFilter("all");
      }
      setFocusWanted(id);
      if (centered) {
        setSelected((open) => (open ? id : null));
        return;
      }
      setSelected(id);
    },
    [family, filter, layout, centered],
  );

  // Move the view to the selected person once they are on screen.
  useEffect(() => {
    if (selected && view === "full") requestAnimationFrame(() => focus(selected));
  }, [selected, focus, view]);

  // Start around Danick, at a zoom that still lets you read the names.
  const centerView = useCallback(() => {
    const root = layout.people.find((p) => p.id === rootId);
    if (!root) return;
    const zoom = Math.min(0.85, Math.max(0.4, window.innerWidth / 1900));
    const midY = Math.max(...layout.people.map((p) => p.y)) / 2 + CARD_H / 2;
    flow.setCenter(root.x + CARD_W / 2, midY, { zoom, duration: 400 });
  }, [layout, rootId, flow]);

  // New filter: back to the start view.
  const firstFilter = useRef(true);
  useEffect(() => {
    if (firstFilter.current) {
      firstFilter.current = false;
      return;
    }
    centerView();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the filter changes
  }, [filter]);

  // Who the column on the right shows.
  const panelId = view === "full" && selected ? selected : focusId;

  const filters: [SideFilter, string][] = [
    ["all", ui.filterAll],
    ["mom", ui.filterMom],
    ["dad", ui.filterDad],
  ];

  return (
    <div className="flex h-dvh flex-col">
      <AppHeader
        lang={lang}
        active={navItemFor(role)}
        counts={counts}
        admin={admin}
        viewerName={viewerName}
        search={<SearchBox lang={lang} people={family.people} onPick={select} />}
      />

      <div className="relative flex min-h-0 flex-1">
      <div className="relative min-w-0 flex-1 overflow-hidden">
        {view === "illustrated" ? (
          <IllustratedView
            lang={lang}
            family={family}
            relations={relations}
            focusId={focusId}
            editable={editable}
            ownTree={role === "owner"}
            onFocus={select}
            onOpen={() => {
              setSelected(focusId);
              setPanelFolded(false);
            }}
            onAdd={(kind) => setAdding({ kind, targetId: focusId })}
          />
        ) : view === "focus" ? (
          <FocusView
            lang={lang}
            family={family}
            relations={relations}
            focusId={focusId}
            editable={editable}
            ownTree={role === "owner"}
            onFocus={select}
            onOpen={() => {
              setSelected(focusId);
              setPanelFolded(false);
            }}
            onAdd={(kind) => setAdding({ kind, targetId: focusId })}
          />
        ) : (
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodeClick={(_, node) => {
            if (node.type !== "person") return;
            setSelected(node.id);
            setFocusWanted(node.id);
          }}
          onPaneClick={() => setSelected(null)}
          onInit={() => setTimeout(centerView, 0)}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          minZoom={0.1}
          maxZoom={2}
        >
          <Background gap={28} size={1} color="var(--line)" />
          <Controls showInteractive={false} position="bottom-left" />
        </ReactFlow>
        )}

        {/* Full tree: what the colours and signs mean, just above the zoom buttons. */}
        {view === "full" && <Legend ui={ui} rootName={rootName} className="absolute bottom-28 left-3 z-10" />}

        <Toolbar
          ui={ui}
          view={view}
          onView={(v) => {
            setStoredView(v);
            setSelected(null);
          }}
          filters={view === "full" ? { value: filter, options: filters, onChange: setFilter } : null}
          onAddPerson={editable ? () => setAdding({}) : undefined}
          addLabel={ui.addMember}
          rights={role === "owner" ? null : role === "editor" ? ui.canEditBadge : ui.readOnly}
          path={centered ? personPath(family, rootId, focusId).map((id) => ({ id, name: displayName(family.byId.get(id)!) ?? ui.unknownName })) : null}
          onPick={select}
          backLabel={ui.backTo(rootName)}
          onBack={() => {
            if (centered) {
              setFocusWanted(rootId);
              setSelected(null);
            } else setSelected(rootId);
          }}
        />

        {manage && !hideStart && root.parents.length < 2 && (
          <div className="absolute bottom-4 left-1/2 z-10 w-[min(92vw,26rem)] -translate-x-1/2 rounded-3xl border border-line bg-card p-5 shadow-xl">
            <button type="button" onClick={() => setHideStart(true)} aria-label={ui.close} className="absolute right-3 top-3 rounded-full p-1.5 text-muted hover:bg-paper">
              ✕
            </button>
            <p className="font-display text-xl">{ui.startParents}</p>
            <p className="mt-1 text-sm text-muted">{ui.startParentsBody}</p>
            <div className="mt-4 flex gap-2">
              {!root.parents.some((id) => family.byId.get(id)?.gender === "f") && (
                <button type="button" onClick={() => setAdding({ kind: "parent", gender: "f" })} className="flex-1 rounded-xl border border-mom bg-mom-soft px-3 py-2.5 text-sm font-semibold text-mom hover:brightness-95">
                  + {ui.addMother}
                </button>
              )}
              {!root.parents.some((id) => family.byId.get(id)?.gender === "m") && (
                <button type="button" onClick={() => setAdding({ kind: "parent", gender: "m" })} className="flex-1 rounded-xl border border-dad bg-dad-soft px-3 py-2.5 text-sm font-semibold text-dad hover:brightness-95">
                  + {ui.addFather}
                </button>
              )}
            </div>
          </div>
        )}

      </div>

        {/* Wide screens: always the person in the middle (full tree: the clicked one). Phone: a sheet while one is open. */}
        <PersonPanel
          lang={lang}
          family={family}
          relations={relations}
          id={panelId}
          ownTree={role === "owner"}
          sheetOpen={selected !== null}
          onPick={select}
          onClose={() => setSelected(null)}
          onEdit={editable ? () => setEditing(panelId) : undefined}
          onAdd={editable ? (kind) => setAdding({ kind, targetId: panelId }) : undefined}
          manage={manage}
          onInvite={manage ? () => setInviting(panelId) : undefined}
        />
      </div>

      {adding && (
        <AddDialog
          lang={lang}
          family={family}
          relations={relations}
          start={adding}
          onClose={() => setAdding(null)}
          onAdded={(id) => {
            setAdding(null);
            // In the focus view the new person appears around the middle one.
            if (view === "full") setSelected(id);
          }}
        />
      )}
      {editing && family.byId.get(editing) && (
        <EditDialog
          key={editing}
          lang={lang}
          family={family}
          person={family.byId.get(editing)!}
          manage={manage}
          onClose={() => setEditing(null)}
          onDeleted={() => {
            setEditing(null);
            setSelected(null);
          }}
        />
      )}
      {inviting && family.byId.get(inviting) && (
        <InviteDialog
          key={inviting}
          lang={lang}
          personId={inviting}
          personName={displayName(family.byId.get(inviting)!) ?? ui.unknownName}
          ownerName={root.account?.fullName ?? rootName}
          onClose={() => setInviting(null)}
        />
      )}
    </div>
  );
}

type UI = (typeof dictionaries)["fr"]["ui"];

type View = "illustrated" | "focus" | "full";

// Which view you used last, remembered in this browser (the server renders the illustrated tree).
const VIEW_KEY = "familybuiler.view";
const VIEWS: View[] = ["illustrated", "focus", "full"];
const viewListeners = new Set<() => void>();
let storedView: View | null = null;
function readView(): View {
  if (storedView) return storedView;
  try {
    const v = localStorage.getItem(VIEW_KEY) as View | null;
    return v && VIEWS.includes(v) ? v : "illustrated";
  } catch {
    return "illustrated";
  }
}
function subscribeView(cb: () => void) {
  viewListeners.add(cb);
  return () => {
    viewListeners.delete(cb);
  };
}
function setStoredView(v: View) {
  storedView = v;
  try {
    localStorage.setItem(VIEW_KEY, v);
  } catch {
    // Private mode: remembered until the page is reloaded.
  }
  viewListeners.forEach((l) => l());
}
function useStoredView() {
  return useSyncExternalStore(subscribeView, readView, (): View => "illustrated");
}

/** Your own tree is "My tree"; someone else's is under "Shared trees" (members) or "Friends". */
function navItemFor(role: TreeRole): NavItem {
  if (role === "owner") return "tree";
  return role === "friend" ? "friends" : "shared";
}

type ToolbarProps = {
  ui: UI;
  view: View;
  onView: (v: View) => void;
  /** Full tree only: whole family / mother's side / father's side. */
  filters: { value: SideFilter; options: [SideFilter, string][]; onChange: (v: SideFilter) => void } | null;
  /** Owner and editors: add someone to the tree. */
  onAddPerson?: () => void;
  addLabel: string;
  /** Someone else's tree: "Lecture seule" / "Tu peux modifier". */
  rights: string | null;
  path: { id: string; name: string }[] | null;
  onPick: (id: string) => void;
  backLabel: string;
  onBack: () => void;
};

/** Switch between views, the path from the root, and "back to …" (see docs/style2.png). */
function Toolbar({ ui, view, onView, filters, onAddPerson, addLabel, rights, path, onPick, backLabel, onBack }: ToolbarProps) {
  const pill = "rounded-full border border-line bg-card shadow-sm";
  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start gap-2">
      <div role="group" className={`pointer-events-auto flex p-0.5 text-sm ${pill}`}>
        {([
          ["illustrated", ui.viewIllustrated, <LeafIcon key="i" />],
          ["focus", ui.viewFocus, <FocusIcon key="i" />],
          ["full", ui.viewFull, <TreeIcon key="i" />],
        ] as const).map(([v, label, icon]) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => onView(v)}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold transition ${view === v ? "bg-forest text-cream" : "text-muted hover:text-forest"}`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>
      {path && (
        <nav aria-label={ui.pathLabel} className={`pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto px-3 py-1.5 text-sm ${pill}`}>
          <PathIcon />
          {path.map((p, i) => {
            const last = i === path.length - 1;
            return (
              <span key={p.id} className="flex shrink-0 items-center gap-1">
                {i > 0 && <span aria-hidden className="text-ink">→</span>}
                <button
                  type="button"
                  onClick={() => onPick(p.id)}
                  aria-current={last ? "page" : undefined}
                  className={last ? "border-b-2 border-peach font-semibold text-forest" : "text-muted hover:text-forest"}
                >
                  {p.name}
                </button>
              </span>
            );
          })}
        </nav>
      )}
      {filters && (
        <div role="group" className={`pointer-events-auto flex max-w-full gap-0.5 overflow-x-auto p-0.5 text-sm ${pill}`}>
          {filters.options.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filters.value === value}
              onClick={() => filters.onChange(value)}
              className={`shrink-0 rounded-full px-3 py-1.5 font-medium transition ${filters.value === value ? "bg-leaf-light/70 font-semibold text-forest" : "text-muted hover:text-forest"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="pointer-events-auto ml-auto flex flex-wrap items-center justify-end gap-2">
        {rights && <span className="rounded-full border border-leaf/40 bg-leaf-soft px-3 py-1.5 text-sm font-semibold text-forest shadow-sm">{rights}</span>}
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-sm font-semibold text-forest shadow-sm hover:bg-paper"
        >
          <HomeIcon />
          {backLabel}
        </button>
        {onAddPerson && (
          <button
            type="button"
            onClick={onAddPerson}
            className="flex items-center gap-1.5 rounded-full bg-peach px-3.5 py-1.5 text-sm font-semibold text-forest shadow-sm hover:brightness-105"
          >
            <span aria-hidden className="text-base leading-none">+</span>
            {addLabel}
          </button>
        )}
      </div>
    </div>
  );
}

const icon = { width: 14, height: 14, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const LeafIcon = () => (
  <svg {...icon}>
    <path d="M8 14.5V7.5M8 9.5 5 7M8 8l2.6-2.2" />
    <path d="M8 1.5c3 0 5 2.2 5 4.8 0 2.4-2.2 3.7-5 3.7S3 8.7 3 6.3C3 3.7 5 1.5 8 1.5Z" />
  </svg>
);
const FocusIcon = () => (
  <svg {...icon}>
    <path d="M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3" />
    <circle cx="8" cy="8" r="2.2" />
  </svg>
);
const TreeIcon = () => (
  <svg {...icon}>
    <rect x="6" y="1.5" width="4" height="3" rx="0.8" />
    <rect x="1.5" y="11.5" width="4" height="3" rx="0.8" />
    <rect x="10.5" y="11.5" width="4" height="3" rx="0.8" />
    <path d="M8 4.5v3M3.5 11.5V8h9v3.5" />
  </svg>
);
const PathIcon = () => (
  <svg {...icon} className="mr-1 shrink-0 text-glow">
    <path d="M4 2v4a2 2 0 0 0 2 2h4a2 2 0 0 1 2 2v4M2 4l2-2 2 2M10 12l2 2 2-2" />
  </svg>
);
const HomeIcon = () => (
  <svg {...icon}>
    <path d="M2.5 7.5 8 3l5.5 4.5M4 6.5V13h3V9.5h2V13h3V6.5" />
  </svg>
);
