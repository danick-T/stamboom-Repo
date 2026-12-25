import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import * as schema from "./schema";

/**
 * Online (Vercel): DATABASE_URL is a Neon Postgres URL.
 * On your PC without Neon: leave DATABASE_URL empty and a local database
 * is kept in the `.data/pglite` folder (run `npm run db:migrate` first).
 */
function createDb() {
  const url = process.env.DATABASE_URL;
  if (url && url.startsWith("postgres")) {
    return drizzleNeon({ client: neon(url), schema });
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is missing: add it in Vercel → Settings → Environment Variables.");
  }
  return drizzlePglite({ connection: { dataDir: ".data/pglite" }, schema });
}

type Db = ReturnType<typeof createDb>;
const g = globalThis as unknown as { __db?: Db };

function getDb(): Db {
  g.__db ??= createDb();
  return g.__db;
}

/**
 * Opened on first use, not when the code is loaded, so `next build`
 * works without a database.
 */
export const db = new Proxy({} as Db, {
  get(_, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
export { schema };
