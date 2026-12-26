"use client";

import { useState, useTransition } from "react";
import { deletePerson, removePhoto, setParents, setPartnerStatus, setPhoto, updatePerson } from "@/app/actions/tree";
import { Notice } from "@/components/auth/AuthShell";
import { Modal } from "@/components/ui/Modal";
import { canBeParent } from "@/lib/editing";
import { displayName, orderedParents, type Family } from "@/lib/family";
import { dictionaries } from "@/lib/i18n";
import type { Lang, Person } from "@/lib/types";
import { errorText } from "./AddDialog";
import { draftFromForm, formFromPerson, formReady, PersonFields, PhotoPicker, type PhotoChange } from "./PersonFields";

type Props = {
  lang: Lang;
  family: Family;
  person: Person;
  /** The tree's owner: only they may delete people. */
  manage: boolean;
  onClose: () => void;
  onDeleted: () => void;
};

export function EditDialog({ lang, family, person, manage, onClose, onDeleted }: Props) {
  const d = dictionaries[lang];
  const ui = d.ui;
  const isRoot = person.id === family.rootId;
  const rootName = displayName(family.byId.get(family.rootId)!) ?? "";
  const name = displayName(person) ?? ui.unknownName;
  const [form, setForm] = useState(formFromPerson(person));
  const [photo, setPhotoChange] = useState<PhotoChange>(null);
  const [uncertain, setUncertain] = useState(!!person.uncertain);
  const [godparent, setGodparent] = useState(!!person.roles?.includes("godparent"));
  const [partners, setPartners] = useState(person.partners);
  const parentsBefore = orderedParents(family, person.id);
  const [parentA, setParentA] = useState(parentsBefore[0] ?? "");
  const [parentB, setParentB] = useState(parentsBefore[1] ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, startBusy] = useTransition();

  const label = (p: Person) => displayName(p) ?? ui.unknownName;
  // Who can be a parent: not the person, nor anyone below them.
  const candidates = family.people
    .filter((p) => canBeParent(family, person.id, p.id))
    .sort((a, b) => label(a).localeCompare(label(b), lang));
  const chosenParents = [parentA, parentB].filter(Boolean);
  const parentsChanged = chosenParents.length !== parentsBefore.length || chosenParents.some((id) => !parentsBefore.includes(id));

  /** One parent select; the partners and exes of the other chosen parent come first. */
  const parentSelect = (text: string, value: string, onPick: (v: string) => void, other: string) => {
    const otherPerson = other ? family.byId.get(other) : undefined;
    const links = otherPerson?.partners ?? [];
    const near = links.flatMap((l) => {
      const p = candidates.find((c) => c.id === l.id);
      return p ? [{ p, ex: l.status === "ex" }] : [];
    });
    const rest = candidates.filter((c) => c.id !== other && !near.some((n) => n.p.id === c.id));
    const restOptions = rest.map((p) => (
      <option key={p.id} value={p.id}>
        {label(p)}
      </option>
    ));
    return (
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{text}</span>
        <select value={value} onChange={(e) => onPick(e.target.value)} className="w-full rounded-xl border border-line bg-white px-3 py-2 text-base">
          <option value="">{ui.parentNone}</option>
          {otherPerson && near.length > 0 ? (
            <>
              <optgroup label={ui.parentPartnersOf(label(otherPerson))}>
                {near.map(({ p, ex }) => (
                  <option key={p.id} value={p.id}>
                    {ex ? `${label(p)} · ${ui.partnerEx}` : label(p)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={ui.parentEveryone}>{restOptions}</optgroup>
            </>
          ) : (
            restOptions
          )}
        </select>
      </label>
    );
  };

  const save = () =>
    startBusy(async () => {
      setError(null);
      const r = await updatePerson(person.id, { ...draftFromForm(form), uncertain, godparent });
      if (!r.ok) return setError(errorText(ui, r));
      if (parentsChanged) {
        const pr = await setParents(person.id, chosenParents);
        if (!pr.ok) return setError(ui.parentsInvalid);
      }
      for (const p of partners) {
        const before = person.partners.find((x) => x.id === p.id);
        if (before && before.status !== p.status) await setPartnerStatus(person.id, p.id, p.status);
      }
      if (photo === "remove") await removePhoto(person.id);
      else if (photo) {
        const res = await setPhoto(person.id, photo.set);
        if (!res.ok) return setError(ui.errPhoto);
      }
      onClose();
    });

  const remove = () =>
    startBusy(async () => {
      const r = await deletePerson(person.id);
      if (!r.ok) return setError(errorText(ui, r));
      onDeleted();
    });

  return (
    <Modal title={`${ui.edit} · ${name}`} onClose={onClose} closeLabel={ui.close}>
      <PersonFields d={d} form={form} onChange={setForm} canBeUnknown={!isRoot} canBeDeceased={!isRoot} />
      {/* A linked account shows its own picture; a photo chosen here is kept for after an unlink. */}
      <PhotoPicker d={d} current={person.account ? person.ownPhoto : person.photo} change={photo} onChange={setPhotoChange} />
      {person.account && (
        <p className="-mt-2 mb-4 flex items-center gap-1.5 text-sm text-muted">
          <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-white bg-leaf" />
          {ui.photoFromProfile}
        </p>
      )}

      {partners.length > 0 && (
        <div className="mb-4">
          <span className="mb-1.5 block text-sm font-medium">{ui.partners}</span>
          <ul className="space-y-1.5">
            {partners.map((p) => {
              const other = family.byId.get(p.id);
              return (
                <li key={p.id} className="flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate">{other ? (displayName(other) ?? ui.unknownName) : ""}</span>
                  <select
                    value={p.status}
                    onChange={(e) => setPartners(partners.map((x) => (x.id === p.id ? { ...x, status: e.target.value as "current" | "ex" } : x)))}
                    className="rounded-lg border border-line bg-white px-2 py-1"
                  >
                    <option value="current">{ui.partnerCurrent}</option>
                    <option value="ex">{ui.partnerEx}</option>
                  </select>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <fieldset className="mb-4">
        <legend className="text-sm font-medium">{ui.parents}</legend>
        <p className="mb-2 text-xs text-muted">{ui.parentsHint}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {parentSelect(ui.parentFirst, parentA, setParentA, parentB)}
          {parentSelect(ui.parentSecond, parentB, setParentB, parentA)}
        </div>
      </fieldset>

      {!isRoot && (
        <div className="mb-4 space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={godparent} onChange={(e) => setGodparent(e.target.checked)} className="h-4 w-4 accent-[var(--ink)]" />
            {ui.godparentOf(rootName)}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={uncertain} onChange={(e) => setUncertain(e.target.checked)} className="h-4 w-4 accent-[var(--ink)]" />
            {ui.uncertainInput}
          </label>
        </div>
      )}

      {error && <Notice kind="error">{error}</Notice>}

      {manage && confirmDelete ? (
        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p className="mb-3">{ui.deleteConfirm(name)}</p>
          {person.account && <p className="mb-3 font-semibold">{ui.deleteLinkedWarning}</p>}
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={remove} className="rounded-xl bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:opacity-50">
              {ui.deleteYes}
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-xl px-4 py-2 hover:bg-red-100">
              {ui.cancel}
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {manage && !isRoot && !confirmDelete && (
          <button type="button" onClick={() => setConfirmDelete(true)} className="mr-auto rounded-xl px-3 py-2.5 text-sm text-red-800 hover:bg-red-50">
            {ui.deletePerson}
          </button>
        )}
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-paper">
            {ui.cancel}
          </button>
          <button type="button" disabled={!formReady(form) || busy} onClick={save} className="rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream hover:bg-forest-2 disabled:opacity-50">
            {busy ? ui.saving : ui.save}
          </button>
        </div>
      </div>
    </Modal>
  );
}
