import "server-only";
import { and, eq, inArray, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { isRef, type Plan } from "./editing";
import { withSides } from "./family";
import type { Gender, Partner, Person, PersonDraft } from "./types";

const { tree, person, parentLink, partnership, personPhoto, friendship } = schema;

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
  const [links, couples, photos] = await Promise.all([
    db.select().from(parentLink).where(inArray(parentLink.childId, ids)),
    db.select().from(partnership).where(inArray(partnership.aId, ids)),
    db
      .select({ personId: personPhoto.personId, updatedAt: personPhoto.updatedAt })
      .from(personPhoto)
      .where(inArray(personPhoto.personId, ids)),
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
    photo: photo.get(r.id),
  }));
  return withSides(list, t.rootPersonId);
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
