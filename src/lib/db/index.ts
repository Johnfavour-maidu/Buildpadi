import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let _db: NeonHttpDatabase<typeof schema> | null = null;

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

/** True for a Postgres running on this machine (used for local testing only). */
function isLocal(url: string) {
  return /@(localhost|127\.0\.0\.1)[:/]/.test(url);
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
    if (isLocal(url)) {
      // Local development against a plain Postgres. Same query API as Neon.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { Pool } = require("pg");
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { drizzle: drizzlePg } = require("drizzle-orm/node-postgres");
      _db = drizzlePg(new Pool({ connectionString: url }), { schema }) as NeonHttpDatabase<typeof schema>;
    } else {
      _db = drizzle(neon(url), { schema });
    }
  }
  return _db!;
}

export { schema };
