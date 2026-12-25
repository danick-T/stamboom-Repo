"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { mails } from "@/lib/email";
import { requireAdmin } from "@/lib/session";

const STATUSES = ["approved", "rejected", "pending"] as const;

export async function setStatus(formData: FormData) {
  const admin = await requireAdmin(); // checked again here, never trust the page
  const userId = String(formData.get("userId") ?? "");
  const status = String(formData.get("status") ?? "") as (typeof STATUSES)[number];
  if (!userId || !STATUSES.includes(status) || userId === admin.id) return;

  const [target] = await db.select().from(schema.user).where(eq(schema.user.id, userId)).limit(1);
  if (!target) return;
  await db.update(schema.user).set({ status, updatedAt: new Date() }).where(eq(schema.user.id, userId));
  if (status !== "approved") {
    // Signed-in devices lose access right away.
    await db.delete(schema.session).where(eq(schema.session.userId, userId));
  }
  if (status === "approved" && target.status !== "approved") await mails.approved(target.email, target.lang);
  revalidatePath("/admin");
}
