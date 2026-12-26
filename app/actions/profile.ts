"use server";

import { APIError } from "better-auth/api";
import { and, eq, ne } from "drizzle-orm";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { cleanAbout, cleanPersonName, cleanUsername, fullName, type AboutField } from "@/lib/profile";
import { requireAccount, requireUser } from "@/lib/session";
import { cleanPhoto } from "@/lib/validate";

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

export type AboutResult = { ok: true } | { ok: false; error: AboutField | "generic" };

/** The optional "about me": birth date, school, city and a short bio. Empty fields are cleared. */
export async function saveAbout(input: unknown): Promise<AboutResult> {
  const me = await requireUser();
  const about = cleanAbout(input);
  if (!about.ok) return { ok: false, error: about.field };
  try {
    await db.update(schema.user).set({ ...about.value, updatedAt: new Date() }).where(eq(schema.user.id, me.id));
  } catch (e) {
    console.error("saveAbout failed", e);
    return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true };
}

export type PhotoResult = { ok: true; version: number } | { ok: false; error: "photo" | "generic" };

/** Set your own profile picture (a small JPEG/PNG/WebP data URL, checked byte by byte). */
export async function setProfilePhoto(dataUrl: unknown): Promise<PhotoResult> {
  const me = await requireUser();
  const photo = cleanPhoto(dataUrl);
  if (!photo) return { ok: false, error: "photo" };
  const updatedAt = new Date();
  try {
    await db
      .insert(schema.profilePhoto)
      .values({ userId: me.id, mime: photo.mime, data: photo.data, updatedAt })
      .onConflictDoUpdate({ target: schema.profilePhoto.userId, set: { mime: photo.mime, data: photo.data, updatedAt } });
  } catch (e) {
    console.error("setProfilePhoto failed", e);
    return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true, version: updatedAt.getTime() };
}

/** Remove your profile picture: the trees show your initials again. */
export async function removeProfilePhoto(): Promise<{ ok: true } | { ok: false; error: "generic" }> {
  const me = await requireUser();
  try {
    await db.delete(schema.profilePhoto).where(eq(schema.profilePhoto.userId, me.id));
  } catch (e) {
    console.error("removeProfilePhoto failed", e);
    return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true };
}
