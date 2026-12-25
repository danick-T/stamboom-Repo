"use server";

import { and, eq, or, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, schema } from "@/db";
import { canUseSite } from "@/lib/access";
import { mails } from "@/lib/email";
import { requireUser } from "@/lib/session";
import { cleanId } from "@/lib/validate";

const { user: users, friendship } = schema;

export type FoundUser = {
  id: string;
  name: string;
  state: "none" | "self" | "friends" | "sent" | "received";
  requestId?: string;
};

async function between(a: string, b: string) {
  const [row] = await db
    .select()
    .from(friendship)
    .where(
      or(
        and(eq(friendship.requesterId, a), eq(friendship.addresseeId, b)),
        and(eq(friendship.requesterId, b), eq(friendship.addresseeId, a)),
      ),
    )
    .limit(1);
  return row ?? null;
}

/** Only an exact email address finds someone, so nobody can browse all accounts. */
export async function searchUser(email: unknown): Promise<FoundUser | null> {
  const me = await requireUser();
  if (typeof email !== "string") return null;
  const wanted = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(wanted) || wanted.length > 200) return null;
  const [found] = await db.select().from(users).where(eq(sql`lower(${users.email})`, wanted)).limit(1);
  if (!found || !canUseSite(found)) return null;
  if (found.id === me.id) return { id: found.id, name: found.name, state: "self" };
  const link = await between(me.id, found.id);
  const state: FoundUser["state"] = !link
    ? "none"
    : link.status === "accepted"
      ? "friends"
      : link.requesterId === me.id
        ? "sent"
        : "received";
  return { id: found.id, name: found.name, state, requestId: link?.id };
}

export async function sendFriendRequest(userId: unknown): Promise<{ ok: boolean }> {
  const me = await requireUser();
  const id = cleanId(userId);
  if (!id || id === me.id) return { ok: false };
  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!target || !canUseSite(target)) return { ok: false };
  const link = await between(me.id, id);
  if (link) {
    // They had already asked me: that is a yes.
    if (link.status === "pending" && link.addresseeId === me.id) {
      await db.update(friendship).set({ status: "accepted" }).where(eq(friendship.id, link.id));
      refresh();
    }
    return { ok: true };
  }
  await db.insert(friendship).values({ id: crypto.randomUUID(), requesterId: me.id, addresseeId: id });
  await mails.friendRequest(target.email, target.lang, me.name);
  refresh();
  return { ok: true };
}

/** Accept or decline a request I received. A declined request is removed. */
export async function answerFriendRequest(requestId: unknown, accept: boolean): Promise<{ ok: boolean }> {
  const me = await requireUser();
  const id = cleanId(requestId);
  if (!id) return { ok: false };
  const mine = and(eq(friendship.id, id), eq(friendship.addresseeId, me.id), eq(friendship.status, "pending"));
  if (accept) await db.update(friendship).set({ status: "accepted" }).where(mine);
  else await db.delete(friendship).where(mine);
  refresh();
  return { ok: true };
}

/** Cancel a request I sent, or end a friendship (either side). */
export async function removeFriendship(requestId: unknown): Promise<{ ok: boolean }> {
  const me = await requireUser();
  const id = cleanId(requestId);
  if (!id) return { ok: false };
  await db
    .delete(friendship)
    .where(
      and(
        eq(friendship.id, id),
        or(
          and(eq(friendship.requesterId, me.id)),
          and(eq(friendship.addresseeId, me.id), eq(friendship.status, "accepted")),
        ),
      ),
    );
  refresh();
  return { ok: true };
}
