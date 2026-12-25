/** Who may see what. Pure functions, so they can be tested. */
export type AccessUser = { emailVerified: boolean; status?: string | null; role?: string | null };

/** Blocked by the admin. ("rejected" is the older word for it.) */
export function isBlocked(user: AccessUser): boolean {
  return user.status === "blocked" || user.status === "rejected";
}

/** May use the site at all: email confirmed and not blocked. */
export function canUseSite(user: AccessUser | null | undefined): boolean {
  return !!user && user.emailVerified && !isBlocked(user);
}

export function isAdmin(user: AccessUser | null | undefined): boolean {
  return canUseSite(user) && user!.role === "admin";
}

/** Admins manage accounts; they have no family tree of their own. */
export function canOwnTree(user: AccessUser): boolean {
  return user.role !== "admin";
}

/** A tree is seen by its owner and by accepted friends. */
export function canViewTree(viewerId: string, ownerId: string, friends: boolean): boolean {
  return viewerId === ownerId || friends;
}

/** Only the owner changes a tree. */
export function canEditTree(viewerId: string, ownerId: string): boolean {
  return viewerId === ownerId;
}
