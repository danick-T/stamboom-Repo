"use client";

import { useState, type FormEvent } from "react";
import { removeProfilePhoto, saveAbout, setProfilePhoto } from "@/app/actions/profile";
import { Button, Field, Notice } from "@/components/auth/AuthShell";
import { PhotoPicker, type PhotoChange } from "@/components/tree/PersonFields";
import { dictionaries } from "@/lib/i18n";
import { ABOUT_MAX, ageFrom, type About } from "@/lib/profile";
import type { Lang } from "@/lib/types";

type Values = { birthDate: string; school: string; city: string; bio: string };

const fromAbout = (a: About): Values => ({ birthDate: a.birthDate ?? "", school: a.school ?? "", city: a.city ?? "", bio: a.bio ?? "" });

/** The optional "about me": profile picture, birth date, school, city and a short bio. */
export function AboutForm({
  lang,
  userId,
  initial,
  photoVersion,
  minDate,
  maxDate,
}: {
  lang: Lang;
  userId: string;
  initial: About;
  /** updatedAt of the current profile picture (ms), or null when there is none. */
  photoVersion: number | null;
  /** Earliest and latest birth date the date picker offers ("YYYY-MM-DD"). */
  minDate: string;
  maxDate: string;
}) {
  const d = dictionaries[lang];
  const ui = d.ui;
  const [values, setValues] = useState<Values>(() => fromAbout(initial));
  const [version, setVersion] = useState(photoVersion);
  const [photo, setPhoto] = useState<PhotoChange>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const current = version !== null ? `/api/avatar/${userId}?v=${version}` : undefined;
  const age = ageFrom(values.birthDate);

  const set = (k: keyof Values, v: string) => {
    setValues((old) => ({ ...old, [k]: v }));
    setSaved(false);
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const r = await saveAbout(values);
      if (!r.ok) {
        const label = { birthDate: ui.birthDate, school: ui.school, city: ui.city, bio: ui.bio, generic: "" }[r.error];
        return setError(r.error === "generic" ? ui.errorGeneric : r.error === "birthDate" ? ui.errorBirthDate : `${label}: ${ui.errorTooLong}`);
      }
      if (photo === "remove") {
        const p = await removeProfilePhoto();
        if (!p.ok) return setError(ui.errorGeneric);
        setVersion(null);
      } else if (photo) {
        const p = await setProfilePhoto(photo.set);
        if (!p.ok) return setError(p.error === "photo" ? ui.errPhoto : ui.errorGeneric);
        setVersion(p.version);
      }
      setPhoto(null);
      setSaved(true);
    } catch {
      setError(ui.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <p className="-mt-2 mb-5 text-sm text-muted">{ui.aboutHint}</p>
      {error && <Notice kind="error">{error}</Notice>}
      {saved && <Notice>{ui.profileSaved}</Notice>}

      <PhotoPicker
        d={d}
        label={d.ui.profilePhoto}
        current={current}
        change={photo}
        onChange={(c) => {
          setPhoto(c);
          setSaved(false);
        }}
      />

      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field
          label={ui.birthDate}
          name="birthDate"
          type="date"
          min={minDate}
          max={maxDate}
          value={values.birthDate}
          onChange={(e) => set("birthDate", e.target.value)}
          hint={age !== null ? `${ui.ageYears(age)} · ${ui.birthDateHint}` : ui.birthDateHint}
        />
        <Field
          label={ui.city}
          name="city"
          autoComplete="address-level2"
          maxLength={ABOUT_MAX.city}
          value={values.city}
          onChange={(e) => set("city", e.target.value)}
          hint={ui.cityHint}
        />
      </div>
      <Field label={ui.school} name="school" maxLength={ABOUT_MAX.school} value={values.school} onChange={(e) => set("school", e.target.value)} />

      <label className="mb-5 block">
        <span className="mb-1 block text-sm font-medium">{ui.bio}</span>
        <textarea
          name="bio"
          rows={4}
          maxLength={ABOUT_MAX.bio}
          value={values.bio}
          onChange={(e) => set("bio", e.target.value)}
          className="min-h-24 w-full resize-y rounded-xl border border-line bg-white px-3 py-2.5 text-base outline-none focus:border-glow focus:ring-2 focus:ring-glow/30"
        />
        <span className="mt-1 block text-right text-xs text-muted" aria-live="polite">
          {values.bio.length}/{ABOUT_MAX.bio}
        </span>
      </label>

      <Button type="submit" disabled={busy}>
        {busy ? ui.saving : ui.save}
      </Button>
    </form>
  );
}
