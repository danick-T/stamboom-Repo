"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { SearchIcon } from "@/components/nav/icons";
import { answerFriendRequest, removeFriendship, searchUsers, sendFriendRequest, type FoundUser } from "@/app/actions/friends";
import { dictionaries } from "@/lib/i18n";
import { SEARCH_MIN } from "@/lib/profile";
import type { Lang } from "@/lib/types";

export function FriendSearch({ lang }: { lang: Lang }) {
  const ui = dictionaries[lang].ui;
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ query: string; users: FoundUser[] } | null>(null);
  const [busy, start] = useTransition();
  const wanted = query.trim();
  const ready = wanted.replace(/^@/, "").length >= SEARCH_MIN;

  // Search a moment after typing stops; an older answer never replaces a newer one.
  useEffect(() => {
    if (!ready) return;
    let live = true;
    const t = setTimeout(async () => {
      const users = await searchUsers(wanted);
      if (live) setResult({ query: wanted, users });
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [wanted, ready]);

  const shown = ready && result?.query === wanted ? result.users : null;
  const update = (id: string, state: FoundUser["state"]) =>
    setResult((r) => r && { ...r, users: r.users.map((u) => (u.id === id ? { ...u, state } : u)) });

  return (
    <section className="mb-8 rounded-2xl border border-line bg-card p-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{ui.searchUserLabel}</span>
        <span className="relative block">
          <SearchIcon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            placeholder={ui.searchUserPlaceholder}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={100}
            onChange={(e) => setQuery(e.target.value)}
            aria-describedby="friend-search-status"
            className="w-full rounded-full border border-line bg-paper py-2.5 pl-10 pr-4 text-base outline-none placeholder:text-muted focus:border-glow focus:bg-card focus:ring-2 focus:ring-glow/30"
          />
        </span>
      </label>

      <p id="friend-search-status" aria-live="polite" className="mt-2 text-sm text-muted">
        {wanted && !ready ? ui.searchMinChars : ready && !shown ? ui.searching : shown && shown.length === 0 ? ui.noMatches : ""}
      </p>

      {shown && shown.length > 0 && (
        <ul className="mt-1 divide-y divide-line overflow-hidden rounded-xl border border-line bg-paper">
          {shown.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
              <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-self-soft font-display text-sm font-semibold text-ink">
                {initialsOf(u.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{u.name}</p>
                {u.username && <p className="truncate text-sm text-muted">@{u.username}</p>}
              </div>
              {u.state === "friends" && (
                <Link href={`/tree/${u.id}`} className="text-sm font-semibold text-dad underline">
                  {ui.viewTree}
                </Link>
              )}
              {u.state === "sent" && <p className="text-sm text-muted">{ui.requestSent}</p>}
              {(u.state === "none" || u.state === "received") && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    start(async () => {
                      const r = await sendFriendRequest(u.id);
                      if (r.ok) update(u.id, u.state === "received" ? "friends" : "sent");
                    })
                  }
                  className="rounded-lg bg-dad px-3 py-1.5 text-sm font-semibold text-white hover:bg-dad/90 disabled:opacity-50"
                >
                  {u.state === "received" ? ui.accept : ui.sendRequest}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function RequestButtons({ lang, requestId, kind }: { lang: Lang; requestId: string; kind: "incoming" | "outgoing" | "friend" }) {
  const ui = dictionaries[lang].ui;
  const [busy, start] = useTransition();
  const ghost = "rounded-lg border border-line bg-white px-3 py-1.5 text-sm hover:bg-paper disabled:opacity-50";
  if (kind === "incoming")
    return (
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => start(async () => void (await answerFriendRequest(requestId, true)))} className="rounded-lg bg-dad px-3 py-1.5 text-sm font-semibold text-white hover:bg-dad/90 disabled:opacity-50">
          {ui.accept}
        </button>
        <button type="button" disabled={busy} onClick={() => start(async () => void (await answerFriendRequest(requestId, false)))} className={ghost}>
          {ui.decline}
        </button>
      </div>
    );
  return (
    <button type="button" disabled={busy} onClick={() => start(async () => void (await removeFriendship(requestId)))} className={ghost}>
      {kind === "outgoing" ? ui.cancelRequest : ui.removeFriend}
    </button>
  );
}
