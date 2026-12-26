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

/** Rights of a linked account in someone's tree. */
export type MemberRole = "viewer" | "editor";
/** What someone is to a tree: its owner, a linked member, or a friend of the owner. */
export type TreeRole = "owner" | "editor" | "viewer" | "friend";

export function treeRole(
  viewerId: string,
  ownerId: string,
  { member = null, friends = false }: { member?: MemberRole | null; friends?: boolean } = {},
): TreeRole | null {
  if (viewerId === ownerId) return "owner";
  if (member === "editor") return "editor";
  if (member === "viewer") return "viewer";
  return friends ? "friend" : null;
}

/** Owner, linked members and the owner's friends may look. */
export const canViewRole = (role: TreeRole | null): boolean => role !== null;
/** Owner and editors may add and change people. */
export const canEditRole = (role: TreeRole | null): boolean => role === "owner" || role === "editor";
/** Only the owner deletes people, makes invites, changes rights and unlinks accounts. */
export const canManageRole = (role: TreeRole | null): boolean => role === "owner";

/** A tree is seen by its owner, its linked members and the owner's accepted friends. */
export function canViewTree(viewerId: string, ownerId: string, friends: boolean, member: MemberRole | null = null): boolean {
  return canViewRole(treeRole(viewerId, ownerId, { member, friends }));
}

/** The owner and editors change a tree. */
export function canEditTree(viewerId: string, ownerId: string, member: MemberRole | null = null): boolean {
  return canEditRole(treeRole(viewerId, ownerId, { member }));
}

/** Someone's profile (photo, age, school, city, bio): themselves, friends, and people who share a tree with them. */
export function canSeeProfile(viewerId: string, targetId: string, { friends = false, sharedTree = false } = {}): boolean {
  return viewerId === targetId || friends || sharedTree;
}

/** Admins manage accounts and do not join trees. */
export const canJoinTree = (user: AccessUser): boolean => canUseSite(user) && canOwnTree(user);
