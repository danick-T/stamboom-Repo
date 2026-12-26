"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { LogoutButton } from "@/components/auth/forms";
import { Wordmark } from "@/components/brand/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { dictionaries } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { HeartIcon, ShareIcon, ShieldIcon, TreeIcon, UsersIcon } from "./icons";
import type { AppHeaderProps, NavItem } from "./types";

type UI = (typeof dictionaries)["fr"]["ui"];

type Entry = { key: NavItem; href: string; label: string; icon: ReactNode; count?: number };

/**
 * The light top bar on every signed-in page: logo, the main navigation
 * (icons + labels from xl, icons only below), the tree search when given,
 * the language switch and the account menu.
 */
export function AppHeader({ lang, active, counts, admin, viewerName, search, badge }: AppHeaderProps) {
  const ui = dictionaries[lang].ui;
  const entries: Entry[] = admin
    ? [
        { key: "admin", href: "/admin", label: ui.admin, icon: <ShieldIcon /> },
        { key: "friends", href: "/friends", label: ui.friends, icon: <HeartIcon />, count: counts.friends },
      ]
    : [
        { key: "tree", href: "/", label: ui.myTree, icon: <TreeIcon /> },
        { key: "family", href: "/family", label: ui.navFamily, icon: <UsersIcon /> },
        { key: "friends", href: "/friends", label: ui.friends, icon: <HeartIcon />, count: counts.friends },
        { key: "shared", href: "/shared", label: ui.navShared, icon: <ShareIcon />, count: counts.shared },
      ];

  return (
    // z-30: above the tree's side column (z-20), so the account menu is never hidden behind it.
    <header className="relative z-30 border-b border-line bg-card">
      <div className="flex min-h-[52px] flex-wrap items-center gap-x-2 gap-y-2 px-3 py-2 sm:gap-x-3 sm:px-4">
        <div className="flex min-w-0 shrink items-center gap-2.5">
          <Link href={admin ? "/admin" : "/"} className="min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-glow">
            <Wordmark size={30} tone="light" />
          </Link>
          {badge && <span className="shrink-0">{badge}</span>}
        </div>

        <nav aria-label={ui.mainNav} className="shrink-0 lg:ml-3">
          <ul className="flex items-center gap-0.5 sm:gap-1">
            {entries.map((e) => (
              <li key={e.key}>
                <NavLink entry={e} current={active === e.key} />
              </li>
            ))}
          </ul>
        </nav>

        {search && <div className="order-last flex w-full min-w-0 items-center md:order-none md:ml-auto md:w-auto">{search}</div>}

        <div className={`ml-auto flex shrink-0 items-center gap-2 ${search ? "md:ml-0" : ""}`}>
          <div className="hidden lg:block">
            <LangSwitch lang={lang} label={ui.language} />
          </div>
          <AccountMenu ui={ui} lang={lang} name={viewerName} admin={admin} />
        </div>
      </div>
    </header>
  );
}

function NavLink({ entry, current }: { entry: Entry; current: boolean }) {
  const count = entry.count ?? 0;
  // Below xl only the icon shows: the label (with the count) goes to aria-label and title.
  const spoken = count > 0 ? `${entry.label} (${count})` : entry.label;
  return (
    <Link
      href={entry.href}
      aria-current={current ? "page" : undefined}
      aria-label={spoken}
      title={entry.label}
      className={`relative flex h-9 items-center gap-2 rounded-full px-2.5 text-[13px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-glow xl:px-3.5 ${
        current ? "bg-leaf-light/60 text-forest" : "text-muted hover:bg-paper hover:text-forest"
      }`}
    >
      {entry.icon}
      <span aria-hidden className="hidden whitespace-nowrap xl:inline">
        {entry.label}
      </span>
      {count > 0 && (
        <span
          aria-hidden
          className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-peach px-1 text-[11px] font-bold leading-none text-forest ring-2 ring-card xl:static xl:ring-0"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

/** Initials button with the profile, admin, language (small screens) and log out. */
function AccountMenu({ ui, lang, name, admin }: { ui: UI; lang: Lang; name: string; admin: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof globalThis.Node && box.current?.contains(e.target))) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const letters =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?";
  const item = "flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-paper";

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={ui.accountMenu}
        title={name}
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-forest font-display text-[13px] font-semibold text-cream hover:bg-forest-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow"
      >
        {letters}
      </button>
      {open && (
        <div id={menuId} className="absolute right-0 top-full z-40 mt-2 w-60 rounded-2xl border border-line bg-card p-1.5 shadow-lg">
          <p className="truncate px-3 pb-1.5 pt-1 text-xs text-muted">{name}</p>
          <Link href="/profile" className={item}>
            {ui.profileLink}
          </Link>
          {admin && (
            <Link href="/admin" className={item}>
              {ui.admin}
            </Link>
          )}
          {/* The bar hides the language switch below lg: it lives here instead. */}
          <div className="px-3 py-2 lg:hidden">
            <LangSwitch lang={lang} label={ui.language} />
          </div>
          <div className="my-1 border-t border-line" />
          <LogoutButton label={ui.logout} className={`${item} text-mom`} />
        </div>
      )}
    </div>
  );
}
