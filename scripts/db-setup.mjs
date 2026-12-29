// Runs before every build (see "build" in package.json).
// 1. Applies any database migrations in /drizzle that have not run yet.
// 2. If the database has no users at all, fills it with the sample data from seed.mjs.
// Safe to run again and again: finished migrations are recorded and seeding only happens on an empty database.

import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

const here = dirname(fileURLToPath(import.meta.url));
// Same connection the app uses at runtime.
const url = process.env.DATABASE_URL;

if (!url) {
  console.log("[db-setup] No DATABASE_URL set, skipping database setup.");
  process.exit(0);
}

// Neon over HTTPS in production; a plain Postgres connection when testing locally.
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const sql = local ? await localClient(url) : neon(url);

async function localClient(connectionString) {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString });
  const query = (text, params = []) => {
    const run = () => pool.query(text, params).then((r) => r.rows);
    return { text, params, then: (a, b) => run().then(a, b) };
  };
  const transaction = async (list) => {
    const c = await pool.connect();
    try {
      await c.query("begin");
      for (const q of list) await c.query(q.text, q.params);
      await c.query("commit");
    } catch (e) {
      await c.query("rollback");
      throw e;
    } finally {
      c.release();
    }
  };
  process.on("beforeExit", () => pool.end());
  return { query, transaction };
}

async function migrate() {
  await sql.query(
    "create table if not exists _bp_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set((await sql.query("select name from _bp_migrations")).map((r) => r.name));
  const files = readdirSync(join(here, "..", "drizzle"))
    .filter((f) => f.endsWith(".sql"))
    .sort();

  // A database set up by hand before this script existed: record the migrations it already has.
  if (done.size === 0) {
    const [{ exists }] = await sql.query("select to_regclass('public.users') is not null as exists");
    if (exists) {
      const [{ has }] = await sql.query(
        "select exists (select 1 from information_schema.columns where table_name='users' and column_name='is_sample') as has",
      );
      const baseline = files.filter((f) => has || f < "0003");
      for (const f of baseline) {
        await sql.query("insert into _bp_migrations (name) values ($1) on conflict do nothing", [f]);
        done.add(f);
      }
      console.log(`[db-setup] Existing database found, recorded ${baseline.length} earlier migrations.`);
    }
  }

  for (const f of files) {
    if (done.has(f)) continue;
    const statements = readFileSync(join(here, "..", "drizzle", f), "utf8")
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);
    await sql.transaction([
      ...statements.map((s) => sql.query(s)),
      sql.query("insert into _bp_migrations (name) values ($1)", [f]),
    ]);
    console.log(`[db-setup] Applied ${f} (${statements.length} statements).`);
  }
}

async function seedIfEmpty() {
  const [{ n }] = await sql.query("select count(*)::int as n from users");
  if (n > 0) {
    console.log(`[db-setup] Database has ${n} users, not seeding.`);
    return;
  }
  const { buildSeed } = await import("./seed.mjs");
  const batches = await buildSeed();
  let rows = 0;
  const queries = [];
  for (const { table, rows: list } of batches) {
    if (list.length === 0) continue;
    const cols = Object.keys(list[0]);
    // Keep each statement well under Postgres' parameter limit.
    const per = Math.max(1, Math.floor(30000 / cols.length));
    for (let i = 0; i < list.length; i += per) {
      const chunk = list.slice(i, i + per);
      const params = [];
      const values = chunk
        .map((row) => {
          const ph = cols.map((c) => {
            const v = row[c];
            params.push(v !== null && typeof v === "object" ? JSON.stringify(v) : v);
            return `$${params.length}`;
          });
          return `(${ph.join(",")})`;
        })
        .join(",");
      queries.push(sql.query(`insert into ${table} (${cols.join(",")}) values ${values}`, params));
      rows += chunk.length;
    }
  }
  await sql.transaction(queries);
  console.log(`[db-setup] Seeded ${rows} sample rows.`);
}

try {
  await migrate();
  await seedIfEmpty();
  if (local) process.exit(0);
} catch (err) {
  console.error("[db-setup] Failed:", err);
  process.exit(1);
}
