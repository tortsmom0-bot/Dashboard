// Applies db/schema.sql to DATABASE_URL. Usage: npm run db:migrate
// Reads DATABASE_URL from the environment, falling back to .env.local / .env.
import { readFile } from "node:fs/promises";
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
} finally {
  await client.end();
}
