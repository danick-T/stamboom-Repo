"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { answerFriendRequest, removeFriendship, searchUser, sendFriendRequest, type FoundUser } from "@/app/actions/friends";
import { dictionaries } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export function FriendSearch({ lang }: { lang: Lang }) {
  const ui = dictionaries[lang].ui;
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<FoundUser | null | "none">(null);
  const [busy, start] = useTransition();

  const search = () =>
    start(async () => {
      const found = await searchUser(email);
      setResult(found ?? "none");
    });

  return (
    <section className="mb-8 rounded-2xl border border-line bg-card p-4">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">{ui.searchEmail}</span>
          <input
            type="email"
            required
            value={email}
            placeholder={ui.searchEmail}
            onChange={(e) => {
              setEmail(e.target.value);
              setResult(null);
            }}
            className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base outline-none focus:border-glow focus:ring-2 focus:ring-glow/30"
          />
        </label>
        <button disabled={busy} className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-ink/90 disabled:opacity-50">
          {busy ? ui.saving : ui.searchButton}
        </button>
      </form>

      {result === "none" && <p className="mt-3 text-sm text-muted">{ui.notFoundUser}</p>}
      {result && result !== "none" && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-paper px-3 py-2.5">
          <p className="min-w-0 flex-1 truncate font-medium">{result.name}</p>
          {result.state === "self" && <p className="text-sm text-muted">{ui.youThemself}</p>}
          {result.state === "friends" && (
            <Link href={`/tree/${result.id}`} className="text-sm font-semibold text-dad underline">
              {ui.viewTree}
            </Link>
          )}
          {result.state === "sent" && <p className="text-sm text-muted">{ui.requestSent}</p>}
          {(result.state === "none" || result.state === "received") && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                start(async () => {
                  const r = await sendFriendRequest(result.id);
                  if (r.ok) setResult({ ...result, state: result.state === "received" ? "friends" : "sent" });
                })
              }
              className="rounded-lg bg-dad px-3 py-1.5 text-sm font-semibold text-white hover:bg-dad/90 disabled:opacity-50"
            >
              {result.state === "received" ? ui.accept : ui.sendRequest}
            </button>
          )}
        </div>
      )}
    </section>
  );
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
