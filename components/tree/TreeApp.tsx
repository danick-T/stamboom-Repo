"use client";

import "@xyflow/react/dist/style.css";
import { Background, Controls, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node } from "@xyflow/react";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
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
  /** Open friend requests, for the badge. */
  requests: number;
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

function Tree({ lang, people, rootId, startId, admin, role, requests, viewerName }: Props) {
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

  // Who the column on the right shows.
  const panelId = view === "full" && selected ? selected : focusId;

  const filters: [SideFilter, string][] = [
    ["all", ui.filterAll],
    ["mom", ui.filterMom],
    ["dad", ui.filterDad],
  ];

  return (
    <div className="flex h-dvh flex-col">
      <header className="relative z-30 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-card px-3 py-2 sm:px-4">
        <div className="mr-auto flex min-w-0 items-center gap-2.5 md:mr-0">
          <Link href="/" className="min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-glow">
            <Wordmark size={30} tone="light" />
          </Link>
          {role !== "owner" && (
            <span className="shrink-0 rounded-full bg-leaf-soft px-2.5 py-0.5 text-[11px] font-semibold text-forest">
              {role === "editor" ? ui.canEditBadge : ui.readOnly}
            </span>
          )}
        </div>
        <div className="order-last flex w-full min-w-0 items-center gap-2 md:order-none md:mx-auto md:w-auto">
          <SearchBox lang={lang} people={family.people} onPick={select} />
          {view === "full" && (
            <div role="group" className="flex shrink-0 gap-1.5 overflow-x-auto">
              {filters.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-[13px] font-medium transition ${filter === value ? "border-forest bg-forest text-cream" : "border-line bg-card text-ink hover:bg-paper"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <LangSwitch lang={lang} label={ui.language} />
          <Link href="/friends" className="hidden items-center rounded-full border border-line bg-card px-3 py-1 text-[13px] font-medium text-ink hover:bg-paper sm:flex">
            {ui.friends}
            {requests > 0 && <span className="ml-1.5 rounded-full bg-peach px-1.5 text-[11px] font-semibold text-forest">{requests}</span>}
          </Link>
          {editable && (
            <button type="button" onClick={() => setAdding({})} className="flex items-center gap-1 rounded-full bg-peach px-3 py-1 text-[13px] font-semibold text-forest shadow-sm hover:brightness-105">
              <span aria-hidden className="text-base leading-none">+</span>
              <span className="hidden lg:inline">{ui.addMember}</span>
              <span className="sr-only lg:hidden">{ui.addMember}</span>
            </button>
          )}
          <AccountMenu ui={ui} name={viewerName} requests={requests} myTree={role !== "owner" && !admin} admin={admin} />
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
      <div className="relative min-w-0 flex-1 overflow-hidden">
        {view === "focus" ? (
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

/** Initials button with profile, my tree, admin and log out: keeps the bar to one row. */
function AccountMenu({ ui, name, requests, myTree, admin }: { ui: UI; name: string; requests: number; myTree: boolean; admin: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof globalThis.Node && box.current?.contains(e.target))) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const letters =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?";
  const item = "flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-paper";

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={ui.accountMenu}
        title={name}
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-8 w-8 items-center justify-center rounded-full bg-forest font-display text-[13px] font-semibold text-cream hover:bg-forest-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow"
      >
        {letters}
        {requests > 0 && <span aria-hidden className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-peach sm:hidden" />}
      </button>
      {open && (
        <div id={menuId} className="absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-line bg-card p-1.5 shadow-lg">
          <p className="truncate px-3 pb-1.5 pt-1 text-xs text-muted">{name}</p>
          <Link href="/friends" className={`${item} sm:hidden`}>
            {ui.friends}
            {requests > 0 && <span className="ml-auto rounded-full bg-peach px-1.5 text-[11px] font-semibold text-forest">{requests}</span>}
          </Link>
          {myTree && (
            <Link href="/" className={item}>
              {ui.myTree}
            </Link>
          )}
          <Link href="/profile" className={item}>
            {ui.profileLink}
          </Link>
          {admin && (
            <Link href="/admin" className={item}>
              {ui.admin}
            </Link>
          )}
          <div className="my-1 border-t border-line" />
          <LogoutButton label={ui.logout} className={`${item} text-mom`} />
        </div>
      )}
    </div>
  );
}

type ToolbarProps = {
  ui: UI;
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
