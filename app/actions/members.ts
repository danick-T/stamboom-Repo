"use server";

// CONTRACT for agent B (implements) and agent C (calls from the tree page).
// Keep these names, inputs and result types. Every function checks the caller.

import type { MemberRole } from "@/lib/access";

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

/** Owner only: the open invite for a person (never the link itself: only its hash is stored). */
export async function getPersonInvite(personId: string): Promise<InviteView | null> {
  void personId;
  throw new Error("not implemented yet");
}

/** Owner only: a new one-time join link for a person (replaces an older invite). Valid 14 days. */
export async function createLinkInvite(personId: string): Promise<LinkResult> {
  void personId;
  throw new Error("not implemented yet");
}

/** Owner only: invite one account (found with searchUsers) to become this person. Sends an email. */
export async function inviteUser(personId: string, userId: string): Promise<InviteUserResult> {
  void personId;
  void userId;
  throw new Error("not implemented yet");
}

/** Owner only: cancel the open invite for a person. */
export async function revokeInvite(personId: string): Promise<{ ok: boolean }> {
  void personId;
  throw new Error("not implemented yet");
}

/** The signed-in user accepts a link (token) or an invite addressed to them (inviteId). */
export async function acceptInvite(input: { token: string } | { inviteId: string }): Promise<AcceptResult> {
  void input;
  throw new Error("not implemented yet");
}

/** The invitee declines an invite addressed to them. */
export async function declineInvite(inviteId: string): Promise<{ ok: boolean }> {
  void inviteId;
  throw new Error("not implemented yet");
}

/** Owner only: change the rights of the account linked to a person. */
export async function setMemberRole(personId: string, role: MemberRole): Promise<{ ok: boolean }> {
  void personId;
  void role;
  throw new Error("not implemented yet");
}

/** Owner only: unlink the account from a person (the person and the owner's photo stay). */
export async function unlinkMember(personId: string): Promise<{ ok: boolean }> {
  void personId;
  throw new Error("not implemented yet");
}

/** A member leaves a tree they are linked in. */
export async function leaveTree(treeId: string): Promise<{ ok: boolean }> {
  void treeId;
  throw new Error("not implemented yet");
}
