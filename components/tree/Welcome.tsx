"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { createMyTree } from "@/app/actions/tree";
import { AuthShell, Notice } from "@/components/auth/AuthShell";
import { LogoutButton } from "@/components/auth/forms";
import { Choice } from "@/components/ui/Modal";
import { dictionaries } from "@/lib/i18n";
import type { Gender, Lang } from "@/lib/types";
import { LIMITS } from "@/lib/validate";

/** First visit: make your own tree, with yourself in the middle. */
export function Welcome({ lang, defaultName }: { lang: Lang; defaultName: string }) {
  const d = dictionaries[lang];
  const ui = d.ui;
  const [name, setName] = useState(defaultName);
  const [gender, setGender] = useState<Gender>();
  const [error, setError] = useState(false);
  const [busy, start] = useTransition();
  return (
    <AuthShell d={d} lang={lang} title={ui.welcomeTitle}>
      <p className="mb-4 text-sm text-muted">{ui.welcomeBody}</p>
      <label className="mb-4 block">
        <span className="mb-1 block text-sm font-medium">{ui.nameInput}</span>
        <input
          value={name}
          maxLength={LIMITS.name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base outline-none focus:border-glow focus:ring-2 focus:ring-glow/30"
        />
      </label>
      <Choice label={ui.gender} value={gender} options={[["f", ui.genderF], ["m", ui.genderM], ["u", ui.genderU]]} onChange={setGender} />
      {error && <Notice kind="error">{ui.errorGeneric}</Notice>}
      <button
        type="button"
        disabled={!name.trim() || !gender || busy}
        onClick={() =>
          start(async () => {
            const r = await createMyTree({ name, gender });
            if (!r.ok) setError(true);
          })
        }
        className="w-full rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-forest-2 disabled:opacity-50"
      >
        {busy ? ui.saving : ui.createTree}
      </button>
      <p className="mt-4 text-center text-sm text-muted">
        <Link href="/friends" className="underline underline-offset-2 hover:text-ink">
          {ui.skipTree}
        </Link>
        <span className="mt-0.5 block text-xs">{ui.skipTreeHint}</span>
      </p>
      <LogoutButton label={ui.logout} className="mt-3 w-full text-center text-sm text-muted underline-offset-2 hover:underline" />
    </AuthShell>
  );
}
