"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LANG_COOKIE, LANG_NAMES } from "@/lib/i18n";
import { LANGS, type Lang } from "@/lib/types";

export function LangSwitch({ lang, label }: { lang: Lang; label: string }) {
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
        className="rounded-lg border border-line bg-card px-2 py-1.5 text-sm text-ink focus:outline-2 focus:outline-glow"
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
