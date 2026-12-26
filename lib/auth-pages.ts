import "server-only";
import { redirect } from "next/navigation";
import { getUser } from "./session";
import { safeNext } from "./validate";

/** Auth pages: someone already signed in goes straight on (to `next` when it is a safe path here). */
export async function redirectIfSignedIn(next?: unknown) {
  if (await getUser()) redirect(safeNext(next) ?? "/");
}

/** The `?next=` of an auth page, only when it is a safe path on this site. */
export async function nextParam(searchParams: Promise<Record<string, string | string[] | undefined>>): Promise<string | null> {
  const value = (await searchParams).next;
  return safeNext(Array.isArray(value) ? value[0] : value);
}
