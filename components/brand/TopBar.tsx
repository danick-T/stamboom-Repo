import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "./Logo";

/** The light bar with the logo at the top of the friends, profile and admin pages (see docs/style5.png). */
export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2">
        <Link href="/" className="min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-glow">
          <Wordmark size={30} tone="light" />
        </Link>
        <div className="flex items-center gap-3 text-sm text-muted [&_a:hover]:text-forest [&_button:hover]:text-forest">{children}</div>
      </div>
    </header>
  );
}

export const barLink = "underline-offset-2 hover:underline";
