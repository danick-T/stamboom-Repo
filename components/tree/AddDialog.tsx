"use client";

import { useState, useTransition } from "react";
import { addRelative, setPhoto, type ActionResult } from "@/app/actions/tree";
import { Notice } from "@/components/auth/AuthShell";
import { Choice, Modal } from "@/components/ui/Modal";
import { applyPlan, planAddRelative } from "@/lib/editing";
import { computeRelations, displayName, orderedParents, type Family } from "@/lib/family";
import { dictionaries, relationSentence } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n/types";
import type { AddKind, AddRequest, Gender, Lang, Relation } from "@/lib/types";
import { draftFromForm, emptyForm, formReady, PersonFields, PhotoPicker, type PhotoChange } from "./PersonFields";

export type AddStart = { targetId?: string; kind?: AddKind; gender?: Gender };

const ROOT_KINDS: AddKind[] = ["parent", "sibling", "partner", "child", "grandparent", "auntUncle", "cousin", "cousinChild"];
const PERSON_KINDS: AddKind[] = ["parent", "partner", "child", "sibling"];
/** "Not known or not in the tree" in the other-parent select (never a real id). */
const UNKNOWN = "?";

export function kindLabel(ui: Dictionary["ui"], k: AddKind) {
  return {
    parent: ui.kindParent, sibling: ui.kindSibling, partner: ui.kindPartner, child: ui.kindChild,
    grandparent: ui.kindGrandparent, auntUncle: ui.kindAuntUncle, cousin: ui.kindCousin, cousinChild: ui.kindCousinChild,
  }[k];
}

export function errorText(ui: Dictionary["ui"], r: ActionResult) {
  if (r.ok) return null;
  return r.error === "twoParents" ? ui.errTwoParents : r.error === "notFound" ? ui.errNotFound : r.error === "photo" ? ui.errPhoto : ui.errorGeneric;
}

type Props = {
  lang: Lang;
  family: Family;
  relations: Map<string, Relation[]>;
  start: AddStart;
  onClose: () => void;
  onAdded: (id: string) => void;
};

export function AddDialog({ lang, family, relations, start, onClose, onAdded }: Props) {
  const d = dictionaries[lang];
  const ui = d.ui;
  const root = family.byId.get(family.rootId)!;
  const rootName = displayName(root) ?? "";
  const target = start.targetId ? family.byId.get(start.targetId) : undefined;
  const onRoot = !target || target.id === root.id;
  const kinds = onRoot ? ROOT_KINDS : PERSON_KINDS;

  const [kind, setKind] = useState<AddKind | undefined>(start.kind);
  const [side, setSide] = useState<"mom" | "dad">();
  const [viaId, setViaId] = useState("");
  // A child's other parent: "" = not chosen yet, UNKNOWN = not known or not in the tree.
  const [otherParent, setOtherParent] = useState("");
  // A sibling: "both" parents in common, or the id of the one they share.
  const [share, setShare] = useState("both");
  const [halfOther, setHalfOther] = useState("");
  const [partnerStatus, setPartnerStatus] = useState<"current" | "ex">("current");
  const [form, setForm] = useState(emptyForm(start.gender));
  const [photo, setPhotoChange] = useState<PhotoChange>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, startBusy] = useTransition();

  const withKey = (key: string) => family.people.filter((p) => relations.get(p.id)?.some((r) => r.key === key));
  const auntsUncles = withKey("auntUncle");
  const cousins = withKey("cousin");
  const name = (id: string) => {
    const p = family.byId.get(id);
    return p ? (displayName(p) ?? ui.unknownName) : "";
  };

  // Whose child: the person themself, or the chosen aunt/uncle/cousin.
  const parentOfChild = kind === "child" ? (target?.id ?? root.id) : kind === "cousin" || kind === "cousinChild" ? viaId : "";
  const partnerOptions = parentOfChild ? (family.byId.get(parentOfChild)?.partners ?? []) : [];
  // With partners the other parent is always asked: never guessed.
  const needsOther = partnerOptions.length > 0;
  const partnerLabel = (p: { id: string; status: "current" | "ex" }) => (p.status === "ex" ? `${name(p.id)} · ${ui.partnerEx}` : name(p.id));

  // A brother or sister of the person (or of the root): both parents, or only one of them.
  const siblingOf = target?.id ?? root.id;
  const siblingParents = kind === "sibling" ? orderedParents(family, siblingOf) : [];
  const shareParent = siblingParents.length === 2 && siblingParents.includes(share) ? share : undefined;
  // Their own other parent: a partner of the shared parent, not the other parent of the person.
  const halfOptions = shareParent
    ? (family.byId.get(shareParent)?.partners ?? []).filter((p) => !siblingParents.includes(p.id) && p.id !== siblingOf)
    : [];

  const otherParentId = shareParent
    ? halfOther || null
    : needsOther && otherParent !== UNKNOWN
      ? otherParent || null
      : null;

  const request: AddRequest | null = kind
    ? {
        kind,
        // Always a person, so the server knows which tree (an editor may work in someone else's).
        targetId: target?.id ?? root.id,
        side,
        viaId: viaId || undefined,
        otherParentId,
        shareParent,
        partnerStatus,
        person: draftFromForm(form),
      }
    : null;

  const preview = (() => {
    if (!request) return null;
    const plan = planAddRelative(family, request);
    if ("error" in plan) return null;
    const after = applyPlan(family, plan);
    const person = request.person;
    const label = displayName({ ...person, id: "", side: "self", parents: [], partners: [] }) ?? ui.someone;
    return relationSentence(d, label, computeRelations(after).get(plan.main) ?? [], person.gender, rootName);
  })();

  const needsSide = kind === "grandparent" || kind === "auntUncle";
  const needsVia = kind === "cousin" || kind === "cousinChild";
  const viaList = kind === "cousin" ? auntsUncles : cousins;
  const ready = !!kind && formReady(form) && (!needsSide || !!side) && (!needsVia || !!viaId) && (!needsOther || !!otherParent);

  const submit = () =>
    startBusy(async () => {
      if (!request) return;
      setError(null);
      const r = await addRelative(request);
      if (!r.ok || !r.id) return setError(errorText(ui, r) ?? ui.errorGeneric);
      if (photo && photo !== "remove") {
        const p = await setPhoto(r.id, photo.set);
        if (!p.ok) setError(ui.errPhoto);
      }
      onAdded(r.id);
    });

  return (
    <Modal title={onRoot ? ui.addTitle : ui.addTo(name(target!.id))} onClose={onClose} closeLabel={ui.close}>
      <Choice
        label={ui.who}
        value={kind}
        options={kinds.map((k) => [k, kindLabel(ui, k)])}
        onChange={(k) => {
          setKind(k);
          setViaId("");
          setOtherParent("");
          setShare("both");
          setHalfOther("");
        }}
      />

      {needsSide && (
        <Choice label={ui.sideQuestion} value={side} options={[["mom", ui.filterMom], ["dad", ui.filterDad]]} onChange={setSide} />
      )}

      {needsVia &&
        (viaList.length ? (
          <label className="mb-4 block">
            <span className="mb-1 block text-sm font-medium">{kind === "cousin" ? ui.viaAuntUncle : ui.viaCousin}</span>
            <select
              value={viaId}
              onChange={(e) => {
                setViaId(e.target.value);
                setOtherParent("");
              }}
              className="w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            >
              <option value="">—</option>
              {viaList.map((p) => (
                <option key={p.id} value={p.id}>
                  {name(p.id)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="mb-4 rounded-xl bg-paper px-3 py-2 text-sm text-muted">{kind === "cousin" ? ui.needAuntUncle : ui.needCousin}</p>
        ))}

      {needsOther && (
        <label className="mb-4 block">
          <span className="mb-1 block text-sm font-medium">{ui.otherParent}</span>
          <select value={otherParent} required onChange={(e) => setOtherParent(e.target.value)} className="w-full rounded-xl border border-line bg-white px-3 py-2 text-base">
            <option value="" disabled>
              {ui.otherParentPick}
            </option>
            {partnerOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {partnerLabel(p)}
              </option>
            ))}
            <option value={UNKNOWN}>{ui.otherParentUnknown}</option>
          </select>
        </label>
      )}

      {siblingParents.length === 2 && (
        <Choice
          label={ui.shareQuestion}
          value={share}
          options={[["both", ui.shareBoth], ...siblingParents.map((id): [string, string] => [id, ui.shareOnly(name(id))])]}
          onChange={(v) => {
            setShare(v);
            setHalfOther("");
          }}
        />
      )}

      {shareParent && halfOptions.length > 0 && (
        <label className="mb-4 block">
          <span className="mb-1 block text-sm font-medium">{ui.otherParentHalf}</span>
          <select value={halfOther} onChange={(e) => setHalfOther(e.target.value)} className="w-full rounded-xl border border-line bg-white px-3 py-2 text-base">
            <option value="">{ui.otherParentUnknown}</option>
            {halfOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {partnerLabel(p)}
              </option>
            ))}
          </select>
        </label>
      )}

      {kind === "partner" && (
        <Choice label={ui.together} value={partnerStatus} options={[["current", ui.partnerCurrent], ["ex", ui.partnerEx]]} onChange={setPartnerStatus} />
      )}

      {kind && (!needsVia || viaList.length > 0) && (
        <>
          <PersonFields d={d} form={form} onChange={setForm} />
          <PhotoPicker d={d} change={photo} onChange={setPhotoChange} />
          {preview && (
            <div className="mb-4 rounded-2xl bg-self-soft px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{ui.preview}</p>
              <p className="font-display text-lg leading-snug">{preview}</p>
            </div>
          )}
        </>
      )}

      {error && <Notice kind="error">{error}</Notice>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-paper">
          {ui.cancel}
        </button>
        <button type="button" disabled={!ready || busy} onClick={submit} className="rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream hover:bg-forest-2 disabled:opacity-50">
          {busy ? ui.saving : ui.add}
        </button>
      </div>
    </Modal>
  );
}
