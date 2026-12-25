"use server";

import { APIError } from "better-auth/api";
import { and, eq, ne } from "drizzle-orm";
import { headers } from "next/headers";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { cleanPersonName, cleanUsername, fullName } from "@/lib/profile";
import { requireAccount } from "@/lib/session";

export type ProfileResult = { ok: true } | { ok: false; error: "firstName" | "lastName" | "username" | "taken" | "generic" };

/** Set (or change) your username and your first and last name. */
export async function saveProfile(input: { username: unknown; firstName: unknown; lastName: unknown }): Promise<ProfileResult> {
  const me = await requireAccount();
  const firstName = cleanPersonName(input.firstName);
  if (!firstName) return { ok: false, error: "firstName" };
  const lastName = cleanPersonName(input.lastName);
  if (!lastName) return { ok: false, error: "lastName" };
  const username = cleanUsername(input.username);
  if (!username) return { ok: false, error: "username" };

  const [taken] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(and(eq(schema.user.username, username), ne(schema.user.id, me.id)))
    .limit(1);
  if (taken) return { ok: false, error: "taken" };

  try {
    // Through Better Auth, so the username plugin checks it again and the session is refreshed.
    await auth.api.updateUser({ headers: await headers(), body: { username, firstName, lastName, name: fullName(firstName, lastName) } });
  } catch (e) {
    if (e instanceof APIError && e.body?.code === "USERNAME_IS_ALREADY_TAKEN") return { ok: false, error: "taken" };
    // Two people saving the same name at once: the unique index refuses the second.
    if (String((e as { message?: string })?.message ?? "").includes("unique")) return { ok: false, error: "taken" };
    console.error("saveProfile failed", e);
    return { ok: false, error: "generic" };
  }
  return { ok: true };
}
