"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type { Dictionary } from "@/lib/i18n/types";
import { generationLabel, kinColor, kinName, LEGEND_GENS, LEGEND_KINDS } from "@/lib/kin";
import { Dove, Heart } from "./marks";

type UI = Dictionary["ui"];

// Open or closed, remembered in this browser. Read through useSyncExternalStore: the server renders it closed.
// Until the user chooses, it starts open only on a tall screen, where it does not cover the tree.
const LEGEND_KEY = "familybuiler.legend";
const listeners = new Set<() => void>();
let closed: boolean | null = null;
function readClosed() {
  if (closed !== null) return closed;
  try {
    const saved = localStorage.getItem(LEGEND_KEY);
    return saved ? saved === "closed" : window.innerHeight < 860;
  } catch {
    return true;
  }
}
function subscribeClosed(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function setClosed(value: boolean) {
  closed = value;
  try {
    localStorage.setItem(LEGEND_KEY, value ? "closed" : "open");
  } catch {
    // Private mode: remembered until the page is reloaded.
  }
  listeners.forEach((l) => l());
}

/** What the colours and signs of the full tree mean. */
export function Legend({ ui, rootName, className = "" }: { ui: UI; rootName: string; className?: string }) {
  const isClosed = useSyncExternalStore(subscribeClosed, readClosed, () => true);
  const sides: [string, string][] = [
    ["var(--mom)", ui.filterMom],
    ["var(--dad)", ui.filterDad],
    ["var(--self)", rootName],
  ];
  return (
    <div className={`w-56 rounded-2xl border border-line bg-card/95 text-sm shadow-lg backdrop-blur ${className}`}>
      <button
        type="button"
        onClick={() => setClosed(!isClosed)}
        aria-expanded={!isClosed}
        aria-controls="tree-legend"
        aria-label={isClosed ? ui.legendShow : ui.legendHide}
        title={isClosed ? ui.legendShow : ui.legendHide}
        className="flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2 font-semibold text-forest hover:bg-paper"
      >
        <span className="flex items-center gap-2">
          <Heart size={14} />
          {ui.legend}
        </span>
        <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" className={`transition-transform ${isClosed ? "" : "rotate-180"}`}>
          <path d="M2.5 7.5 6 4l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {!isClosed && (
        <div id="tree-legend" className="max-h-[50dvh] space-y-3 overflow-y-auto px-3.5 pb-3.5 pt-1">
          <Section title={ui.legendSides}>
            {sides.map(([color, label]) => (
              <Row key={label} label={label}>
                <span className="h-4 w-6 rounded border border-line bg-white" style={{ borderLeft: `5px solid ${color}` }} />
              </Row>
            ))}
          </Section>

          <Section title={ui.legendGenerations}>
            {LEGEND_GENS.map((g) => {
              const c = kinColor(g, "blood");
              return (
                <Row key={g} label={generationLabel(ui, g, rootName)}>
                  <span className="h-3.5 w-3.5 rounded-full border-2" style={{ background: c.fill, borderColor: c.border }} />
                </Row>
              );
            })}
          </Section>

          <Section title={ui.legendKinds}>
            {LEGEND_KINDS.map((k) => {
              const c = kinColor(0, k);
              return (
                <Row key={k} label={kinName(ui, k)}>
                  <span
                    className="h-4 w-6 rounded border-2"
                    style={{ background: c.fill, borderColor: c.border, borderStyle: c.dashed ? "dashed" : "solid" }}
                  />
                </Row>
              );
            })}
          </Section>

          <Section title={ui.legendMarks}>
            <Row label={ui.heartTogether}>
              <Heart size={16} />
            </Row>
            <Row label={ui.heartEx}>
              <Heart broken size={16} />
            </Row>
            <Row label={ui.deceased}>
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line bg-[#dfe7f1]">
                <Dove size={15} />
              </span>
            </Row>
          </Section>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{title}</h3>
      <ul className="space-y-1">{children}</ul>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2.5 text-ink">
      <span className="flex w-6 shrink-0 justify-center">{children}</span>
      <span className="min-w-0 truncate">{label}</span>
    </li>
  );
}
