"use server";

import { refresh } from "next/cache";
import { canEditTree, canOwnTree } from "@/lib/access";
import { planAddRelative, type PlanError } from "@/lib/editing";
import { buildFamily } from "@/lib/family";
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

/** A person in the signed-in user's own tree, or null. */
async function myPerson(personId: unknown) {
  const id = cleanId(personId);
  if (!id) return null;
  const { user } = await myTree();
  const owner = await trees.ownerOfPerson(id);
  if (!owner || !canEditTree(user.id, owner.ownerId)) return null;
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
  const { tree } = await myTree();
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
  const p = await myPerson(personId);
  const draft = cleanDraft(input);
  if (!p || !draft) return invalid;
  const o = input as Record<string, unknown>;
  // You are always in your own tree with a name.
  if (p.id === p.rootPersonId && !draft.name) return invalid;
  await trees.updatePerson(p.id, { ...draft, uncertain: o.uncertain === true, godparent: o.godparent === true });
  refresh();
  return { ok: true, id: p.id };
}

export async function setPartnerStatus(personId: unknown, partnerId: unknown, status: unknown): Promise<ActionResult> {
  const [a, b] = [await myPerson(personId), await myPerson(partnerId)];
  if (!a || !b || a.treeId !== b.treeId || (status !== "current" && status !== "ex")) return invalid;
  await trees.setPartnerStatus(a.id, b.id, status);
  refresh();
  return { ok: true };
}

export async function deletePerson(personId: unknown): Promise<ActionResult> {
  const p = await myPerson(personId);
  if (!p || p.id === p.rootPersonId) return invalid;
  await trees.deletePerson(p.id);
  refresh();
  return { ok: true };
}

export async function setPhoto(personId: unknown, dataUrl: unknown): Promise<ActionResult> {
  const p = await myPerson(personId);
  if (!p) return invalid;
  const photo = cleanPhoto(dataUrl);
  if (!photo) return { ok: false, error: "photo" };
  await trees.savePhoto(p.id, photo.mime, photo.data);
  refresh();
  return { ok: true };
}

export async function removePhoto(personId: unknown): Promise<ActionResult> {
  const p = await myPerson(personId);
  if (!p) return invalid;
  await trees.removePhoto(p.id);
  refresh();
  return { ok: true };
}
