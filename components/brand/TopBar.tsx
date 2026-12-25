import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "./Logo";

/** The green bar with the logo at the top of the friends and admin pages. */
export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="bg-forest text-cream shadow-[0_6px_20px_-12px_rgba(15,69,55,0.8)]">
      <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
        <Link href="/" className="min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-peach">
          <Wordmark size={34} />
        </Link>
        <div className="flex items-center gap-3 text-sm text-cream/85 [&_a:hover]:text-cream [&_button:hover]:text-cream">{children}</div>
      </div>
    </header>
  );
}

export const barLink = "underline-offset-2 hover:underline";
