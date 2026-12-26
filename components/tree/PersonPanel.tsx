"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setMemberRole, unlinkMember } from "@/app/actions/members";
import { Choice } from "@/components/ui/Modal";
import type { MemberRole } from "@/lib/access";
import { displayName, type Family } from "@/lib/family";
import { dictionaries, relationSentence } from "@/lib/i18n";
import type { AddKind, Lang, PersonAccount, Relation } from "@/lib/types";
import { kindLabel } from "./AddDialog";
import { Avatar } from "./Avatar";

type Props = {
  lang: Lang;
  family: Family;
  relations: Map<string, Relation[]>;
  id: string;
  onPick: (id: string) => void;
  onClose: () => void;
  /** Only in your own tree. */
  onEdit?: () => void;
  onAdd?: (kind: AddKind) => void;
  /** The tree's owner: may change the rights of linked accounts and unlink them. */
  manage?: boolean;
  /** Owner only: invite someone to become this person. */
  onInvite?: () => void;
};

export function PersonPanel({ lang, family, relations, id, onPick, onClose, onEdit, onAdd, manage = false, onInvite }: Props) {
  const d = dictionaries[lang];
  const ui = d.ui;
  const person = family.byId.get(id);
  if (!person) return null;
  const root = family.byId.get(family.rootId)!;
  const name = displayName(person);
  const sentence = relationSentence(d, name ?? ui.someone, relations.get(id) ?? [], person.gender, displayName(root) ?? "");

  const links = [
    { title: ui.parents, ids: person.parents },
    { title: ui.partners, ids: person.partners.map((p) => p.id) },
    { title: ui.children, ids: family.children.get(id) ?? [] },
  ].filter((g) => g.ids.length > 0);

  const accent = person.side === "mom" ? "bg-mom" : person.side === "dad" ? "bg-dad" : "bg-self";

  return (
    <aside
      aria-label={name ?? ui.unknownName}
      className="absolute inset-x-0 bottom-0 z-20 max-h-[60%] overflow-y-auto rounded-t-3xl border border-line bg-card p-5 shadow-[0_-10px_40px_-20px_rgba(60,40,20,0.5)] sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-16 sm:max-h-none sm:w-80 sm:rounded-3xl"
    >
      <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
      <div className="flex items-start gap-3">
        <div className="relative">
          <Avatar photo={person.photo} name={person.name} side={person.side} size={64} />
          <span className={`absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-card ${accent}`} />
        </div>
        <div className="min-w-0 flex-1 pt-1">
          <h2 className={`font-display text-2xl leading-tight ${name ? "" : "italic text-muted"}`}>{name ?? ui.unknownName}</h2>
          {person.nickname && <p className="text-sm text-muted">« {person.nickname} »</p>}
          {person.account?.username && <p className="truncate text-sm font-medium text-forest">@{person.account.username}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={ui.close}
          className="-mr-1 -mt-1 rounded-full p-2 text-muted hover:bg-paper hover:text-ink"
        >
          ✕
        </button>
      </div>

      <p className="mt-4 rounded-2xl bg-self-soft px-4 py-3 font-display text-lg leading-snug">{sentence}</p>
      {person.description && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{person.description}</p>}

      <dl className="mt-4 space-y-1 text-sm">
        {person.realName && (
          <div className="flex gap-2">
            <dt className="text-muted">{ui.realName}:</dt>
            <dd>{person.realName}</dd>
          </div>
        )}
        {person.location && (
          <div className="flex gap-2">
            <dt className="text-muted">{ui.location}:</dt>
            <dd className="capitalize">{person.location}</dd>
          </div>
        )}
      </dl>
      {!person.name && <p className="mt-3 text-sm text-muted">{ui.unknownHint}</p>}
      {person.uncertain && <p className="mt-3 text-sm text-mom">{ui.uncertain}</p>}

      {person.account && <AccountCard lang={lang} account={person.account} />}
      {manage && person.account && person.account.role !== "owner" && (
        <MemberControls key={person.account.userId} lang={lang} personId={person.id} account={person.account} />
      )}
      {onInvite && !person.account && person.id !== family.rootId && (
        <button
          type="button"
          onClick={onInvite}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-peach px-4 py-2.5 text-sm font-semibold text-forest shadow-sm hover:brightness-105"
        >
          <span aria-hidden>✉</span>
          {ui.inviteToTree}
        </button>
      )}

      {onEdit && onAdd && (
        <div className="mt-4 border-t border-line pt-4">
          <button type="button" onClick={onEdit} className="w-full rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-paper">
            {ui.edit}
          </button>
          <p className="mb-1.5 mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{ui.quickAdd}</p>
          <div className="flex flex-wrap gap-1.5">
            {(["parent", "partner", "child", "sibling"] as const)
              .filter((k) => k !== "parent" || person.parents.length < 2)
              .map((k) => (
                <button key={k} type="button" onClick={() => onAdd(k)} className="rounded-full border border-dashed border-ink/40 px-3 py-1 text-sm hover:bg-paper">
                  + {kindLabel(ui, k)}
                </button>
              ))}
          </div>
        </div>
      )}

      {links.map((g) => (
        <div key={g.title} className="mt-4">
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{g.title}</h3>
          <div className="flex flex-wrap gap-1.5">
            {g.ids.map((other) => {
              const p = family.byId.get(other);
              if (!p) return null;
              return (
                <button
                  key={other}
                  type="button"
                  onClick={() => onPick(other)}
                  className={`rounded-full border border-line px-3 py-1 text-sm hover:bg-paper ${p.name ? "" : "italic text-muted"}`}
                >
                  {displayName(p) ?? ui.unknownName}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </aside>
  );
}

/** What the linked account shares: name, @username and the optional "about me" (age, never the date). */
function AccountCard({ lang, account }: { lang: Lang; account: PersonAccount }) {
  const ui = dictionaries[lang].ui;
  const facts = [
    account.age !== undefined && { label: null, value: ui.ageYears(account.age) },
    account.school && { label: ui.school, value: account.school },
    account.city && { label: ui.city, value: account.city },
  ].filter((f): f is { label: string | null; value: string } => !!f);
  return (
    <section aria-label={ui.hasAccount} className="mt-4 rounded-2xl border border-leaf/40 bg-leaf-soft px-4 py-3 text-sm">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-forest">
        <span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-white bg-leaf" />
        {ui.hasAccount}
      </p>
      <p className="mt-1.5 font-display text-lg leading-tight text-ink">{account.fullName}</p>
      {account.username && <p className="text-muted">@{account.username}</p>}
      {facts.length > 0 && (
        <dl className="mt-2 space-y-0.5">
          {facts.map((f) => (
            <div key={f.label ?? "age"} className="flex gap-2">
              {f.label && <dt className="text-muted">{f.label}:</dt>}
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {account.bio && <p className="mt-2 whitespace-pre-line leading-relaxed">{account.bio}</p>}
    </section>
  );
}

/** Owner only: rights of the linked account (view / edit), and unlinking it. */
function MemberControls({ lang, personId, account }: { lang: Lang; personId: string; account: PersonAccount }) {
  const ui = dictionaries[lang].ui;
  const router = useRouter();
  const [wanted, setWanted] = useState<MemberRole | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState(false);
  const [busy, start] = useTransition();
  const role: MemberRole = wanted ?? (account.role === "editor" ? "editor" : "viewer");

  const run = (action: () => Promise<{ ok: boolean }>, onFail?: () => void) =>
    start(async () => {
      setError(false);
      let ok = false;
      try {
        ok = (await action()).ok;
      } catch {
        ok = false;
      }
      if (!ok) {
        onFail?.();
        setError(true);
        return;
      }
      router.refresh();
    });

  return (
    <div className="mt-4 border-t border-line pt-4">
      {account.username && <p className="mb-3 text-sm text-muted">{ui.linkedTo(account.username)}</p>}
      <Choice
        label={ui.memberRights}
        value={role}
        options={[
          ["viewer", ui.roleViewer],
          ["editor", ui.roleEditor],
        ]}
        onChange={(next) => {
          if (busy || next === role) return;
          const before = wanted;
          setWanted(next);
          run(() => setMemberRole(personId, next), () => setWanted(before));
        }}
      />
      {error && (
        <p role="alert" className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
          {ui.errorGeneric}
        </p>
      )}
      {confirm ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
          <p className="mb-3">{ui.unlinkConfirm}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => unlinkMember(personId))}
              className="rounded-xl bg-red-700 px-3 py-2 font-semibold text-white hover:bg-red-800 disabled:opacity-50"
            >
              {ui.unlink}
            </button>
            <button type="button" onClick={() => setConfirm(false)} className="rounded-xl px-3 py-2 hover:bg-red-100">
              {ui.cancel}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirm(true)} className="rounded-xl px-3 py-2 text-sm text-red-800 hover:bg-red-50">
          {ui.unlink}
        </button>
      )}
    </div>
  );
}
