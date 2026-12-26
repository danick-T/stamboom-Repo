"use client";

/* eslint-disable @next/next/no-img-element -- private photos come from our own /api/photo */
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { setMemberRole, unlinkMember } from "@/app/actions/members";
import { Choice } from "@/components/ui/Modal";
import type { MemberRole } from "@/lib/access";
import { displayName, type Family, initials } from "@/lib/family";
import { dictionaries, relationSentence } from "@/lib/i18n";
import type { AddKind, Lang, Person, PersonAccount, Relation } from "@/lib/types";
import { kindLabel } from "./AddDialog";
import { pillFor, tone } from "./FocusView";
import { DECEASED_FILTER, Dove, DoveBadge, Heart } from "./marks";

type Props = {
  lang: Lang;
  family: Family;
  relations: Map<string, Relation[]>;
  id: string;
  /** The viewer owns this tree (the root is "Me"). */
  ownTree: boolean;
  /** On a phone the panel is a bottom sheet, shown only while this is true. */
  sheetOpen: boolean;
  onPick: (id: string) => void;
  onClose: () => void;
  /** Owner and editors only. */
  onEdit?: () => void;
  onAdd?: (kind: AddKind) => void;
  /** The tree's owner: may change the rights of linked accounts and unlink them. */
  manage?: boolean;
  /** Owner only: invite someone to become this person. */
  onInvite?: () => void;
};

// Folded or not, remembered in this browser. Read through useSyncExternalStore: the server renders it open.
const PANEL_KEY = "familybuiler.panel";
const listeners = new Set<() => void>();
let folded: boolean | null = null;
function readFolded() {
  if (folded !== null) return folded;
  try {
    return localStorage.getItem(PANEL_KEY) === "closed";
  } catch {
    return false;
  }
}
function subscribeFolded(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
export function setPanelFolded(value: boolean) {
  folded = value;
  try {
    localStorage.setItem(PANEL_KEY, value ? "closed" : "open");
  } catch {
    // Private mode: remembered until the page is reloaded.
  }
  listeners.forEach((l) => l());
}
export function usePanelFolded() {
  return useSyncExternalStore(subscribeFolded, readFolded, () => false);
}

/**
 * The person on the right (see docs/style5.png): a column next to the tree on wider screens,
 * which folds into a thin strip; a bottom sheet on a phone.
 */
export function PersonPanel({ lang, family, relations, id, ownTree, sheetOpen, onPick, onClose, onEdit, onAdd, manage = false, onInvite }: Props) {
  const d = dictionaries[lang];
  const ui = d.ui;
  const isFolded = usePanelFolded();
  const person = family.byId.get(id);
  if (!person) return null;
  const root = family.byId.get(family.rootId)!;
  const name = displayName(person);
  const sentence = relationSentence(d, name ?? ui.someone, relations.get(id) ?? [], person.gender, displayName(root) ?? "");
  const pill = pillFor(d, family, relations, id, ownTree);

  const links = [
    { key: "parents", title: ui.parents, ids: person.parents },
    { key: "partners", title: ui.partners, ids: person.partners.map((p) => p.id) },
    { key: "children", title: ui.children, ids: family.children.get(id) ?? [] },
  ].filter((g) => g.ids.length > 0);
  const partnerIsEx = (other: string) => person.partners.find((p) => p.id === other)?.status === "ex";
  // The two parents are exes, or not a couple at all.
  const [p1, p2] = person.parents;
  const parentLink = p1 && p2 ? family.byId.get(p1)?.partners.find((p) => p.id === p2) : undefined;
  const parentsSplit = !!p1 && !!p2 && family.byId.has(p1) && family.byId.has(p2) && (!parentLink || parentLink.status === "ex");

  const sectionTitle = "text-[11px] font-semibold uppercase tracking-wider text-muted";

  return (
    <aside
      aria-label={name ?? ui.unknownName}
      className={`${sheetOpen ? "flex" : "hidden"} absolute inset-x-0 bottom-0 z-20 max-h-[60%] flex-col rounded-t-3xl border border-line bg-card shadow-[0_-10px_40px_-20px_rgba(60,40,20,0.5)] sm:static sm:z-auto sm:flex sm:max-h-none sm:shrink-0 sm:rounded-none sm:border-0 sm:border-l sm:shadow-none sm:transition-[width] sm:duration-300 ${isFolded ? "sm:w-12" : "sm:w-[22rem]"}`}
    >
      {isFolded && (
        <div className="hidden flex-col items-center gap-3 py-3 sm:flex">
          <button
            type="button"
            onClick={() => setPanelFolded(false)}
            aria-label={ui.panelExpand}
            title={ui.panelExpand}
            aria-expanded={false}
            className="rounded-full p-1.5 text-muted hover:bg-paper hover:text-forest"
          >
            <Chevron dir="left" />
          </button>
          <button type="button" onClick={() => setPanelFolded(false)} aria-label={`${ui.panelExpand}: ${name ?? ui.unknownName}`} className="rounded-full">
            <PanelAvatar person={person} size={32} deceasedLabel={ui.deceased} />
          </button>
        </div>
      )}

      <div className={`flex min-h-0 flex-1 flex-col ${isFolded ? "sm:hidden" : ""}`}>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
          <div className="flex items-start gap-3">
            <PanelAvatar person={person} size={56} deceasedLabel={ui.deceased} />
            <div className="min-w-0 flex-1 pt-0.5">
              <h2 className={`font-display text-2xl font-semibold leading-tight ${name ? "" : "italic text-muted"}`}>{name ?? ui.unknownName}</h2>
              <span
                title={pill}
                className="mt-1 inline-block max-w-full truncate rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
                style={{ background: tone[person.side].bg, color: tone[person.side].text }}
              >
                {pill}
              </span>
              {person.nickname && <p className="mt-1 text-sm text-muted">« {person.nickname} »</p>}
              {person.deceased && (
                <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-muted">
                  <Dove size={18} />
                  {ui.deceased}
                </p>
              )}
            </div>
            <button type="button" onClick={onClose} aria-label={ui.close} className="-mr-1 -mt-1 rounded-full p-2 text-muted hover:bg-paper hover:text-ink sm:hidden">
              ✕
            </button>
            <button
              type="button"
              onClick={() => setPanelFolded(true)}
              aria-label={ui.panelCollapse}
              title={ui.panelCollapse}
              aria-expanded
              className="-mr-2 -mt-1 hidden rounded-full p-1.5 text-muted hover:bg-paper hover:text-forest sm:block"
            >
              <Chevron dir="right" />
            </button>
          </div>

          <p className="mt-4 rounded-2xl border border-line bg-paper px-4 py-3 text-[15px] font-medium leading-snug">{sentence}</p>

          {(person.location || person.realName) && (
            <dl className="mt-4 space-y-2 text-sm">
              {person.location && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">{ui.residence}</dt>
                  <dd className="flex min-w-0 items-center gap-1 font-semibold capitalize">
                    <PinIcon />
                    <span className="truncate">{person.location}</span>
                  </dd>
                </div>
              )}
              {person.realName && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">{ui.realName}</dt>
                  <dd className="truncate font-semibold">{person.realName}</dd>
                </div>
              )}
            </dl>
          )}

          {person.description && (
            <section className="mt-5">
              <h3 className={sectionTitle}>{ui.aboutShort}</h3>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">{person.description}</p>
            </section>
          )}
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
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-peach/60 bg-peach-soft px-4 py-2 text-sm font-semibold text-forest hover:brightness-[0.98]"
            >
              <span aria-hidden>✉</span>
              {ui.inviteToTree}
            </button>
          )}

          {links.map((g) => (
            <div key={g.key} className="mt-5">
              <h3 className={`mb-1.5 ${sectionTitle}`}>{g.title}</h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {g.ids.map((other, i) => {
                  const p = family.byId.get(other);
                  if (!p) return null;
                  const ex = g.key === "partners" && partnerIsEx(other);
                  return (
                    <span key={other} className="contents">
                      {/* Between the two parents: a heart, broken when they are not together. */}
                      {g.key === "parents" && i === 1 && g.ids.length === 2 && (
                        <Heart broken={parentsSplit} size={16} label={parentsSplit ? ui.heartEx : ui.heartTogether} />
                      )}
                      <button
                        type="button"
                        onClick={() => onPick(other)}
                        className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm hover:bg-paper ${ex ? "border-dashed border-line text-muted" : "border-line"} ${p.name ? "" : "italic text-muted"}`}
                      >
                        {g.key === "partners" && <Heart broken={ex} size={14} label={ex ? ui.heartEx : ui.heartTogether} />}
                        {displayName(p) ?? ui.unknownName}
                        {p.deceased && <Dove size={14} label={ui.deceased} />}
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {onEdit && onAdd && (
          <div className="shrink-0 border-t border-line p-5 pt-4">
            <h3 className={`mb-2 ${sectionTitle}`}>{ui.addRelativeTitle}</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {(["parent", "partner", "child", "sibling"] as const)
                .filter((k) => k !== "parent" || person.parents.length < 2)
                .map((k) => (
                  <button key={k} type="button" onClick={() => onAdd(k)} className="rounded-full border border-line bg-paper px-3 py-1.5 text-sm hover:border-ink/30 hover:bg-card">
                    + {kindLabel(ui, k)}
                  </button>
                ))}
            </div>
            <button
              type="button"
              onClick={onEdit}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-peach px-4 py-2.5 text-sm font-semibold text-forest shadow-sm hover:brightness-105"
            >
              <PencilIcon />
              {ui.edit}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

/** Photo or initials in a circle with the person's side colour, like the circles in the tree; softer with a dove if they have passed away. */
function PanelAvatar({ person, size, deceasedLabel }: { person: Person; size: number; deceasedLabel: string }) {
  const t = tone[person.side];
  const soft = person.deceased ? DECEASED_FILTER : undefined;
  return (
    <span aria-hidden className="relative flex shrink-0">
      <span
        style={{ width: size, height: size, background: t.bg, borderColor: t.border, color: t.text, fontSize: size * 0.32 }}
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 font-display font-semibold ${person.name ? "" : "border-dashed"}`}
      >
        {person.photo ? (
          <img src={person.photo} alt="" className="h-full w-full object-cover" style={{ filter: soft }} draggable={false} />
        ) : (
          <span style={{ filter: soft, opacity: person.deceased ? 0.75 : undefined }}>{initials(person)}</span>
        )}
      </span>
      {/* Inside the hidden avatar: the line under the name says it for screen readers. */}
      {person.deceased && <DoveBadge label={deceasedLabel} size={Math.max(16, Math.round(size * 0.36))} className="-right-1 -top-1" />}
    </span>
  );
}

const svg = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg {...svg}>
    <path d={dir === "right" ? "m6 3 5 5-5 5" : "m10 3-5 5 5 5"} />
  </svg>
);
const PinIcon = () => (
  <svg {...svg} width={13} height={13} className="shrink-0 text-muted">
    <path d="M8 14.5s4.5-4.2 4.5-7.8a4.5 4.5 0 0 0-9 0c0 3.6 4.5 7.8 4.5 7.8Z" />
    <circle cx="8" cy="6.6" r="1.6" />
  </svg>
);
const PencilIcon = () => (
  <svg {...svg} width={14} height={14}>
    <path d="m10.5 2.5 3 3L5.5 13.5H2.5v-3l8-8Z" />
  </svg>
);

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
