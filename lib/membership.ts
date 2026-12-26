import "server-only";
import { and, eq, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import { type MemberRole, treeRole, type TreeRole } from "./access";
import { areFriends, getTreeByOwner } from "./trees";

const { tree, treeMember, person, user } = schema;

/** The rights of an account linked in a tree, or null when not linked. */
export async function memberRole(treeId: string, userId: string): Promise<MemberRole | null> {
  const [row] = await db
    .select({ role: treeMember.role })
    .from(treeMember)
    .where(and(eq(treeMember.treeId, treeId), eq(treeMember.userId, userId)))
    .limit(1);
  return row ? (row.role === "editor" ? "editor" : "viewer") : null;
}

/** What the viewer is to the tree of `ownerId` (owner, editor, viewer, friend) or null. */
export async function roleInTreeOf(viewerId: string, ownerId: string): Promise<{ role: TreeRole | null; treeId: string | null }> {
  if (viewerId === ownerId) {
    const t = await getTreeByOwner(ownerId);
    return { role: "owner", treeId: t?.id ?? null };
  }
  const t = await getTreeByOwner(ownerId);
  const [member, friends] = await Promise.all([t ? memberRole(t.id, viewerId) : null, areFriends(viewerId, ownerId)]);
  return { role: treeRole(viewerId, ownerId, { member, friends }), treeId: t?.id ?? null };
}

/** Same, starting from a tree id. */
export async function roleInTree(viewerId: string, treeId: string): Promise<TreeRole | null> {
  const [t] = await db.select({ ownerId: tree.ownerId }).from(tree).where(eq(tree.id, treeId)).limit(1);
  if (!t) return null;
  if (t.ownerId === viewerId) return "owner";
  const [member, friends] = await Promise.all([memberRole(treeId, viewerId), areFriends(viewerId, t.ownerId)]);
  return treeRole(viewerId, t.ownerId, { member, friends });
}

/** True when both accounts are in one tree (as owner or linked member). */
export async function sharesTree(a: string, b: string): Promise<boolean> {
  if (a === b) return true;
  const m1 = alias(treeMember, "m1");
  const m2 = alias(treeMember, "m2");
  // a owns a tree where b is linked, or the other way round
  const [owned] = await db
    .select({ id: tree.id })
    .from(tree)
    .innerJoin(m1, eq(m1.treeId, tree.id))
    .where(or(and(eq(tree.ownerId, a), eq(m1.userId, b)), and(eq(tree.ownerId, b), eq(m1.userId, a))))
    .limit(1);
  if (owned) return true;
  // both linked in the same tree
  const [both] = await db
    .select({ id: m1.id })
    .from(m1)
    .innerJoin(m2, eq(m1.treeId, m2.treeId))
    .where(and(eq(m1.userId, a), eq(m2.userId, b)))
    .limit(1);
  return !!both;
}

export type Membership = {
  treeId: string;
  ownerId: string;
  ownerName: string;
  personId: string;
  personName: string | null;
  role: MemberRole;
};

/** The trees an account is linked in (not its own tree). */
export async function membershipsOf(userId: string): Promise<Membership[]> {
  const owner = alias(user, "owner");
  const rows = await db
    .select({
      treeId: treeMember.treeId,
      ownerId: tree.ownerId,
      ownerName: owner.name,
      personId: treeMember.personId,
      personName: sql<string | null>`coalesce(${person.name}, ${person.realName})`,
      role: treeMember.role,
    })
    .from(treeMember)
    .innerJoin(tree, eq(tree.id, treeMember.treeId))
    .innerJoin(owner, eq(owner.id, tree.ownerId))
    .innerJoin(person, eq(person.id, treeMember.personId))
    .where(eq(treeMember.userId, userId))
    .orderBy(treeMember.createdAt);
  return rows.map((r) => ({ ...r, role: r.role === "editor" ? "editor" : "viewer" }));
}
