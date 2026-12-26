"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { dictionaries } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { Button, Field, Notice } from "./AuthShell";
import { NameFields, UsernameField } from "./ProfileForm";

type Err = { status?: number; code?: string } | null | undefined;

function errorText(ui: (typeof dictionaries)["fr"]["ui"], error: Err) {
  if (!error) return null;
  if (error.status === 429) return ui.errorTooMany;
  if (error.code === "EMAIL_NOT_VERIFIED") return ui.errorNotVerified;
  if (error.code === "INVALID_EMAIL_OR_PASSWORD" || error.code === "INVALID_USERNAME_OR_PASSWORD") return ui.errorCredentials;
  if (error.code === "USERNAME_IS_ALREADY_TAKEN") return ui.usernameTaken;
  if (error.code?.startsWith("USERNAME_") || error.code === "INVALID_USERNAME") return ui.usernameChars;
  if (error.code === "PROFILE_REQUIRED") return ui.errorProfileRequired;
  return ui.errorGeneric;
}

function GoogleButton({ label, soon, next }: { label: string; soon?: string; next?: string | null }) {
  const [busy, setBusy] = useState(false);
  return (
    <>
    <Button
      type="button"
      variant="ghost"
      disabled={busy || !!soon}
      aria-describedby={soon ? "google-soon" : undefined}
      className={soon ? "cursor-not-allowed grayscale" : ""}
      onClick={async () => {
        setBusy(true);
        await authClient.signIn.social({ provider: "google", callbackURL: next ?? "/" });
      }}
    >
      <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z" />
      </svg>
      {label}
    </Button>
    {soon && (
      <p id="google-soon" className="mt-1.5 text-center text-xs text-muted">
        {soon}
      </p>
    )}
    </>
  );
}

function Divider({ label }: { label: string }) {
  return (
    <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-muted">
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** `?next=` for the other auth pages; `next` was already checked with safeNext on the server. */
const withNext = (path: string, next?: string | null) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

export function LoginForm({ lang, google, next }: { lang: Lang; google: "open" | "soon" | "off"; next?: string | null }) {
  const ui = dictionaries[lang].ui;
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const id = String(form.get("identifier")).trim();
    const password = String(form.get("password"));
    // An @ in the middle means an email address; otherwise it is a username.
    const { error } = /.@./.test(id)
      ? await authClient.signIn.email({ email: id, password })
      : await authClient.signIn.username({ username: id.replace(/^@/, ""), password });
    setBusy(false);
    if (error) return setError(errorText(ui, error));
    router.push(next ?? "/");
    router.refresh();
  }

  return (
    <>
      {params.get("reset") === "1" && <Notice>{ui.passwordChanged}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {google !== "off" && (
        <>
          <GoogleButton label={ui.continueWithGoogle} soon={google === "soon" ? ui.googleSoon : undefined} next={next} />
          <Divider label={ui.or} />
        </>
      )}
      <form onSubmit={submit}>
        <Field label={ui.emailOrUsername} name="identifier" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
        <Field label={ui.password} name="password" type="password" autoComplete="current-password" required />
        <div className="-mt-2 mb-4 text-right">
          <Link href="/forgot-password" className="text-sm text-muted underline-offset-2 hover:underline">
            {ui.forgotPassword}
          </Link>
        </div>
        <Button type="submit" disabled={busy}>
          {ui.login}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">
        {ui.noAccount}{" "}
        <Link href={withNext("/register", next)} className="font-semibold text-ink underline-offset-2 hover:underline">
          {ui.register}
        </Link>
      </p>
    </>
  );
}

export function RegisterForm({ lang, google, next }: { lang: Lang; google: "open" | "soon" | "off"; next?: string | null }) {
  const ui = dictionaries[lang].ui;
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== password;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (password !== confirm) return setError(ui.passwordMismatch);
    const form = new FormData(e.currentTarget);
    const firstName = String(form.get("firstName")).trim();
    const lastName = String(form.get("lastName")).trim();
    setBusy(true);
    setError(null);
    const { error } = await authClient.signUp.email({
      // The server builds the full name from the two parts again.
      name: `${firstName} ${lastName}`,
      firstName,
      lastName,
      username: username.trim().replace(/^@/, "").toLowerCase(),
      email: String(form.get("email")).trim(),
      password,
      // The link in the confirmation email comes back here.
      callbackURL: next ?? "/",
    });
    setBusy(false);
    if (error) return setError(errorText(ui, error));
    router.push(withNext("/check-email", next));
  }

  return (
    <>
      {error && <Notice kind="error">{error}</Notice>}
      {google !== "off" && (
        <>
          <GoogleButton label={ui.continueWithGoogle} soon={google === "soon" ? ui.googleSoon : undefined} next={next} />
          <Divider label={ui.or} />
        </>
      )}
      <form onSubmit={submit}>
        <NameFields ui={ui} />
        <UsernameField ui={ui} value={username} onChange={setUsername} />
        <Field label={ui.email} name="email" type="email" autoComplete="email" required />
        <Field
          label={ui.password}
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint={ui.passwordHint}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Field
          label={ui.passwordConfirm}
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          aria-invalid={mismatch}
          hint={mismatch ? ui.passwordMismatch : undefined}
        />
        <Button type="submit" disabled={busy}>
          {ui.register}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">
        {ui.haveAccount}{" "}
        <Link href={withNext("/login", next)} className="font-semibold text-ink underline-offset-2 hover:underline">
          {ui.login}
        </Link>
      </p>
    </>
  );
}

export function ForgotForm({ lang }: { lang: Lang }) {
  const ui = dictionaries[lang].ui;
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({
      email: String(form.get("email")).trim(),
      redirectTo: "/reset-password",
    });
    setBusy(false);
    if (error && error.status === 429) return setError(ui.errorTooMany);
    setSent(true);
  }

  return (
    <>
      {sent && <Notice>{ui.resetSent}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {!sent && (
        <form onSubmit={submit}>
          <Field label={ui.email} name="email" type="email" autoComplete="email" required />
          <Button type="submit" disabled={busy}>
            {ui.sendResetLink}
          </Button>
        </form>
      )}
      <p className="mt-5 text-center text-sm">
        <Link href="/login" className="text-muted underline-offset-2 hover:underline">
          {ui.login}
        </Link>
      </p>
    </>
  );
}

export function ResetForm({ lang }: { lang: Lang }) {
  const ui = dictionaries[lang].ui;
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const [error, setError] = useState<string | null>(params.get("error") ? ui.errorGeneric : null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token) return setError(ui.errorGeneric);
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: String(form.get("password")), token });
    setBusy(false);
    if (error) return setError(errorText(ui, error));
    router.push("/login?reset=1");
  }

  return (
    <>
      {error && <Notice kind="error">{error}</Notice>}
      <form onSubmit={submit}>
        <Field label={ui.newPassword} name="password" type="password" autoComplete="new-password" required minLength={8} hint={ui.passwordHint} />
        <Button type="submit" disabled={busy || !token}>
          {ui.setNewPassword}
        </Button>
      </form>
    </>
  );
}

export function LogoutButton({ label, className = "" }: { label: string; className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      {label}
    </button>
  );
}
