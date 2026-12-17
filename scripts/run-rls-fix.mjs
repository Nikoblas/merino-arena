import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const url =
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL;

if (!url || url.includes("[SENSITIVE]")) {
  console.error("No hay POSTGRES_URL usable en el entorno.");
  process.exit(1);
}

const sqlPath = path.join(
  process.cwd(),
  "supabase",
  "fix-rls-recursion.sql",
);
const sql = fs.readFileSync(sqlPath, "utf8");

const client = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
});

await client.connect();
try {
  await client.query(sql);
  console.log("OK: RLS recursion fix aplicado.");
} finally {
  await client.end();
}
