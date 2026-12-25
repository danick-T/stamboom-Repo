/**
 * Shows or changes the role of an account ("admin" or "member").
 *
 *   npx tsx scripts/set-role.ts <email>            # show
 *   npx tsx scripts/set-role.ts <email> admin      # make admin
 *   npx tsx scripts/set-role.ts <email> member     # make normal user
 *
 * An admin manages accounts and has no family tree of their own.
 * Uses DATABASE_URL from .env.local (Neon), or the local database when it is empty.
 */
import { config } from "dotenv";
import { count, eq, sql } from "drizzle-orm";
import * as schema from "../db/schema";

config({ path: ".env.local", quiet: true });

async function connect() {
  const url = process.env.DATABASE_URL;
  if (url && url.startsWith("postgres")) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    return drizzle({ client: neon(url), schema });
  }
  const { drizzle } = await import("drizzle-orm/pglite");
  return drizzle({ connection: { dataDir: ".data/pglite" }, schema });
}

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const role = process.argv[3];
  if (!email) throw new Error("Usage: npx tsx scripts/set-role.ts <email> [admin|member]");
  if (role && role !== "admin" && role !== "member") throw new Error('The role must be "admin" or "member".');
  const db = await connect();
  const byEmail = eq(sql`lower(${schema.user.email})`, email);
  const [user] = await db.select().from(schema.user).where(byEmail).limit(1);
  if (!user) throw new Error(`No account with ${email}.`);
  if (role && role !== user.role) {
    await db.update(schema.user).set({ role, updatedAt: new Date() }).where(eq(schema.user.id, user.id));
  }
  const [trees] = await db.select({ n: count() }).from(schema.tree).where(eq(schema.tree.ownerId, user.id));
  console.log(`${user.name}: role ${role ?? user.role}, ${trees.n ? "has a tree" : "no tree"}.`);
  if ((role ?? user.role) === "admin" && trees.n) console.log("Note: an admin does not see their own tree on the site.");
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);
