import type { ReactNode } from "react";
import type { Lang } from "@/lib/types";

/** Shared with the client: the same shape as NavCounts in lib/nav.ts (server-only). */
export type NavBadges = { friends: number; shared: number };

export type NavItem = "tree" | "family" | "friends" | "shared" | "admin";

export type AppHeaderProps = {
  lang: Lang;
  /** Which nav item is highlighted; null on pages outside the nav (e.g. the profile). */
  active: NavItem | null;
  counts: NavBadges;
  /** Admins have no tree: they see Admin + Friends instead of the tree items. */
  admin: boolean;
  /** The signed-in user's name, for the initials on the account menu. */
  viewerName: string;
  /** Only on tree pages: the search for people in that tree. */
  search?: ReactNode;
  /** A small label next to the logo, such as "Lecture seule". */
  badge?: ReactNode;
};
