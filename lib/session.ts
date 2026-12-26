import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { canUseSite, isAdmin } from "./access";
import { auth } from "./auth";

/** The signed-in user, read fresh from the database (or null). */
export async function getUser() {
  // headers() first: it marks the page as dynamic before Better Auth is started,
  // so the build never starts it while trying to pre-render a page.
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
}

/** Signed in, email confirmed and not blocked; a username may still be missing. */
export async function requireAccount() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (!canUseSite(user)) redirect("/pending");
  return user;
}

/** Use at the top of every page or action: also has a username (older accounts pick one first). */
export async function requireUser() {
  const user = await requireAccount();
  if (!user.username) redirect("/profile");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdmin(user)) redirect("/");
  return user;
}
