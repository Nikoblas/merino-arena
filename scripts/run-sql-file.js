const fs = require("fs");
const { Client } = require("pg");

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/run-sql-file.js <file.sql>");
  process.exit(1);
}

const c = new Client({
  host: "aws-0-eu-west-2.pooler.supabase.com",
  port: 6543,
  database: "postgres",
  user: "postgres.bosgvzawppfunmiuiqbo",
  password: process.env.SUPABASE_DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
});

async function main() {
  const sql = fs.readFileSync(file, "utf8");
  await c.connect();
  await c.query(sql);
  console.log("OK", file);
  await c.end();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
