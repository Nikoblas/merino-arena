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
  await c.connect();
  const res = await c.query(`
    update auth.users
    set email_confirmed_at = coalesce(email_confirmed_at, now())
    where email_confirmed_at is null
    returning id, email
  `);
  console.log("confirmed", res.rowCount, res.rows);
  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
