"use client";

import { useId, useMemo, useState } from "react";
import { displayName } from "@/lib/family";
import { dictionaries } from "@/lib/i18n";
import type { Lang, Person } from "@/lib/types";

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function SearchBox({ lang, people, onPick }: { lang: Lang; people: Person[]; onPick: (id: string) => void }) {
  const ui = dictionaries[lang].ui;
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const results = useMemo(() => {
    const query = fold(q.trim());
    if (!query) return [];
    return people
      .filter((p) => p.name)
      .map((p) => ({ p, text: fold([displayName(p), p.nickname, p.realName].filter(Boolean).join(" ")) }))
      .filter((x) => x.text.includes(query))
      .slice(0, 8)
      .map((x) => x.p);
  }, [q, people]);

  const pick = (id: string) => {
    onPick(id);
    setQ("");
    setOpen(false);
  };

  return (
    <div className="relative min-w-0 flex-1 text-ink md:w-60 md:flex-none">
      <input
        type="search"
        value={q}
        placeholder={ui.search}
        aria-label={ui.search}
        role="combobox"
        aria-expanded={open && q.length > 0}
        aria-controls={listId}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, results.length - 1));
          if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
          if (e.key === "Enter" && results[active]) pick(results[active].id);
          if (e.key === "Escape") setOpen(false);
        }}
        className="w-full rounded-full border border-line bg-paper py-1.5 pl-4 pr-9 text-base outline-none placeholder:text-muted focus:border-glow focus:bg-card focus:ring-2 focus:ring-glow/30 md:text-[13px] [&::-webkit-search-cancel-button]:hidden"
      />
      <svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted">
        <circle cx="7" cy="7" r="4.5" />
        <path d="m10.5 10.5 3.5 3.5" />
      </svg>
      {open && q.trim() && (
        <ul id={listId} role="listbox" className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-line bg-card shadow-lg">
          {results.length === 0 && <li className="px-3 py-2 text-sm text-muted">{ui.noResults}</li>}
          {results.map((p, i) => (
            <li key={p.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(p.id)}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${i === active ? "bg-paper" : ""}`}
              >
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${p.side === "mom" ? "bg-mom" : p.side === "dad" ? "bg-dad" : "bg-self"}`} />
                <span className="truncate">{displayName(p)}</span>
                {p.nickname && <span className="truncate text-muted">· {p.nickname}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
