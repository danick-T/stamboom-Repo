"use server";

import { and, eq, ilike, inArray, ne, notInArray, or, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, schema } from "@/db";
import { canUseSite } from "@/lib/access";
import { mails } from "@/lib/email";
import { requireUser } from "@/lib/session";
import { searchPrefix } from "@/lib/profile";
import { cleanId } from "@/lib/validate";

const { user: users, friendship } = schema;

export type FoundUser = {
  id: string;
  name: string;
  username: string | null;
  state: "none" | "friends" | "sent" | "received";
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

/**
 * People whose username, first name or last name starts with the text (3+ characters).
 * An email address only finds someone when it is typed in full, and emails are
 * never shown, so nobody can collect addresses by typing a few letters.
 */
export async function searchUsers(query: unknown): Promise<FoundUser[]> {
  const me = await requireUser();
  const prefix = searchPrefix(query);
  if (!prefix || typeof query !== "string") return [];
  const raw = query.trim().replace(/^@/, "").toLowerCase();
  const like = `${prefix}%`;
  const match = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)
    ? eq(sql`lower(${users.email})`, raw)
    : or(
        ilike(users.username, like),
        ilike(users.firstName, like),
        ilike(users.lastName, like),
        ilike(users.name, like),
        ilike(users.name, `% ${like}`),
      );
  const found = await db
    .select({ id: users.id, name: users.name, username: users.username })
    .from(users)
    .where(and(match, ne(users.id, me.id), eq(users.emailVerified, true), notInArray(users.status, ["blocked", "rejected"])))
    .orderBy(sql`case when ${users.username} = ${raw} then 0 when ${users.username} ilike ${like} then 1 else 2 end`, users.name)
    .limit(8);
  if (!found.length) return [];

  const ids = found.map((u) => u.id);
  const links = await db
    .select()
    .from(friendship)
    .where(
      or(
        and(eq(friendship.requesterId, me.id), inArray(friendship.addresseeId, ids)),
        and(eq(friendship.addresseeId, me.id), inArray(friendship.requesterId, ids)),
      ),
    );
  return found.map((u) => {
    const link = links.find((l) => l.requesterId === u.id || l.addresseeId === u.id);
    const state: FoundUser["state"] = !link
      ? "none"
      : link.status === "accepted"
        ? "friends"
        : link.requesterId === me.id
          ? "sent"
          : "received";
    return { ...u, state, requestId: link?.id };
  });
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
