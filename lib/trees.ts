import "server-only";
import { and, eq, inArray, notInArray, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { isRef, type Plan } from "./editing";
import { withSides } from "./family";
import { ageFrom } from "./profile";
import type { Gender, Partner, Person, PersonAccount, PersonDraft } from "./types";

const { tree, person, parentLink, partnership, personPhoto, friendship, treeMember, user, profilePhoto } = schema;

export type TreeRow = typeof tree.$inferSelect;

export async function getTreeByOwner(ownerId: string): Promise<TreeRow | null> {
  const [row] = await db.select().from(tree).where(eq(tree.ownerId, ownerId)).limit(1);
  return row ?? null;
}

/** Everyone in a tree, with links, sides and photo addresses, ready for the page. */
export async function loadPeople(t: TreeRow): Promise<Person[]> {
  const rows = await db.select().from(person).where(eq(person.treeId, t.id));
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [links, couples, photos, accounts] = await Promise.all([
    db.select().from(parentLink).where(inArray(parentLink.childId, ids)),
    db.select().from(partnership).where(inArray(partnership.aId, ids)),
    db
      .select({ personId: personPhoto.personId, updatedAt: personPhoto.updatedAt })
      .from(personPhoto)
      .where(inArray(personPhoto.personId, ids)),
    loadAccounts(t),
  ]);
  const parents = new Map<string, string[]>();
  for (const l of links) parents.set(l.childId, [...(parents.get(l.childId) ?? []), l.parentId]);
  const partners = new Map<string, Partner[]>();
  for (const c of couples) {
    partners.set(c.aId, [...(partners.get(c.aId) ?? []), { id: c.bId, status: c.status === "ex" ? "ex" : "current" }]);
  }
  const photo = new Map(photos.map((p) => [p.personId, `/api/photo/${p.personId}?v=${p.updatedAt.getTime()}`]));

  const list: Person[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    prefix: r.prefix ?? undefined,
    nickname: r.nickname ?? undefined,
    realName: r.realName ?? undefined,
    gender: toGender(r.gender),
    side: "self",
    parents: (parents.get(r.id) ?? []).sort((a, b) => ids.indexOf(a) - ids.indexOf(b)),
    partners: partners.get(r.id) ?? [],
    location: r.location ?? undefined,
    description: r.description ?? undefined,
    roles: r.roles.includes("godparent") ? ["godparent"] : undefined,
    uncertain: r.uncertain || undefined,
    deceased: r.deceased || undefined,
    photo: photo.get(r.id),
  }));
  // A linked account brings its own picture (or none → initials); the owner's photo stays stored for after an unlink.
  for (const p of list) {
    const a = accounts.get(p.id);
    if (!a) continue;
    p.account = a.account;
    p.ownPhoto = p.photo;
    p.photo = a.avatar;
  }
  return withSides(list, t.rootPersonId);
}

const accountColumns = {
  userId: user.id,
  username: user.username,
  name: user.name,
  birthDate: user.birthDate,
  school: user.school,
  city: user.city,
  bio: user.bio,
  avatarAt: profilePhoto.updatedAt,
};

type AccountRow = { userId: string; username: string | null; name: string; birthDate: string | null; school: string | null; city: string | null; bio: string | null; avatarAt: Date | null };

/** The accounts linked to people in a tree (members, and the owner on the root), by person id. */
async function loadAccounts(t: TreeRow): Promise<Map<string, { account: PersonAccount; avatar: string | undefined }>> {
  const [members, owners] = await Promise.all([
    db
      .select({ ...accountColumns, personId: treeMember.personId, role: treeMember.role })
      .from(treeMember)
      .innerJoin(user, eq(user.id, treeMember.userId))
      .leftJoin(profilePhoto, eq(profilePhoto.userId, treeMember.userId))
      .where(eq(treeMember.treeId, t.id)),
    db.select(accountColumns).from(user).leftJoin(profilePhoto, eq(profilePhoto.userId, user.id)).where(eq(user.id, t.ownerId)).limit(1),
  ]);
  const out = new Map<string, { account: PersonAccount; avatar: string | undefined }>();
  for (const m of members) out.set(m.personId, toAccount(m, m.role === "editor" ? "editor" : "viewer"));
  if (owners[0]) out.set(t.rootPersonId, toAccount(owners[0], "owner"));
  return out;
}

function toAccount(r: AccountRow, role: PersonAccount["role"]): { account: PersonAccount; avatar: string | undefined } {
  // Never the birth date itself: only the age leaves the server.
  const age = ageFrom(r.birthDate);
  const account: PersonAccount = { userId: r.userId, username: r.username, fullName: r.name, role };
  if (age !== null) account.age = age;
  if (r.school) account.school = r.school;
  if (r.city) account.city = r.city;
  if (r.bio) account.bio = r.bio;
  return { account, avatar: r.avatarAt ? `/api/avatar/${r.userId}?v=${r.avatarAt.getTime()}` : undefined };
}

export const toGender = (g: string): Gender => (g === "m" || g === "f" ? g : "u");

/** Accepted friends (either direction). */
export async function areFriends(a: string, b: string): Promise<boolean> {
  const [row] = await db
    .select({ id: friendship.id })
    .from(friendship)
    .where(
      and(
        eq(friendship.status, "accepted"),
        or(
          and(eq(friendship.requesterId, a), eq(friendship.addresseeId, b)),
          and(eq(friendship.requesterId, b), eq(friendship.addresseeId, a)),
        ),
      ),
    )
    .limit(1);
  return !!row;
}

/** The tree's owner for a person, to check who may see or change them. */
export async function ownerOfPerson(personId: string): Promise<{ ownerId: string; treeId: string; rootPersonId: string } | null> {
  const [row] = await db
    .select({ ownerId: tree.ownerId, treeId: tree.id, rootPersonId: tree.rootPersonId })
    .from(person)
    .innerJoin(tree, eq(person.treeId, tree.id))
    .where(eq(person.id, personId))
    .limit(1);
  return row ?? null;
}

const draftColumns = (d: PersonDraft) => ({
  name: d.name,
  gender: d.gender,
  prefix: d.prefix ?? null,
  nickname: d.nickname ?? null,
  realName: d.realName ?? null,
  location: d.location ?? null,
  description: d.description ?? null,
  deceased: d.deceased === true,
});

export async function createTree(ownerId: string, me: PersonDraft): Promise<TreeRow> {
  const treeId = crypto.randomUUID();
  const rootId = crypto.randomUUID();
  const [row] = await db.insert(tree).values({ id: treeId, ownerId, rootPersonId: rootId }).returning();
  await db.insert(person).values({ id: rootId, treeId, ...draftColumns(me) });
  return row;
}

/** Writes a plan from `planAddRelative`; returns the id of the main new person. */
export async function executePlan(treeId: string, plan: Plan): Promise<string> {
  const ids = new Map(plan.create.map((n) => [n.ref, crypto.randomUUID()]));
  const real = (id: string) => (isRef(id) ? ids.get(id)! : id);
  if (plan.create.length) {
    await db.insert(person).values(plan.create.map((n) => ({ id: ids.get(n.ref)!, treeId, ...draftColumns(n) })));
  }
  if (plan.parentLinks.length) {
    await db
      .insert(parentLink)
      .values(plan.parentLinks.map((l) => ({ parentId: real(l.parent), childId: real(l.child) })))
      .onConflictDoNothing();
  }
  if (plan.partnerships.length) {
    await db
      .insert(partnership)
      .values(
        plan.partnerships.map((p) => {
          const [aId, bId] = [real(p.a), real(p.b)].sort();
          return { aId, bId, status: p.status };
        }),
      )
      .onConflictDoNothing();
  }
  return real(plan.main);
}

export async function updatePerson(id: string, d: PersonDraft & { uncertain: boolean; godparent: boolean }) {
  await db
    .update(person)
    .set({ ...draftColumns(d), uncertain: d.uncertain, roles: d.godparent ? ["godparent"] : [], updatedAt: new Date() })
    .where(eq(person.id, id));
}

export async function setPartnerStatus(a: string, b: string, status: "current" | "ex") {
  const [aId, bId] = [a, b].sort();
  await db.update(partnership).set({ status }).where(and(eq(partnership.aId, aId), eq(partnership.bId, bId)));
}

/**
 * Replaces a person's parents (0, 1 or 2 ids, already checked). The online
 * driver has no transactions, so the new links go in first and the old ones
 * go after: a failure halfway never leaves the person without parents.
 */
export async function setParents(childId: string, parentIds: string[]) {
  if (parentIds.length) {
    await db.insert(parentLink).values(parentIds.map((parentId) => ({ parentId, childId }))).onConflictDoNothing();
    await db.delete(parentLink).where(and(eq(parentLink.childId, childId), notInArray(parentLink.parentId, parentIds)));
  } else {
    await db.delete(parentLink).where(eq(parentLink.childId, childId));
  }
}

export async function deletePerson(id: string) {
  // Links and the photo go with it (on delete cascade).
  await db.delete(person).where(eq(person.id, id));
}

export async function savePhoto(personId: string, mime: string, data: string) {
  const now = new Date();
  await db
    .insert(personPhoto)
    .values({ personId, mime, data, updatedAt: now })
    .onConflictDoUpdate({ target: personPhoto.personId, set: { mime, data, updatedAt: now } });
}

export async function removePhoto(personId: string) {
  await db.delete(personPhoto).where(eq(personPhoto.personId, personId));
}

export async function getPhoto(personId: string) {
  const [row] = await db.select().from(personPhoto).where(eq(personPhoto.personId, personId)).limit(1);
  return row ?? null;
}
