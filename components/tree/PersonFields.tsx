"use client";

/* eslint-disable @next/next/no-img-element -- local preview (data URL) or our own /api/photo */
import { useId, useRef, useState } from "react";
import { Choice } from "@/components/ui/Modal";
import { photoToDataUrl } from "@/lib/image-client";
import type { Dictionary } from "@/lib/i18n/types";
import type { Gender, Person, PersonDraft } from "@/lib/types";
import { LIMITS } from "@/lib/validate";

export type PersonForm = {
  name: string;
  unknown: boolean;
  gender: Gender;
  prefix: string;
  nickname: string;
  realName: string;
  location: string;
  description: string;
  deceased: boolean;
};

export const emptyForm = (gender: Gender = "u"): PersonForm => ({
  name: "", unknown: false, gender, prefix: "", nickname: "", realName: "", location: "", description: "", deceased: false,
});

export const formFromPerson = (p: Person): PersonForm => ({
  name: p.name ?? "",
  unknown: !p.name,
  gender: p.gender,
  prefix: p.prefix ?? "",
  nickname: p.nickname ?? "",
  realName: p.realName ?? "",
  location: p.location ?? "",
  description: p.description ?? "",
  deceased: !!p.deceased,
});

export const draftFromForm = (f: PersonForm): PersonDraft => ({
  name: f.unknown ? null : f.name.trim() || null,
  gender: f.gender,
  prefix: f.prefix.trim() || undefined,
  nickname: f.nickname.trim() || undefined,
  realName: f.realName.trim() || undefined,
  location: f.location.trim() || undefined,
  description: f.description.trim() || undefined,
  deceased: f.deceased ? true : undefined,
});

/** Filled in enough to save? */
export const formReady = (f: PersonForm) => f.unknown || f.name.trim().length > 0;

const input =
  "w-full rounded-xl border border-line bg-white px-3 py-2 text-base outline-none focus:border-glow focus:ring-2 focus:ring-glow/30";

function TextField({ label, value, onChange, max, hint }: { label: string; value: string; onChange: (v: string) => void; max: number; hint?: string }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input className={input} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

/** Name, gender and the optional details of one person. */
export function PersonFields({
  d,
  form,
  onChange,
  canBeUnknown = true,
  canBeDeceased = true,
}: {
  d: Dictionary;
  form: PersonForm;
  onChange: (f: PersonForm) => void;
  canBeUnknown?: boolean;
  /** Off for yourself (the root). */
  canBeDeceased?: boolean;
}) {
  const ui = d.ui;
  const set = <K extends keyof PersonForm>(k: K, v: PersonForm[K]) => onChange({ ...form, [k]: v });
  const [more, setMore] = useState(!!(form.prefix || form.nickname || form.realName || form.location));
  return (
    <>
      <label className="mb-1 block">
        <span className="mb-1 block text-sm font-medium">{ui.nameInput}</span>
        <input className={`${input} disabled:bg-paper disabled:text-muted`} value={form.unknown ? "" : form.name} disabled={form.unknown} maxLength={LIMITS.name} onChange={(e) => set("name", e.target.value)} />
      </label>
      {canBeUnknown && (
        <label className="mb-3 flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={form.unknown} onChange={(e) => set("unknown", e.target.checked)} className="h-4 w-4 accent-[var(--ink)]" />
          {ui.nameUnknown}
        </label>
      )}
      <Choice
        label={ui.gender}
        value={form.gender}
        options={[["f", ui.genderF], ["m", ui.genderM], ["u", ui.genderU]]}
        onChange={(g) => set("gender", g)}
      />
      {canBeDeceased && (
        <label className="mb-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.deceased} onChange={(e) => set("deceased", e.target.checked)} className="h-4 w-4 accent-[var(--ink)]" />
          {ui.deceasedInput}
        </label>
      )}
      {more ? (
        <>
          <TextField label={ui.prefixInput} value={form.prefix} max={LIMITS.prefix} onChange={(v) => set("prefix", v)} />
          <TextField label={ui.nicknameInput} value={form.nickname} max={LIMITS.nickname} onChange={(v) => set("nickname", v)} />
          <TextField label={ui.realNameInput} value={form.realName} max={LIMITS.realName} onChange={(v) => set("realName", v)} />
          <TextField label={ui.locationInput} value={form.location} max={LIMITS.location} onChange={(v) => set("location", v)} />
        </>
      ) : (
        <button type="button" onClick={() => setMore(true)} className="mb-3 text-sm text-muted underline underline-offset-2 hover:text-ink">
          + {ui.prefixInput.split(" (")[0]}, {ui.nicknameInput.toLowerCase()}, {ui.locationInput.toLowerCase()}…
        </button>
      )}
      <label className="mb-3 block">
        <span className="mb-1 block text-sm font-medium">{ui.description}</span>
        <textarea className={`${input} min-h-20`} value={form.description} maxLength={LIMITS.description} onChange={(e) => set("description", e.target.value)} />
        <span className="mt-1 block text-xs text-muted">
          {ui.descriptionHint} · {form.description.length}/{LIMITS.description}
        </span>
      </label>
    </>
  );
}

/** What happens to the photo when saving. */
export type PhotoChange = { set: string } | "remove" | null;

export function PhotoPicker({
  d,
  current,
  change,
  onChange,
  label,
}: {
  d: Dictionary;
  current?: string;
  change: PhotoChange;
  onChange: (c: PhotoChange) => void;
  label?: string;
}) {
  const ui = d.ui;
  const id = useId();
  const file = useRef<HTMLInputElement>(null);
  const [error, setError] = useState(false);
  const shown = change === "remove" ? undefined : change ? change.set : current;
  return (
    <div className="mb-4">
      <span className="mb-1.5 block text-sm font-medium">{label ?? ui.photo}</span>
      <div className="flex items-center gap-3">
        {shown ? (
          <img src={shown} alt="" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-line text-2xl text-muted">+</span>
        )}
        <div className="flex flex-wrap gap-2">
          <label htmlFor={id} className="cursor-pointer rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium hover:bg-paper">
            {shown ? ui.changePhoto : ui.choosePhoto}
          </label>
          <input
            ref={file}
            id={id}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setError(false);
              try {
                onChange({ set: await photoToDataUrl(f) });
              } catch {
                setError(true);
              }
              if (file.current) file.current.value = "";
            }}
          />
          {shown && (
            <button type="button" onClick={() => onChange(current ? "remove" : null)} className="rounded-xl px-3 py-2 text-sm text-muted hover:bg-paper hover:text-ink">
              {ui.removePhoto}
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-2 text-sm text-red-800">{ui.errPhoto}</p>}
    </div>
  );
}
