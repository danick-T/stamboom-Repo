"use client";

/* eslint-disable @next/next/no-img-element -- private photos come from our own /api/photo, not from the image optimizer */
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { SearchIcon } from "@/components/nav/icons";
import { AccountDot } from "@/components/tree/Avatar";
import { DECEASED_FILTER, Dove } from "@/components/tree/marks";
import { buildFamily, computeRelations, displayName, initials } from "@/lib/family";
import { dictionaries, shortLabel } from "@/lib/i18n";
import { kinColor, kinMap } from "@/lib/kin";
import type { Lang, Person, RelationKey, Side } from "@/lib/types";

type Filter = "all" | "mom" | "dad";

/** Closest first: the owner, parents, siblings, grandparents, aunts/uncles, cousins, then the rest. */
const RANK: RelationKey[] = ["self", "parent", "sibling", "stepsibling", "grandparent", "auntUncle", "cousin", "stepparent", "cousinPartner", "cousinChild", "godparent", "relative"];

/** Same colours as the circles in the focus view. */
const tone: Record<Side, { bg: string; border: string; text: string }> = {
  mom: { bg: "var(--mom-soft)", border: "var(--mom)", text: "color-mix(in srgb, var(--mom) 72%, black)" },
  dad: { bg: "var(--dad-soft)", border: "var(--dad)", text: "color-mix(in srgb, var(--dad) 72%, black)" },
  self: { bg: "var(--self-soft)", border: "var(--self)", text: "color-mix(in srgb, var(--self) 60%, black)" },
};

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Everyone in my tree as a list, with a search and mom's / dad's side filters. */
export function FamilyList({ lang, people, rootId }: { lang: Lang; people: Person[]; rootId: string }) {
  const d = dictionaries[lang];
  const ui = d.ui;
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const searchId = useId();

  // Everyone with their relation label, sorted by closeness, then by name.
  const rows = useMemo(() => {
    const family = buildFamily(people, rootId);
    const relations = computeRelations(family);
    const kin = kinMap(family);
    const collator = new Intl.Collator(lang, { sensitivity: "base" });
    return family.people
      .map((p) => {
        const rels = relations.get(p.id) ?? [];
        // The computed relation is always the last one (hand-added roles come first).
        const base = rels[rels.length - 1]?.key ?? "relative";
        const name = displayName(p);
        const k = kin.get(p.id);
        return {
          person: p,
          name,
          // Same generation colour as the circles in the trees.
          color: k ? kinColor(k.gen, k.kin) : kinColor(0, "step"),
          label: shortLabel(d, rels, p.gender),
          rank: RANK.indexOf(base),
          text: fold([name, p.nickname, p.realName].filter(Boolean).join(" ")),
        };
      })
      .sort((a, b) => a.rank - b.rank || (a.name === null ? 1 : 0) - (b.name === null ? 1 : 0) || collator.compare(a.name ?? "", b.name ?? ""));
  }, [people, rootId, lang, d]);

  const query = fold(q.trim());
  const matching = query ? rows.filter((r) => r.text.includes(query)) : rows;
  const count = (f: Filter) => (f === "all" ? matching.length : matching.filter((r) => r.person.side === f).length);
  const shown = filter === "all" ? matching : matching.filter((r) => r.person.side === filter);

  const chips: [Filter, string][] = [
    ["all", ui.filterAll],
    ["mom", ui.filterMom],
    ["dad", ui.filterDad],
  ];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-2 font-display text-3xl text-forest">{ui.familyTitle}</h1>
      <p className="mb-6 text-sm text-muted">{ui.familyIntro}</p>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor={searchId} className="sr-only">
            {ui.familySearch}
          </label>
          <SearchIcon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            id={searchId}
            type="search"
            value={q}
            placeholder={ui.familySearch}
            autoComplete="off"
            spellCheck={false}
            maxLength={100}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-full border border-line bg-card py-2 pl-10 pr-4 text-base outline-none placeholder:text-muted focus:border-glow focus:ring-2 focus:ring-glow/30 sm:text-sm"
          />
        </div>
        <div role="group" aria-label={ui.familyTitle} className="flex shrink-0 gap-1.5 overflow-x-auto">
          {chips.map(([value, label]) => {
            const on = filter === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(value)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition focus-visible:outline-2 focus-visible:outline-glow ${
                  on ? "border-forest bg-forest text-cream" : "border-line bg-card text-ink hover:bg-paper"
                }`}
              >
                {label}
                <span className={`rounded-full px-1.5 text-[11px] font-semibold ${on ? "bg-cream/20 text-cream" : "bg-paper text-muted"}`}>{count(value)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {shown.length === 0 ? (
        <p role="status" className="rounded-2xl border border-line bg-card px-4 py-6 text-center text-sm text-muted">
          {ui.familyEmpty}
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
          {shown.map(({ person: p, name, label, color }) => (
            <li key={p.id}>
              <Link
                href={`/?focus=${encodeURIComponent(p.id)}`}
                className="flex items-center gap-3 py-3 pl-3 pr-4 transition hover:bg-paper focus-visible:bg-paper focus-visible:outline-none"
                style={{ borderLeft: `4px ${color.dashed ? "dashed" : "solid"} ${color.border}` }}
              >
                <span className="relative shrink-0">
                  {p.photo ? (
                    <img
                      src={p.photo}
                      alt=""
                      width={44}
                      height={44}
                      className="h-11 w-11 rounded-full border-2 object-cover"
                      style={{ borderColor: tone[p.side].border, filter: p.deceased ? DECEASED_FILTER : undefined }}
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="flex h-11 w-11 items-center justify-center rounded-full border-2 font-display text-sm font-semibold"
                      style={{ background: tone[p.side].bg, borderColor: tone[p.side].border, color: tone[p.side].text }}
                    >
                      <span style={{ filter: p.deceased ? DECEASED_FILTER : undefined, opacity: p.deceased ? 0.75 : undefined }}>{initials(p)}</span>
                    </span>
                  )}
                  {p.account && <AccountDot label={ui.hasAccount} size={13} className="-bottom-0.5 -right-0.5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`flex items-center gap-1.5 font-medium ${name ? "text-ink" : "italic text-muted"}`}>
                    <span className="truncate">{name ?? ui.unknownName}</span>
                    {p.deceased && (
                      <span className="flex shrink-0">
                        <Dove size={17} label={ui.deceased} />
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-sm text-muted">
                    {label}
                    {p.location && <> · {p.location}</>}
                  </span>
                </span>
                <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted">
                  <path d="m6 3.5 4.5 4.5L6 12.5" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
