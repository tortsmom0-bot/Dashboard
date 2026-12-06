// Applies db/schema.sql to DATABASE_URL. Usage: npm run db:migrate
// Reads DATABASE_URL from the environment, falling back to .env.local / .env.
import { readFile, readdir } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import pg from "pg";

for (const file of [".env.local", ".env"]) {
  if (process.env.DATABASE_URL || !existsSync(file)) continue;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env.local or export it.");
  process.exit(1);
}
const sql = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(sql);
  console.log("Schema applied.");

  // One-time data seeds: each db/seeds/*.sql runs once, in name order, and is recorded in settings.
  const dir = new URL("../db/seeds/", import.meta.url);
  const seeds = existsSync(dir) ? (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort() : [];
  for (const file of seeds) {
    const key = `seed:${file}`;
    const done = await client.query("SELECT 1 FROM settings WHERE key = $1", [key]);
    if (done.rowCount) continue;
    await client.query("BEGIN");
    try {
      await client.query(await readFile(new URL(file, dir), "utf8"));
      await client.query("INSERT INTO settings (key, value) VALUES ($1, now()::text)", [key]);
      await client.query("COMMIT");
      console.log(`Seed applied: ${file}`);
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    }
  }
} finally {
  await client.end();
}
