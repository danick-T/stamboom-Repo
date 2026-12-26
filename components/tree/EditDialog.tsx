"use client";

import { useState, useTransition } from "react";
import { deletePerson, removePhoto, setPartnerStatus, setPhoto, updatePerson } from "@/app/actions/tree";
import { Notice } from "@/components/auth/AuthShell";
import { Modal } from "@/components/ui/Modal";
import { displayName, type Family } from "@/lib/family";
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
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, startBusy] = useTransition();

  const save = () =>
    startBusy(async () => {
      setError(null);
      const r = await updatePerson(person.id, { ...draftFromForm(form), uncertain, godparent });
      if (!r.ok) return setError(errorText(ui, r));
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
      <PersonFields d={d} form={form} onChange={setForm} canBeUnknown={!isRoot} />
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
