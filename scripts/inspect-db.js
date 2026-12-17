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
  const t = await c.query(`
    select table_name, column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name in (
        'shows','classes','entries','results','athletes',
        'horses','clubs','show_days','show_messages'
      )
    order by table_name, ordinal_position
  `);
  console.log(t.rows.map((r) => `${r.table_name}.${r.column_name}`).join("\n"));
  const s = await c.query("select id, name, slug, is_published from shows");
  console.log("SHOWS", JSON.stringify(s.rows, null, 2));
  const cl = await c.query(
    "select id, name, height_cm, show_id from classes order by sort_order",
  );
  console.log("CLASSES", cl.rowCount, JSON.stringify(cl.rows, null, 2));
  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
