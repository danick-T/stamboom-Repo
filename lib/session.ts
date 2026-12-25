import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { canUseSite, isAdmin } from "./access";
import { auth } from "./auth";

/** The signed-in user, read fresh from the database (or null). */
export async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

/** Use at the top of every page or action: signed in, email confirmed, not blocked. */
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (!canUseSite(user)) redirect("/pending");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdmin(user)) redirect("/");
  return user;
}
