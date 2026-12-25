"use client";

import "@xyflow/react/dist/style.css";
import { Background, Controls, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node } from "@xyflow/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogoutButton } from "@/components/auth/forms";
import { LangSwitch } from "@/components/LangSwitch";
import { buildFamily, computeRelations, displayName, findPath } from "@/lib/family";
import { dictionaries, shortLabel } from "@/lib/i18n";
import { CARD_H, CARD_W, layoutFamily, type SideFilter } from "@/lib/layout";
import type { Lang, Person } from "@/lib/types";
import { AddDialog, type AddStart } from "./AddDialog";
import { EditDialog } from "./EditDialog";
import { edgeTypes } from "./edges";
import { nodeTypes, type PersonData } from "./nodes";
import { PersonPanel } from "./PersonPanel";
import { SearchBox } from "./SearchBox";

type Props = {
  lang: Lang;
  people: Person[];
  rootId: string;
  admin: boolean;
  /** Your own tree: you can add and change people. */
  editable: boolean;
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

function Tree({ lang, people, rootId, admin, editable, requests }: Props) {
  const d = dictionaries[lang];
  const ui = d.ui;
  const flow = useReactFlow();
  const family = useMemo(() => buildFamily(people, rootId), [people, rootId]);
  const relations = useMemo(() => computeRelations(family), [family]);
  const [filter, setFilter] = useState<SideFilter>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState<AddStart | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [hideStart, setHideStart] = useState(false);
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
          sub: shortLabel(d, relations.get(p.id) ?? [], person.gender),
          side: person.side,
          photo: person.photo,
          initial: person.name,
          placeholder: !person.name,
          root: p.id === rootId,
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
  }, [layout, family, relations, selected, path, rootId, d, ui.unknownName]);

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
      setSelected(id);
    },
    [family, filter, layout],
  );

  // Move the view to the selected person once they are on screen.
  useEffect(() => {
    if (selected) requestAnimationFrame(() => focus(selected));
  }, [selected, focus]);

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
      <header className="z-20 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-paper/95 px-3 py-2 backdrop-blur sm:px-5">
        <div className="mr-auto min-w-0">
          <p className="truncate font-display text-xl leading-tight sm:text-2xl">{ui.appName}</p>
          <p className="truncate text-xs text-muted">
            {ui.treeOf(rootName)}
            {!editable && <span className="ml-2 rounded-full bg-line/60 px-2 py-0.5 text-[11px] text-ink">{ui.readOnly}</span>}
          </p>
        </div>
        <div className="order-last flex w-full flex-wrap items-center gap-2 md:order-none md:w-auto">
          <SearchBox lang={lang} people={family.people} onPick={select} />
          {editable && (
            <button type="button" onClick={() => setAdding({})} className="rounded-xl bg-ink px-3 py-2 text-sm font-semibold text-paper hover:bg-ink/90">
              + {ui.addMember}
            </button>
          )}
          <div role="group" className="flex overflow-hidden rounded-xl border border-line bg-card text-sm">
            {filters.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={`px-3 py-2 transition ${filter === value ? "bg-ink text-paper" : "hover:bg-paper"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <LangSwitch lang={lang} label={ui.language} />
          {!editable && !admin && (
            <Link href="/" className="text-sm text-muted underline-offset-2 hover:underline">
              {ui.myTree}
            </Link>
          )}
          <Link href="/friends" className="relative text-sm text-muted underline-offset-2 hover:underline">
            {ui.friends}
            {requests > 0 && (
              <span className="ml-1 rounded-full bg-mom px-1.5 py-0.5 text-[11px] font-semibold text-white">{requests}</span>
            )}
          </Link>
          {admin && (
            <Link href="/admin" className="text-sm text-muted underline-offset-2 hover:underline">
              {ui.admin}
            </Link>
          )}
          <LogoutButton label={ui.logout} className="text-sm text-muted underline-offset-2 hover:underline" />
        </div>
      </header>

      <div className="relative flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodeClick={(_, node) => node.type === "person" && setSelected(node.id)}
          onPaneClick={() => setSelected(null)}
          onInit={() => setTimeout(centerView, 0)}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          minZoom={0.1}
          maxZoom={2}
        >
          <Background gap={28} size={1} color="var(--line)" />
          <Controls showInteractive={false} position="top-left" />
        </ReactFlow>

        <button
          type="button"
          onClick={() => {
            setSelected(rootId);
          }}
          className="absolute right-3 top-3 z-10 rounded-xl border border-line bg-card px-3 py-2 text-sm font-medium shadow-sm hover:bg-paper"
        >
          {ui.centerOn(rootName)}
        </button>

        {editable && !hideStart && root.parents.length < 2 && (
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
            setSelected(id);
          }}
        />
      )}
      {editing && family.byId.get(editing) && (
        <EditDialog
          key={editing}
          lang={lang}
          family={family}
          person={family.byId.get(editing)!}
          onClose={() => setEditing(null)}
          onDeleted={() => {
            setEditing(null);
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}
