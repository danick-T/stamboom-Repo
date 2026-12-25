import type { ReactNode } from "react";
import { LangSwitch } from "@/components/LangSwitch";
import type { Dictionary } from "@/lib/i18n/types";
import type { Lang } from "@/lib/types";

export function AuthShell({ d, lang, title, children }: { d: Dictionary; lang: Lang; title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="mb-6 text-center">
        <TreeMark />
        <p className="mt-3 font-display text-3xl text-ink">{d.ui.appName}</p>
        <p className="text-sm text-muted">{d.ui.tagline}</p>
      </div>
      <section className="w-full max-w-sm rounded-2xl border border-line bg-card p-6 shadow-[0_10px_40px_-20px_rgba(60,40,20,0.35)]">
        <h1 className="mb-5 font-display text-xl">{title}</h1>
        {children}
      </section>
      <div className="mt-6">
        <LangSwitch lang={lang} label={d.ui.language} />
      </div>
    </main>
  );
}

function TreeMark() {
  return (
    <svg viewBox="0 0 64 64" className="mx-auto h-12 w-12" aria-hidden>
      <circle cx="32" cy="10" r="7" fill="var(--self)" />
      <circle cx="12" cy="34" r="7" fill="var(--mom)" />
      <circle cx="52" cy="34" r="7" fill="var(--dad)" />
      <circle cx="32" cy="56" r="6" fill="var(--ink)" />
      <path d="M32 17v16M32 33 12 34M32 33l20 1M32 33v17" stroke="var(--line)" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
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
      ? "bg-ink text-paper hover:bg-ink/90"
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
