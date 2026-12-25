/**
 * Puts the family from tests/fixtures/danick-family.ts into the database,
 * as the tree of one account. Run once:
 *
 *   npx tsx scripts/import-family.ts <email of the account>
 *
 * Uses DATABASE_URL from .env.local (Neon), or the local database when it is empty.
 * Stops without changing anything when that account already has a tree.
 */
import { config } from "dotenv";
import { eq, sql } from "drizzle-orm";
import * as schema from "../db/schema";
import { people, ROOT_ID } from "../tests/fixtures/danick-family";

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
  if (!email) throw new Error("Give the email address: npx tsx scripts/import-family.ts <email>");
  const db = await connect();
  const [owner] = await db.select().from(schema.user).where(eq(sql`lower(${schema.user.email})`, email)).limit(1);
  if (!owner) throw new Error(`No account with ${email}. Make the account on the site first.`);
  const [existing] = await db.select().from(schema.tree).where(eq(schema.tree.ownerId, owner.id)).limit(1);
  if (existing) {
    console.log("This account already has a tree. Nothing changed.");
    return;
  }

  const ids = new Map(people.map((p) => [p.id, crypto.randomUUID()]));
  const id = (old: string) => ids.get(old)!;
  const treeId = crypto.randomUUID();
  await db.insert(schema.tree).values({ id: treeId, ownerId: owner.id, rootPersonId: id(ROOT_ID) });
  await db.insert(schema.person).values(
    people.map((p) => ({
      id: id(p.id),
      treeId,
      name: p.name,
      prefix: p.prefix ?? null,
      nickname: p.nickname ?? null,
      realName: p.realName ?? null,
      gender: p.gender,
      location: p.location ?? null,
      roles: p.roles ?? [],
      uncertain: !!p.uncertain,
    })),
  );
  const links = people.flatMap((p) => p.parents.map((parent) => ({ parentId: id(parent), childId: id(p.id) })));
  if (links.length) await db.insert(schema.parentLink).values(links);
  const couples = new Map<string, { aId: string; bId: string; status: string }>();
  for (const p of people) {
    for (const link of p.partners) {
      const [aId, bId] = [id(p.id), id(link.id)].sort();
      couples.set(`${aId}+${bId}`, { aId, bId, status: link.status });
    }
  }
  if (couples.size) await db.insert(schema.partnership).values([...couples.values()]);
  console.log(`Done: ${people.length} people, ${links.length} parent links, ${couples.size} couples → tree of ${owner.name}.`);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);
