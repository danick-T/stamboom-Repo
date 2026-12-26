"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LANG_COOKIE, LANG_NAMES } from "@/lib/i18n";
import { LANGS, type Lang } from "@/lib/types";

/** tone "dark": on the green bars and backgrounds. */
export function LangSwitch({ lang, label, tone = "light" }: { lang: Lang; label: string; tone?: "light" | "dark" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="inline-flex items-center gap-2 text-sm text-muted">
      <span className="sr-only">{label}</span>
      <select
        value={lang}
        disabled={pending}
        aria-label={label}
        onChange={(e) => {
          document.cookie = `${LANG_COOKIE}=${e.target.value}; path=/; max-age=31536000; samesite=lax`;
          start(() => router.refresh());
        }}
        className={`rounded-lg border px-2 py-1.5 text-sm focus:outline-2 focus:outline-glow ${tone === "dark" ? "border-white/15 bg-white/10 text-cream [&>option]:text-ink" : "border-line bg-card text-ink"}`}
      >
        {LANGS.map((l) => (
          <option key={l} value={l}>
            {LANG_NAMES[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
