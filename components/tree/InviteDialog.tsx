"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { searchUsers, type FoundUser } from "@/app/actions/friends";
import {
  createLinkInvite,
  getPersonInvite,
  inviteUser,
  revokeInvite,
  type InviteUserResult,
  type InviteView,
  type LinkResult,
} from "@/app/actions/members";
import { Modal } from "@/components/ui/Modal";
import { dictionaries } from "@/lib/i18n";
import { SEARCH_MIN } from "@/lib/profile";
import type { Lang } from "@/lib/types";

type Ui = (typeof dictionaries)["fr"]["ui"];
type Props = {
  lang: Lang;
  personId: string;
  /** The person in the tree the invitee becomes. */
  personName: string;
  /** The tree's owner, for the share text. */
  ownerName: string;
  onClose: () => void;
};

type LinkError = Extract<LinkResult, { ok: false }>["error"];
type UserError = Extract<InviteUserResult, { ok: false }>["error"];

function errorText(ui: Ui, error: LinkError | UserError): string {
  switch (error) {
    case "linked":
      return ui.inviteErrorLinked;
    case "member":
      return ui.inviteErrorMember;
    case "admin":
      return ui.inviteErrorAdmin;
    case "root":
      return ui.inviteErrorRoot;
    default:
      return ui.errorGeneric;
  }
}

/** Owner only: invite someone to become a person in the tree, with a join link or by username. */
export function InviteDialog({ lang, personId, personName, ownerName, onClose }: Props) {
  const ui = dictionaries[lang].ui;
  const tabsId = useId();
  const [tab, setTab] = useState<"link" | "user">("link");
  // undefined = still loading; null = no open invite.
  const [open, setOpen] = useState<InviteView | null | undefined>(undefined);
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const date = (iso: string) => new Intl.DateTimeFormat(lang, { dateStyle: "long" }).format(new Date(iso));

  useEffect(() => {
    let live = true;
    getPersonInvite(personId)
      .then((v) => live && setOpen(v))
      .catch(() => live && setOpen(null));
    return () => {
      live = false;
    };
  }, [personId]);

  const makeLink = () =>
    start(async () => {
      setError(null);
      try {
        const r = await createLinkInvite(personId);
        if (!r.ok) return setError(errorText(ui, r.error));
        setLink({ url: r.url, expiresAt: r.expiresAt });
        setOpen({ kind: "link", expiresAt: r.expiresAt });
      } catch {
        setError(ui.errorGeneric);
      }
    });

  const revoke = () =>
    start(async () => {
      setError(null);
      try {
        const r = await revokeInvite(personId);
        if (!r.ok) return setError(ui.errorGeneric);
        setLink(null);
        setOpen(null);
      } catch {
        setError(ui.errorGeneric);
      }
    });

  const tabs: ["link" | "user", string][] = [
    ["link", ui.inviteTabLink],
    ["user", ui.inviteTabUser],
  ];

  return (
    <Modal title={ui.inviteTitle(personName)} onClose={onClose} closeLabel={ui.close}>
      <p className="mb-4 text-sm leading-relaxed text-muted">{ui.inviteIntro(personName)}</p>

      <div role="tablist" className="mb-4 flex rounded-full border border-line bg-paper p-0.5 text-sm">
        {tabs.map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            id={`${tabsId}-${value}-tab`}
            aria-selected={tab === value}
            aria-controls={`${tabsId}-${value}`}
            onClick={() => {
              setTab(value);
              setError(null);
            }}
            className={`flex-1 rounded-full px-3 py-1.5 font-semibold transition ${tab === value ? "bg-forest text-cream shadow-sm" : "text-muted hover:text-forest"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      {tab === "link" ? (
        <div role="tabpanel" id={`${tabsId}-link`} aria-labelledby={`${tabsId}-link-tab`}>
          {link ? (
            <LinkBox ui={ui} url={link.url} validText={ui.inviteLinkValid(date(link.expiresAt))} shareText={ui.shareText(ownerName, personName)} />
          ) : (
            open?.kind === "link" && <p className="mb-4 rounded-2xl bg-leaf-soft px-4 py-3 text-sm text-forest">{ui.inviteLinkActive(date(open.expiresAt))}</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || open === undefined}
              onClick={makeLink}
              className="rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-forest-2 disabled:opacity-50"
            >
              {link || open?.kind === "link" ? ui.inviteNewLink : ui.inviteMakeLink}
            </button>
            {open?.kind === "link" && (
              <button type="button" disabled={busy} onClick={revoke} className="rounded-xl px-3 py-2.5 text-sm text-red-800 hover:bg-red-50 disabled:opacity-50">
                {ui.revokeInvite}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div role="tabpanel" id={`${tabsId}-user`} aria-labelledby={`${tabsId}-user-tab`}>
          {open?.kind === "user" && open.invitee && (
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-leaf-soft px-4 py-3 text-sm text-forest">
              <p className="flex-1">{ui.inviteSentTo(open.invitee.username ? `${open.invitee.name} (@${open.invitee.username})` : open.invitee.name)}</p>
              <button type="button" disabled={busy} onClick={revoke} className="rounded-lg px-2 py-1 text-red-800 hover:bg-red-50 disabled:opacity-50">
                {ui.revokeInvite}
              </button>
            </div>
          )}
          <UserSearch
            ui={ui}
            busy={busy}
            onInvite={(u) =>
              start(async () => {
                setError(null);
                try {
                  const r = await inviteUser(personId, u.id);
                  if (!r.ok) return setError(errorText(ui, r.error));
                  // One open invite per person: this one replaces a link.
                  setLink(null);
                  setOpen({ kind: "user", expiresAt: "", invitee: { name: u.name, username: u.username } });
                } catch {
                  setError(ui.errorGeneric);
                }
              })
            }
          />
        </div>
      )}
    </Modal>
  );
}

/** The new link, to copy or share. Only shown once: the server keeps just its hash. */
function LinkBox({ ui, url, validText, shareText }: { ui: Ui; url: string; validText: string; shareText: string }) {
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  return (
    <div className="mb-4 rounded-2xl border border-leaf/40 bg-leaf-soft p-3">
      <input
        type="text"
        readOnly
        value={url}
        aria-label={ui.inviteTabLink}
        onFocus={(e) => e.currentTarget.select()}
        className="w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-sm text-ink outline-none focus:border-glow focus:ring-2 focus:ring-glow/30"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
          className="rounded-xl bg-peach px-3 py-2 text-sm font-semibold text-forest shadow-sm hover:brightness-105"
        >
          <span aria-live="polite">{copied ? ui.linkCopied : ui.copyLink}</span>
        </button>
        {canShare && (
          <button
            type="button"
            onClick={() => navigator.share({ text: shareText, url }).catch(() => undefined)}
            className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-forest hover:bg-paper"
          >
            {ui.shareLink}
          </button>
        )}
      </div>
      <p className="mt-2 text-sm text-forest">{validText}</p>
    </div>
  );
}

/** Search accounts by name, @username or email (3+ characters), like the friends page. */
function UserSearch({ ui, busy, onInvite }: { ui: Ui; busy: boolean; onInvite: (u: FoundUser) => void }) {
  const statusId = useId();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ query: string; users: FoundUser[] } | null>(null);
  const wanted = query.trim();
  const ready = wanted.replace(/^@/, "").length >= SEARCH_MIN;

  // Search a moment after typing stops; an older answer never replaces a newer one.
  useEffect(() => {
    if (!ready) return;
    let live = true;
    const t = setTimeout(async () => {
      try {
        const users = await searchUsers(wanted);
        if (live) setResult({ query: wanted, users });
      } catch {
        if (live) setResult({ query: wanted, users: [] });
      }
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [wanted, ready]);

  const shown = ready && result?.query === wanted ? result.users : null;

  return (
    <div>
      <input
        type="search"
        value={query}
        placeholder={ui.searchUserPlaceholder}
        aria-label={ui.inviteTabUser}
        aria-describedby={statusId}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={100}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base outline-none focus:border-glow focus:ring-2 focus:ring-glow/30"
      />
      <p id={statusId} aria-live="polite" className="mt-2 text-sm text-muted">
        {wanted && !ready ? ui.searchMinChars : ready && !shown ? ui.searching : shown && shown.length === 0 ? ui.noMatches : ""}
      </p>
      {shown && shown.length > 0 && (
        <ul className="mt-1 max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line bg-paper">
          {shown.map((u) => (
            <li key={u.id} className="flex items-center gap-3 px-3 py-2.5">
              <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf-soft font-display text-sm font-semibold text-forest">
                {initialsOf(u.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{u.name}</p>
                {u.username && <p className="truncate text-sm text-muted">@{u.username}</p>}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => onInvite(u)}
                className="rounded-lg bg-forest px-3 py-1.5 text-sm font-semibold text-cream hover:bg-forest-2 disabled:opacity-50"
              >
                {ui.inviteSend}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
}
