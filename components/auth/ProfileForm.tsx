"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { saveProfile } from "@/app/actions/profile";
import { authClient } from "@/lib/auth-client";
import { dictionaries } from "@/lib/i18n";
import { NAME_MAX, USERNAME_MAX, usernameProblem } from "@/lib/profile";
import type { Lang } from "@/lib/types";
import { Button, Field, Notice } from "./AuthShell";

type UI = (typeof dictionaries)["fr"]["ui"];

const normalize = (v: string) => v.trim().replace(/^@/, "").toLowerCase();

/** Username input that says while typing whether the name is free. */
export function UsernameField({ ui, value, onChange, current }: { ui: UI; value: string; onChange: (v: string) => void; current?: string }) {
  const [check, setCheck] = useState<{ name: string; available: boolean } | null>(null);
  const name = normalize(value);
  const problem = value ? usernameProblem(value) : null;

  useEffect(() => {
    if (!name || usernameProblem(name) || name === current) return;
    let live = true;
    const t = setTimeout(async () => {
      const { data } = await authClient.isUsernameAvailable({ username: name });
      if (live) setCheck({ name, available: !!data?.available });
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [name, current]);

  let status: { text: string; tone: "muted" | "ok" | "bad" };
  if (!value) status = { text: ui.usernameHint, tone: "muted" };
  else if (problem) status = { text: problem === "short" ? ui.usernameShort : problem === "long" ? ui.usernameLong : ui.usernameChars, tone: "bad" };
  else if (name === current) status = { text: ui.usernameYours, tone: "ok" };
  else if (check?.name === name) status = check.available ? { text: ui.usernameFree, tone: "ok" } : { text: ui.usernameTaken, tone: "bad" };
  else status = { text: ui.usernameChecking, tone: "muted" };

  return (
    <label className="mb-4 block">
      <span className="mb-1 block text-sm font-medium">{ui.username}</span>
      <span className="flex items-center rounded-xl border border-line bg-white focus-within:border-glow focus-within:ring-2 focus-within:ring-glow/30">
        <span className="pl-3 text-muted" aria-hidden>
          @
        </span>
        <input
          name="username"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\s/g, ""))}
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={USERNAME_MAX + 1}
          aria-invalid={status.tone === "bad"}
          aria-describedby="username-status"
          className="w-full rounded-xl bg-transparent px-1.5 py-2.5 text-base outline-none"
        />
      </span>
      <span
        id="username-status"
        aria-live="polite"
        className={`mt-1 block text-xs ${status.tone === "ok" ? "text-dad" : status.tone === "bad" ? "text-red-700" : "text-muted"}`}
      >
        {status.text}
      </span>
    </label>
  );
}

/** First and last name side by side. */
export function NameFields({ ui, initial }: { ui: UI; initial?: { firstName: string; lastName: string } }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label={ui.firstName} name="firstName" autoComplete="given-name" required maxLength={NAME_MAX} defaultValue={initial?.firstName} />
      <Field label={ui.lastName} name="lastName" autoComplete="family-name" required maxLength={NAME_MAX} defaultValue={initial?.lastName} />
    </div>
  );
}

export function ProfileForm({
  lang,
  initial,
  first,
  next = null,
}: {
  lang: Lang;
  initial: { username: string; firstName: string; lastName: string };
  first: boolean;
  /** Where to go after saving (a checked path on this site, e.g. back to a join link). */
  next?: string | null;
}) {
  const ui = dictionaries[lang].ui;
  const router = useRouter();
  const [username, setUsername] = useState(initial.username);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const r = await saveProfile({ username, firstName: form.get("firstName"), lastName: form.get("lastName") });
    setBusy(false);
    if (!r.ok) {
      const messages = { firstName: ui.errorFirstName, lastName: ui.errorLastName, username: ui.usernameChars, taken: ui.usernameTaken, generic: ui.errorGeneric };
      return setError(messages[r.error]);
    }
    router.push(next ?? "/");
    router.refresh();
  }

  return (
    <>
      <p className="-mt-2 mb-5 text-sm text-muted">{ui.profileIntro}</p>
      {error && <Notice kind="error">{error}</Notice>}
      <form onSubmit={submit}>
        <NameFields ui={ui} initial={initial} />
        <UsernameField ui={ui} value={username} onChange={setUsername} current={initial.username || undefined} />
        <Button type="submit" disabled={busy}>
          {first ? ui.profileContinue : ui.save}
        </Button>
      </form>
    </>
  );
}
