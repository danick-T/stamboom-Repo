"use client";

import { displayName, type Family } from "@/lib/family";
import { dictionaries, relationSentence } from "@/lib/i18n";
import type { AddKind, Lang, Relation } from "@/lib/types";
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
};

export function PersonPanel({ lang, family, relations, id, onPick, onClose, onEdit, onAdd }: Props) {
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
