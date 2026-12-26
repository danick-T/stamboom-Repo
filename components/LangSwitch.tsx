"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { LANG_COOKIE, LANG_NAMES } from "@/lib/i18n";
import { LANGS, type Lang } from "@/lib/types";

/** FR | NL | EN | IT, as in docs/style5.png. tone "dark": on the green login background. */
export function LangSwitch({ lang, label, tone = "light" }: { lang: Lang; label: string; tone?: "light" | "dark" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  // Show the new choice at once; the texts follow when the page has refreshed.
  const [shown, setShown] = useOptimistic(lang);
  const dark = tone === "dark";
  return (
    <div
      role="group"
      aria-label={label}
      aria-busy={pending}
      className={`inline-flex shrink-0 rounded-full border p-0.5 text-[11px] font-semibold ${dark ? "border-white/15 bg-white/10" : "border-line bg-paper"}`}
    >
      {LANGS.map((l) => {
        const on = l === shown;
        return (
          <button
            key={l}
            type="button"
            lang={l}
            title={LANG_NAMES[l]}
            aria-label={LANG_NAMES[l]}
            aria-pressed={on}
            onClick={() => {
              if (on) return;
              document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
              start(() => {
                setShown(l);
                router.refresh();
              });
            }}
            className={`rounded-full px-2 py-1 uppercase tracking-wide transition focus-visible:outline-2 focus-visible:outline-glow ${
              on
                ? dark
                  ? "bg-cream text-forest"
                  : "bg-forest text-cream shadow-sm"
                : dark
                  ? "text-cream/80 hover:text-cream"
                  : "text-muted hover:text-forest"
            }`}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}
