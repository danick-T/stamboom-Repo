"use client";

import "@xyflow/react/dist/style.css";
import { Background, Controls, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node } from "@xyflow/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogoutButton } from "@/components/auth/forms";
import { Wordmark } from "@/components/brand/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { canEditRole, canManageRole, type TreeRole } from "@/lib/access";
import { buildFamily, computeRelations, displayName, findPath, personPath } from "@/lib/family";
import { dictionaries, shortLabel } from "@/lib/i18n";
import { CARD_H, CARD_W, layoutFamily, type SideFilter } from "@/lib/layout";
import type { Lang, Person } from "@/lib/types";
import { AddDialog, type AddStart } from "./AddDialog";
import { EditDialog } from "./EditDialog";
import { FocusView } from "./FocusView";
import { InviteDialog } from "./InviteDialog";
import { edgeTypes } from "./edges";
import { nodeTypes, type PersonData } from "./nodes";
import { PersonPanel } from "./PersonPanel";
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
  /** Open friend requests, for the badge. */
  requests: number;
};

export function TreeApp(props: Props) {
  return (
    <ReactFlowProvider>
      <Tree {...props} />
    </ReactFlowProvider>
  );
}

function Tree({ lang, people, rootId, startId, admin, role, requests }: Props) {
  // Owner and editors add and change people; only the owner deletes, invites and manages accounts.
  const editable = canEditRole(role);
  const manage = canManageRole(role);
  const d = dictionaries[lang];
  const ui = d.ui;
  const flow = useReactFlow();
  const family = useMemo(() => buildFamily(people, rootId), [people, rootId]);
  const relations = useMemo(() => computeRelations(family), [family]);
  const [filter, setFilter] = useState<SideFilter>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState<AddStart | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [inviting, setInviting] = useState<string | null>(null);
  const [hideStart, setHideStart] = useState(false);
  const [view, setView] = useState<"focus" | "full">("focus");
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

  const nodes = useMemo<Node[]>(() => {
    const onPath = new Set(path?.nodes ?? []);
    const people: Node<PersonData>[] = layout.people.map((p) => {
      const person = family.byId.get(p.id)!;
      const state: PersonData["state"] =
        p.id === selected ? "selected" : !selected ? "normal" : onPath.has(p.id) || (selected === rootId && p.id === rootId) ? "path" : "dim";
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
        },
      };
    });
    const unions: Node[] = layout.unions.map((u) => ({
      id: u.id,
      type: "union",
      position: { x: u.x - 2, y: u.y },
      draggable: false,
      selectable: false,
      data: {},
    }));
    return [...people, ...unions];
  }, [layout, family, relations, selected, path, rootId, d, ui.unknownName, ui.hasAccount, ui.owner, role]);

  const edges = useMemo<Edge[]>(() => {
    const lit = new Set(path?.edges ?? []);
    return layout.edges.map((e) => {
      const on = lit.has(e.id);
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
        style: {
          stroke: on ? "var(--glow)" : "var(--line)",
          strokeWidth: on ? 4 : 2,
          opacity: selected && !on ? 0.35 : 1,
          transition: "opacity 300ms, stroke 300ms",
        },
      };
    });
  }, [layout, path, selected]);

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
        padding: wide ? { top: 0.15, bottom: 0.15, left: 0.1, right: "360px" } : { top: 0.1, bottom: "60%", left: 0.08, right: 0.08 },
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
      if (view === "focus") {
        setSelected((open) => (open ? id : null));
        return;
      }
      setSelected(id);
    },
    [family, filter, layout, view],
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

  const filters: [SideFilter, string][] = [
    ["all", ui.filterAll],
    ["mom", ui.filterMom],
    ["dad", ui.filterDad],
  ];

  return (
    <div className="flex h-dvh flex-col">
      <header className="z-20 flex flex-wrap items-center gap-x-4 gap-y-2 bg-forest px-3 py-2.5 text-cream shadow-[0_6px_20px_-12px_rgba(15,69,55,0.8)] sm:px-5">
        <Link href="/" className="mr-auto min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-peach">
          <Wordmark
            size={38}
            sub={
              <>
                {ui.treeOf(rootName)}
                {role !== "owner" && (
                  <span className="ml-2 rounded-full bg-leaf-light px-2 py-0.5 text-[11px] font-semibold text-forest">
                    {role === "editor" ? ui.canEditBadge : ui.readOnly}
                  </span>
                )}
              </>
            }
          />
        </Link>
        <div className="order-last flex w-full flex-wrap items-center gap-2 md:order-none md:w-auto">
          <SearchBox lang={lang} people={family.people} onPick={select} />
          {editable && (
            <button type="button" onClick={() => setAdding({})} className="rounded-xl bg-peach px-3 py-2 text-sm font-semibold text-forest shadow-sm hover:brightness-105">
              + {ui.addMember}
            </button>
          )}
          {view === "full" && (
          <div role="group" className="flex overflow-hidden rounded-xl border border-white/15 bg-white/5 text-sm">
            {filters.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={`px-3 py-2 transition ${filter === value ? "bg-leaf-light font-semibold text-forest" : "text-cream/85 hover:bg-white/10"}`}
              >
                {label}
              </button>
            ))}
          </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <LangSwitch lang={lang} label={ui.language} tone="dark" />
          {role !== "owner" && !admin && (
            <Link href="/" className="text-sm text-cream/85 underline-offset-2 hover:text-cream hover:underline">
              {ui.myTree}
            </Link>
          )}
          <Link href="/friends" className="relative text-sm text-cream/85 underline-offset-2 hover:text-cream hover:underline">
            {ui.friends}
            {requests > 0 && (
              <span className="ml-1 rounded-full bg-peach px-1.5 py-0.5 text-[11px] font-semibold text-forest">{requests}</span>
            )}
          </Link>
          {admin && (
            <Link href="/admin" className="text-sm text-cream/85 underline-offset-2 hover:text-cream hover:underline">
              {ui.admin}
            </Link>
          )}
          <Link href="/profile" className="text-sm text-cream/85 underline-offset-2 hover:text-cream hover:underline">
            {ui.profileLink}
          </Link>
          <LogoutButton label={ui.logout} className="text-sm text-cream/85 underline-offset-2 hover:text-cream hover:underline" />
        </div>
      </header>

      <div className="relative flex-1 overflow-hidden">
        {view === "focus" ? (
          <FocusView
            lang={lang}
            family={family}
            relations={relations}
            focusId={focusId}
            editable={editable}
            ownTree={role === "owner"}
            onFocus={select}
            onOpen={() => setSelected(focusId)}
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

        <Toolbar
          ui={ui}
          view={view}
          onView={(v) => {
            setView(v);
            setSelected(null);
          }}
          path={view === "focus" ? personPath(family, rootId, focusId).map((id) => ({ id, name: displayName(family.byId.get(id)!) ?? ui.unknownName })) : null}
          onPick={select}
          backLabel={ui.backTo(rootName)}
          onBack={() => {
            if (view === "focus") {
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

        {selected && (
          <PersonPanel
            lang={lang}
            family={family}
            relations={relations}
            id={selected}
            onPick={select}
            onClose={() => setSelected(null)}
            onEdit={editable ? () => setEditing(selected) : undefined}
            onAdd={editable ? (kind) => setAdding({ kind, targetId: selected }) : undefined}
            manage={manage}
            onInvite={manage ? () => setInviting(selected) : undefined}
          />
        )}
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

type ToolbarProps = {
  ui: (typeof dictionaries)["fr"]["ui"];
  view: "focus" | "full";
  onView: (v: "focus" | "full") => void;
  path: { id: string; name: string }[] | null;
  onPick: (id: string) => void;
  backLabel: string;
  onBack: () => void;
};

/** Switch between views, the path from the root, and "back to …" (see docs/style2.png). */
function Toolbar({ ui, view, onView, path, onPick, backLabel, onBack }: ToolbarProps) {
  const pill = "rounded-full border border-line bg-card shadow-sm";
  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start gap-2">
      <div role="group" className={`pointer-events-auto flex p-0.5 text-sm ${pill}`}>
        {([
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
      <button
        type="button"
        onClick={onBack}
        className="pointer-events-auto ml-auto flex items-center gap-1.5 rounded-full border border-peach/60 bg-peach-soft px-3.5 py-1.5 text-sm font-semibold text-forest shadow-sm hover:brightness-[0.98]"
      >
        <HomeIcon />
        {backLabel}
      </button>
    </div>
  );
}

const icon = { width: 14, height: 14, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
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
