import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { APP_NAME } from "@/lib/brand";
import type { Dictionary } from "@/lib/i18n/types";
import type { Lang } from "@/lib/types";

export function AuthShell({ d, lang, title, children }: { d: Dictionary; lang: Lang; title: string; children: ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-forest px-4 py-10">
      <Leaves />
      <div className="relative mb-6 flex flex-col items-center text-center">
        <Logo size={76} title={APP_NAME} className="rounded-[22px] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)] ring-1 ring-white/10" />
        <p className="mt-4 font-display text-4xl font-semibold tracking-tight text-cream">{APP_NAME}</p>
        <p className="mt-1 text-sm text-leaf-light">{d.ui.tagline}</p>
      </div>
      <section className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-card p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55)]">
        <span aria-hidden className="absolute inset-x-6 top-0 h-1 rounded-b-full bg-gradient-to-r from-leaf-light via-leaf to-peach" />
        <h1 className="mb-5 font-display text-xl text-forest">{title}</h1>
        {children}
      </section>
      <div className="relative mt-6">
        <LangSwitch lang={lang} label={d.ui.language} tone="dark" />
      </div>
    </main>
  );
}

/** Soft leaf shapes in the logo colours behind the auth pages. */
function Leaves() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <span className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-leaf-light/15 blur-2xl" />
      <span className="absolute -right-20 top-1/3 h-72 w-72 rounded-full bg-leaf/15 blur-2xl" />
      <span className="absolute -bottom-28 left-1/4 h-96 w-96 rounded-full bg-peach/10 blur-3xl" />
      <span className="absolute bottom-10 right-1/4 h-24 w-24 rounded-full bg-leaf-light/10" />
      <span className="absolute left-[12%] top-[58%] h-14 w-14 rounded-full bg-leaf/15" />
    </div>
  );
}

export function Field(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const { label, hint, ...input } = props;
  return (
    <label className="mb-4 block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input
        {...input}
        className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base outline-none focus:border-glow focus:ring-2 focus:ring-glow/30"
      />
      {hint && (
        <span aria-live="polite" className={`mt-1 block text-xs ${input["aria-invalid"] === true ? "text-red-700" : "text-muted"}`}>
          {hint}
        </span>
      )}
    </label>
  );
}

export function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) {
  const { variant = "primary", className = "", ...rest } = props;
  const style =
    variant === "primary"
      ? "bg-forest text-cream hover:bg-forest-2"
      : "border border-line bg-white text-ink hover:bg-paper";
  return (
    <button
      {...rest}
      className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${style} ${className}`}
    />
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "error"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`mb-4 rounded-xl px-3 py-2 text-sm ${kind === "error" ? "bg-red-50 text-red-800" : "bg-dad-soft text-dad"}`}
    >
      {children}
    </p>
  );
}
