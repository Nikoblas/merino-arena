const { Client } = require("pg");

const c = new Client({
  host: "aws-0-eu-west-2.pooler.supabase.com",
  port: 6543,
  database: "postgres",
  user: "postgres.bosgvzawppfunmiuiqbo",
  password: process.env.SUPABASE_DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
});

async function main() {
  if (!process.env.SUPABASE_DB_PASSWORD) {
    throw new Error("Missing SUPABASE_DB_PASSWORD");
  }
  await c.connect();
  await c.query(`
    grant usage on schema public to anon, authenticated, service_role;
    grant all on all tables in schema public to anon, authenticated, service_role;
    grant all on all sequences in schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  `);
  const t = await c.query(
    "select tablename from pg_tables where schemaname='public' order by 1",
  );
  console.log("GRANTS_OK");
  console.log(t.rows.map((r) => r.tablename).join(","));
  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
