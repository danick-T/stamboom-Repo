import "server-only";
import { and, count, eq, gt, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import { hashToken, isExpired } from "./invites";

/** Database helpers for join links, invites and linked accounts. Callers check who may ask. */

const { tree, person, treeInvite, treeMember, user } = schema;

const personName = sql<string>`coalesce(${person.name}, ${person.realName}, '?')`;

export type PersonTree = { treeId: string; ownerId: string; rootPersonId: string };

/** The tree (and its owner) a person belongs to. */
export async function personTree(personId: string): Promise<PersonTree | null> {
  const [row] = await db
    .select({ treeId: tree.id, ownerId: tree.ownerId, rootPersonId: tree.rootPersonId })
    .from(person)
    .innerJoin(tree, eq(tree.id, person.treeId))
    .where(eq(person.id, personId))
    .limit(1);
  return row ?? null;
}

/** True when an account is already this person (the root is always its owner). */
export async function personIsLinked(personId: string): Promise<boolean> {
  const [row] = await db.select({ id: treeMember.id }).from(treeMember).where(eq(treeMember.personId, personId)).limit(1);
  return !!row;
}

export type LinkInvite = {
  inviteId: string;
  treeId: string;
  personId: string;
  ownerId: string;
  ownerName: string;
  personName: string;
  expired: boolean;
};

/** A join link from its secret. An expired one is removed on the way. */
export async function findLinkInvite(token: string): Promise<LinkInvite | null> {
  const owner = alias(user, "owner");
  const [row] = await db
    .select({
      inviteId: treeInvite.id,
      treeId: treeInvite.treeId,
      personId: treeInvite.personId,
      ownerId: tree.ownerId,
      ownerName: owner.name,
      personName,
      expiresAt: treeInvite.expiresAt,
    })
    .from(treeInvite)
    .innerJoin(tree, eq(tree.id, treeInvite.treeId))
    .innerJoin(owner, eq(owner.id, tree.ownerId))
    .innerJoin(person, eq(person.id, treeInvite.personId))
    .where(and(eq(treeInvite.tokenHash, hashToken(token)), eq(treeInvite.kind, "link")))
    .limit(1);
  if (!row) return null;
  const expired = isExpired(row.expiresAt);
  if (expired) await deleteInvite(row.inviteId);
  const { expiresAt, ...rest } = row;
  void expiresAt;
  return { ...rest, expired };
}

export type UserInvite = {
  inviteId: string;
  treeId: string;
  personId: string;
  ownerId: string;
  ownerName: string;
  personName: string;
};

/** Open invites addressed to this account (expired ones are removed). */
export async function invitesFor(userId: string): Promise<UserInvite[]> {
  await db.delete(treeInvite).where(and(eq(treeInvite.inviteeId, userId), lte(treeInvite.expiresAt, new Date())));
  const owner = alias(user, "owner");
  return db
    .select({
      inviteId: treeInvite.id,
      treeId: treeInvite.treeId,
      personId: treeInvite.personId,
      ownerId: tree.ownerId,
      ownerName: owner.name,
      personName,
    })
    .from(treeInvite)
    .innerJoin(tree, eq(tree.id, treeInvite.treeId))
    .innerJoin(owner, eq(owner.id, tree.ownerId))
    .innerJoin(person, eq(person.id, treeInvite.personId))
    .where(and(eq(treeInvite.inviteeId, userId), eq(treeInvite.kind, "user"), gt(treeInvite.expiresAt, new Date())))
    .orderBy(treeInvite.createdAt);
}

export type InviteRow = typeof treeInvite.$inferSelect;

/** An invite addressed to this account, still open. */
export async function findUserInvite(inviteId: string, userId: string): Promise<InviteRow | null> {
  const [row] = await db
    .select()
    .from(treeInvite)
    .where(and(eq(treeInvite.id, inviteId), eq(treeInvite.kind, "user"), eq(treeInvite.inviteeId, userId)))
    .limit(1);
  if (!row) return null;
  if (isExpired(row.expiresAt)) {
    await deleteInvite(row.id);
    return null;
  }
  return row;
}

/** A join link's row from its secret, still open. */
export async function findLinkRow(token: string): Promise<InviteRow | null> {
  const [row] = await db
    .select()
    .from(treeInvite)
    .where(and(eq(treeInvite.tokenHash, hashToken(token)), eq(treeInvite.kind, "link")))
    .limit(1);
  if (!row) return null;
  if (isExpired(row.expiresAt)) {
    await deleteInvite(row.id);
    return null;
  }
  return row;
}

/** The open invite for a person, with the invitee for an invite to one account. */
export async function inviteForPerson(personId: string) {
  const [row] = await db
    .select({ id: treeInvite.id, kind: treeInvite.kind, expiresAt: treeInvite.expiresAt, inviteeName: user.name, inviteeUsername: user.username })
    .from(treeInvite)
    .leftJoin(user, eq(user.id, treeInvite.inviteeId))
    .where(eq(treeInvite.personId, personId))
    .limit(1);
  if (!row) return null;
  if (isExpired(row.expiresAt)) {
    await deleteInvite(row.id);
    return null;
  }
  return row;
}

export async function deleteInvite(inviteId: string) {
  await db.delete(treeInvite).where(eq(treeInvite.id, inviteId));
}

/**
 * The name of the unique index a failed insert ran into, or null when it was
 * another error. Postgres code 23505; Drizzle may wrap the driver's error.
 */
export function uniqueViolation(error: unknown): string | null {
  for (let e = error, depth = 0; e && typeof e === "object" && depth < 5; e = (e as { cause?: unknown }).cause, depth++) {
    const o = e as { code?: unknown; constraint?: unknown; message?: unknown };
    if (o.code === "23505") {
      if (typeof o.constraint === "string") return o.constraint;
      return typeof o.message === "string" ? o.message : "";
    }
  }
  return null;
}

/** Open tree invitations for this account, for the badge on "Shared trees". */
export async function countTreeInvites(userId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(treeInvite)
    .where(and(eq(treeInvite.inviteeId, userId), eq(treeInvite.kind, "user"), gt(treeInvite.expiresAt, new Date())));
  return row?.n ?? 0;
}
