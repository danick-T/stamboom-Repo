"use server";

// CONTRACT for agent B (implements) and agent C (calls from the tree page).
// Keep these names, inputs and result types. Every function checks the caller.

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, schema } from "@/db";
import { canJoinTree, type MemberRole } from "@/lib/access";
import { mails } from "@/lib/email";
import { hashToken, inviteExpiry, isTokenShape, newToken } from "@/lib/invites";
import {
  deleteInvite,
  findLinkRow,
  findUserInvite,
  inviteForPerson,
  personIsLinked,
  personTree,
  uniqueViolation,
  type InviteRow,
} from "@/lib/members";
import { memberRole } from "@/lib/membership";
import { requireUser } from "@/lib/session";
import { siteUrl } from "@/lib/site-url";
import { cleanId } from "@/lib/validate";

const { treeInvite, treeMember, user: users, person } = schema;

export type InviteView = {
  kind: "link" | "user";
  /** ISO date. */
  expiresAt: string;
  /** For an invite to one account. */
  invitee?: { name: string; username: string | null };
};

export type LinkResult =
  | { ok: true; url: string; expiresAt: string }
  | { ok: false; error: "notAllowed" | "linked" | "root" | "generic" };

export type InviteUserResult = { ok: true } | { ok: false; error: "notAllowed" | "linked" | "root" | "member" | "admin" | "generic" };

export type AcceptResult =
  | { ok: true; ownerId: string }
  | { ok: false; error: "invalid" | "member" | "own" | "admin" | "linked" };

/** The caller owns the tree this person is in; else null. */
async function ownedPerson(personId: unknown) {
  const me = await requireUser();
  const id = cleanId(personId);
  if (!id) return null;
  const t = await personTree(id);
  if (!t || t.ownerId !== me.id) return null;
  return { me, personId: id, ...t };
}

/** Owner only: the open invite for a person (never the link itself: only its hash is stored). */
export async function getPersonInvite(personId: string): Promise<InviteView | null> {
  const owned = await ownedPerson(personId);
  if (!owned) return null;
  const row = await inviteForPerson(owned.personId);
  if (!row) return null;
  const view: InviteView = { kind: row.kind === "user" ? "user" : "link", expiresAt: row.expiresAt.toISOString() };
  if (row.kind === "user" && row.inviteeName) view.invitee = { name: row.inviteeName, username: row.inviteeUsername };
  return view;
}

/** Owner only: a new one-time join link for a person (replaces an older invite). Valid 14 days. */
export async function createLinkInvite(personId: string): Promise<LinkResult> {
  const owned = await ownedPerson(personId);
  if (!owned) return { ok: false, error: "notAllowed" };
  if (owned.personId === owned.rootPersonId) return { ok: false, error: "root" };
  if (await personIsLinked(owned.personId)) return { ok: false, error: "linked" };

  const token = newToken();
  const expiresAt = inviteExpiry();
  try {
    await db.delete(treeInvite).where(eq(treeInvite.personId, owned.personId));
    await db.insert(treeInvite).values({
      id: crypto.randomUUID(),
      treeId: owned.treeId,
      personId: owned.personId,
      createdBy: owned.me.id,
      kind: "link",
      tokenHash: hashToken(token),
      expiresAt,
    });
  } catch (error) {
    // Two clicks at once: the other one won.
    if (uniqueViolation(error) !== null) return { ok: false, error: "generic" };
    throw error;
  }
  refresh();
  return { ok: true, url: `${siteUrl()}/join/${token}`, expiresAt: expiresAt.toISOString() };
}

/** Owner only: invite one account (found with searchUsers) to become this person. Sends an email. */
export async function inviteUser(personId: string, userId: string): Promise<InviteUserResult> {
  const owned = await ownedPerson(personId);
  if (!owned) return { ok: false, error: "notAllowed" };
  if (owned.personId === owned.rootPersonId) return { ok: false, error: "root" };
  if (await personIsLinked(owned.personId)) return { ok: false, error: "linked" };

  const targetId = cleanId(userId);
  if (!targetId) return { ok: false, error: "generic" };
  // The owner is already in the tree (as its root).
  if (targetId === owned.me.id) return { ok: false, error: "member" };
  const [target] = await db.select().from(users).where(eq(users.id, targetId)).limit(1);
  if (!target) return { ok: false, error: "generic" };
  if (!canJoinTree(target)) return { ok: false, error: "admin" };
  if (await memberRole(owned.treeId, target.id)) return { ok: false, error: "member" };

  try {
    await db.delete(treeInvite).where(eq(treeInvite.personId, owned.personId));
    await db.insert(treeInvite).values({
      id: crypto.randomUUID(),
      treeId: owned.treeId,
      personId: owned.personId,
      createdBy: owned.me.id,
      kind: "user",
      inviteeId: target.id,
      expiresAt: inviteExpiry(),
    });
  } catch (error) {
    if (uniqueViolation(error) !== null) return { ok: false, error: "generic" };
    throw error;
  }
  const [p] = await db.select({ name: person.name, realName: person.realName }).from(person).where(eq(person.id, owned.personId)).limit(1);
  await mails.treeInvite(target.email, target.lang, owned.me.name, p?.name ?? p?.realName ?? "?");
  refresh();
  return { ok: true };
}

/** Owner only: cancel the open invite for a person. */
export async function revokeInvite(personId: string): Promise<{ ok: boolean }> {
  const owned = await ownedPerson(personId);
  if (!owned) return { ok: false };
  await db.delete(treeInvite).where(and(eq(treeInvite.personId, owned.personId), eq(treeInvite.treeId, owned.treeId)));
  refresh();
  return { ok: true };
}

/** The signed-in user accepts a link (token) or an invite addressed to them (inviteId). */
export async function acceptInvite(input: { token: string } | { inviteId: string }): Promise<AcceptResult> {
  const me = await requireUser();
  if (!input || typeof input !== "object") return { ok: false, error: "invalid" };

  let invite: InviteRow | null = null;
  if ("token" in input) {
    if (isTokenShape(input.token)) invite = await findLinkRow(input.token);
  } else if ("inviteId" in input) {
    const id = cleanId(input.inviteId);
    if (id) invite = await findUserInvite(id, me.id);
  }
  if (!invite) return { ok: false, error: "invalid" };

  if (!canJoinTree(me)) return { ok: false, error: "admin" };
  const t = await personTree(invite.personId);
  if (!t || t.treeId !== invite.treeId) return { ok: false, error: "invalid" };
  if (t.ownerId === me.id) return { ok: false, error: "own" };
  if (await memberRole(t.treeId, me.id)) return { ok: false, error: "member" };
  if (invite.personId === t.rootPersonId || (await personIsLinked(invite.personId))) return { ok: false, error: "linked" };

  // No transactions here: the unique indexes keep one account per person and
  // one person per account in a tree, even when two people accept at once.
  try {
    await db.insert(treeMember).values({
      id: crypto.randomUUID(),
      treeId: t.treeId,
      userId: me.id,
      personId: invite.personId,
      role: "viewer",
    });
  } catch (error) {
    const index = uniqueViolation(error);
    if (index === null) throw error;
    return { ok: false, error: index.includes("tree_user") ? "member" : "linked" };
  }
  // One-time: the link or invite is used up.
  await deleteInvite(invite.id);
  refresh();
  return { ok: true, ownerId: t.ownerId };
}

/** The invitee declines an invite addressed to them. */
export async function declineInvite(inviteId: string): Promise<{ ok: boolean }> {
  const me = await requireUser();
  const id = cleanId(inviteId);
  if (!id) return { ok: false };
  await db
    .delete(treeInvite)
    .where(and(eq(treeInvite.id, id), eq(treeInvite.kind, "user"), eq(treeInvite.inviteeId, me.id)));
  refresh();
  return { ok: true };
}

/** Owner only: change the rights of the account linked to a person. */
export async function setMemberRole(personId: string, role: MemberRole): Promise<{ ok: boolean }> {
  if (role !== "viewer" && role !== "editor") return { ok: false };
  const owned = await ownedPerson(personId);
  if (!owned) return { ok: false };
  const linked = and(eq(treeMember.personId, owned.personId), eq(treeMember.treeId, owned.treeId));
  const [member] = await db.select({ id: treeMember.id }).from(treeMember).where(linked).limit(1);
  if (!member) return { ok: false };
  await db.update(treeMember).set({ role }).where(linked);
  refresh();
  return { ok: true };
}

/** Owner only: unlink the account from a person (the person and the owner's photo stay). */
export async function unlinkMember(personId: string): Promise<{ ok: boolean }> {
  const owned = await ownedPerson(personId);
  if (!owned) return { ok: false };
  await db.delete(treeMember).where(and(eq(treeMember.personId, owned.personId), eq(treeMember.treeId, owned.treeId)));
  refresh();
  return { ok: true };
}

/** A member leaves a tree they are linked in. */
export async function leaveTree(treeId: string): Promise<{ ok: boolean }> {
  const me = await requireUser();
  const id = cleanId(treeId);
  if (!id) return { ok: false };
  await db.delete(treeMember).where(and(eq(treeMember.treeId, id), eq(treeMember.userId, me.id)));
  refresh();
  return { ok: true };
}
