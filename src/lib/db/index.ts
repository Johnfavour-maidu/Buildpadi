import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let _db: NeonHttpDatabase<typeof schema> | null = null;

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

/** Lazily create the database client so builds work before DATABASE_URL is set. */
export function db() {
  if (!_db) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "DATABASE_URL is not set. Connect a Neon database to this project (Vercel → Storage).",
      );
    }
    _db = drizzle(neon(url), { schema });
  }
  return _db;
}

export { schema };
