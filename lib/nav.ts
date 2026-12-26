import "server-only";
import { countIncoming } from "./friends";
import { countTreeInvites } from "./members";

/** The badges in the top bar: friend requests and tree invitations waiting for an answer. */
export type NavCounts = { friends: number; shared: number };

export async function navCounts(userId: string): Promise<NavCounts> {
  const [friends, shared] = await Promise.all([countIncoming(userId), countTreeInvites(userId)]);
  return { friends, shared };
}
