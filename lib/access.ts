/** Who may see what. Pure functions, so they can be tested. */
export type AccessUser = { emailVerified: boolean; status?: string | null; role?: string | null };

export function canViewTree(user: AccessUser | null | undefined): boolean {
  return !!user && user.emailVerified && user.status === "approved";
}

export function isAdmin(user: AccessUser | null | undefined): boolean {
  return canViewTree(user) && user!.role === "admin";
}
