import "server-only";
import { neon } from "@neondatabase/serverless";
import { Pool as PgPool } from "pg";

/**
 * Tiny query helper.
 * - Neon URLs (*.neon.tech) use Neon's HTTP driver: one round-trip per query,
 *   no connection to manage — ideal for Vercel serverless functions.
 * - Any other URL (e.g. a local Postgres for development) uses node-postgres.
 */
type Row = Record<string, unknown>;
type Runner = (text: string, params: unknown[]) => Promise<Row[]>;

let runner: Runner | null = null;

function getRunner(): Runner {
  if (runner) return runner;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");

  if (/\.neon\.tech/.test(url)) {
    const sql = neon(url);
    runner = (text, params) => sql(text, params) as Promise<Row[]>;
  } else {
    const g = globalThis as unknown as { __pgPool?: PgPool };
    g.__pgPool ??= new PgPool({ connectionString: url, max: 5 });
    const pool = g.__pgPool;
    runner = async (text, params) => (await pool.query(text, params)).rows;
  }
  return runner;
}

export async function query<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await getRunner()(text, params)) as T[];
}
