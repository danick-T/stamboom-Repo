import "server-only";
import { and, count, eq } from "drizzle-orm";
import { db, schema } from "@/db";

const { friendship } = schema;

/** Friend requests waiting for this user's answer. */
export async function countIncoming(userId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(friendship)
    .where(and(eq(friendship.addresseeId, userId), eq(friendship.status, "pending")));
  return row?.n ?? 0;
}
