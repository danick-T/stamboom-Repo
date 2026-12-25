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
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
    throw new Error("DATABASE_URL is missing");
  }
  return drizzlePglite({ connection: { dataDir: ".data/pglite" }, schema });
}

const g = globalThis as unknown as { __db?: ReturnType<typeof createDb> };
export const db = g.__db ?? createDb();
if (process.env.NODE_ENV !== "production") g.__db = db;
export { schema };
