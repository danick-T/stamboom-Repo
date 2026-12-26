"use server";

import { refresh } from "next/cache";
import { canEditRole, canManageRole, canOwnTree, type TreeRole } from "@/lib/access";
import { cleanParents, planAddRelative, type PlanError } from "@/lib/editing";
import { buildFamily } from "@/lib/family";
import { roleInTree } from "@/lib/membership";
import { requireUser } from "@/lib/session";
import * as trees from "@/lib/trees";
import { cleanAddRequest, cleanDraft, cleanId, cleanPhoto } from "@/lib/validate";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: PlanError | "invalid" | "photo" };
const invalid: ActionResult = { ok: false, error: "invalid" };

/** The signed-in user's own tree. Every action checks this again. */
async function myTree() {
  const user = await requireUser();
  const tree = canOwnTree(user) ? await trees.getTreeByOwner(user.id) : null;
  return { user, tree };
}

/**
 * A person in a tree where the signed-in user has the rights `allowed` asks for
 * (owner, or a linked editor), or null.
 */
async function personWithRights(personId: unknown, allowed: (role: TreeRole | null) => boolean = canEditRole) {
  const id = cleanId(personId);
  if (!id) return null;
  const user = await requireUser();
  const owner = await trees.ownerOfPerson(id);
  if (!owner || !allowed(await roleInTree(user.id, owner.treeId))) return null;
  return { id, ...owner };
}

export async function createMyTree(input: unknown): Promise<ActionResult> {
  const me = cleanDraft(input);
  if (!me || !me.name) return invalid;
  const { user, tree } = await myTree();
  if (!canOwnTree(user)) return invalid;
  if (!tree) await trees.createTree(user.id, me);
  refresh();
  return { ok: true };
}

export async function addRelative(input: unknown): Promise<ActionResult> {
  const req = cleanAddRequest(input);
  if (!req) return invalid;
  // The tree is the one of the person it is added to; without one, your own tree.
  const anchor = req.targetId ?? req.viaId ?? req.otherParentId;
  let tree: trees.TreeRow | null;
  if (anchor) {
    const p = await personWithRights(anchor);
    if (!p) return invalid;
    tree = await trees.getTreeByOwner(p.ownerId);
  } else {
    tree = (await myTree()).tree;
  }
  if (!tree) return invalid;
  // Planned again here from the database, never from what the browser sent.
  const family = buildFamily(await trees.loadPeople(tree), tree.rootPersonId);
  const plan = planAddRelative(family, req);
  if ("error" in plan) return { ok: false, error: plan.error };
  const id = await trees.executePlan(tree.id, plan);
  refresh();
  return { ok: true, id };
}

export async function updatePerson(personId: unknown, input: unknown): Promise<ActionResult> {
  const p = await personWithRights(personId);
  const draft = cleanDraft(input);
  if (!p || !draft) return invalid;
  const o = input as Record<string, unknown>;
  // You are always in your own tree with a name.
  if (p.id === p.rootPersonId && !draft.name) return invalid;
  // You are not marked as passed away in your own tree.
  if (p.id === p.rootPersonId) draft.deceased = undefined;
  await trees.updatePerson(p.id, { ...draft, uncertain: o.uncertain === true, godparent: o.godparent === true });
  refresh();
  return { ok: true, id: p.id };
}

/** Replaces someone's parents (0, 1 or 2 people of the same tree). */
export async function setParents(personId: unknown, parentIds: unknown): Promise<ActionResult> {
  const p = await personWithRights(personId);
  if (!p || !Array.isArray(parentIds) || parentIds.length > 2) return invalid;
  const ids = parentIds.map(cleanId);
  if (ids.some((id) => !id)) return invalid;
  const tree = await trees.getTreeByOwner(p.ownerId);
  if (!tree || tree.id !== p.treeId) return invalid;
  // Checked against the database: same tree, no one their own ancestor.
  const family = buildFamily(await trees.loadPeople(tree), tree.rootPersonId);
  const parents = cleanParents(family, p.id, ids as string[]);
  if (!parents) return invalid;
  await trees.setParents(p.id, parents);
  refresh();
  return { ok: true };
}

export async function setPartnerStatus(personId: unknown, partnerId: unknown, status: unknown): Promise<ActionResult> {
  const [a, b] = [await personWithRights(personId), await personWithRights(partnerId)];
  if (!a || !b || a.treeId !== b.treeId || (status !== "current" && status !== "ex")) return invalid;
  await trees.setPartnerStatus(a.id, b.id, status);
  refresh();
  return { ok: true };
}

/** Only the owner deletes people. */
export async function deletePerson(personId: unknown): Promise<ActionResult> {
  const p = await personWithRights(personId, canManageRole);
  if (!p || p.id === p.rootPersonId) return invalid;
  await trees.deletePerson(p.id);
  refresh();
  return { ok: true };
}

export async function setPhoto(personId: unknown, dataUrl: unknown): Promise<ActionResult> {
  const p = await personWithRights(personId);
  if (!p) return invalid;
  const photo = cleanPhoto(dataUrl);
  if (!photo) return { ok: false, error: "photo" };
  await trees.savePhoto(p.id, photo.mime, photo.data);
  refresh();
  return { ok: true };
}

export async function removePhoto(personId: unknown): Promise<ActionResult> {
  const p = await personWithRights(personId);
  if (!p) return invalid;
  await trees.removePhoto(p.id);
  refresh();
  return { ok: true };
}
