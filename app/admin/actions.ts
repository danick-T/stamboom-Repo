"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/session";
import { cleanId } from "@/lib/validate";

/** Block or unblock an account. A blocked account is signed out everywhere. */
export async function setBlocked(formData: FormData) {
  const admin = await requireAdmin(); // checked again here, never trust the page
  const userId = cleanId(formData.get("userId"));
  const blocked = formData.get("blocked") === "true";
  if (!userId || userId === admin.id) return;
  await db.update(schema.user).set({ status: blocked ? "blocked" : "active", updatedAt: new Date() }).where(eq(schema.user.id, userId));
  if (blocked) await db.delete(schema.session).where(eq(schema.session.userId, userId));
  refresh();
}
