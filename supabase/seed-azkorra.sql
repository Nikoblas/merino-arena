-- Seed: Jumping Azkorra Iurreta (Equipe 76340) → 19–20 dic 2026
-- Ejecutar en Supabase → SQL Editor (como postgres, bypass RLS)

-- 1) Confirmar usuario admin (Aitor) si existe
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email = 'amerino.amenabar@gmail.com';

update public.profiles p
set full_name = coalesce(nullif(p.full_name, ''), 'Aitor Merino')
from auth.users u
where u.id = p.id and lower(u.email) = 'amerino.amenabar@gmail.com';

-- 2) Organización
insert into public.organizations (id, name, slug)
values (
  '11111111-1111-1111-1111-111111111111',
  'Equipo Merino',
  'equipo-merino'
)
on conflict (slug) do update set name = excluded.name;

-- 3) Membership owner (si el usuario ya existe)
insert into public.memberships (organization_id, user_id, role)
select
  o.id,
  u.id,
  'owner'
from public.organizations o
cross join auth.users u
where o.slug = 'equipo-merino'
  and u.email = 'amerino.amenabar@gmail.com'
on conflict (organization_id, user_id) do nothing;

-- 4) Club
insert into public.clubs (id, organization_id, name)
values (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'CDH Azkorra de Iurreta'
)
on conflict (id) do nothing;

-- 5) Show publicado
insert into public.shows (
  id, organization_id, name, slug, venue, starts_on, ends_on, is_published
) values (
  '33333333-3333-3333-3333-333333333333',
  '11111111-1111-1111-1111-111111111111',
  'Jumping Azkorra Iurreta – CSS*',
  'jumping-azkorra-iurreta-2026',
  'Club Deportivo de Hípica Azkorra, Iurreta',
  '2026-12-19',
  '2026-12-20',
  true
)
on conflict (slug) do update set
  name = excluded.name,
  venue = excluded.venue,
  starts_on = excluded.starts_on,
  ends_on = excluded.ends_on,
  is_published = true;

-- 6) Días
insert into public.show_days (id, show_id, day_date, label, sort_order) values
  ('44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333333', '2026-12-19', 'Sábado 19', 0),
  ('44444444-4444-4444-4444-444444444402', '33333333-3333-3333-3333-333333333333', '2026-12-20', 'Domingo 20', 1)
on conflict (id) do nothing;

-- 7) Pruebas abiertas, numeración correlativa 01–10 (+ Cruzadas sábado)
delete from public.classes where show_id = '33333333-3333-3333-3333-333333333333';

insert into public.classes (
  show_id, show_day_id, name, height_cm, scheduled_at, is_published, status, sort_order
) values
-- Día 1
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444401', 'Cruzadas - Acc. sin desempate', 0, '2026-12-19 14:00:00+01', true, 'scheduled', -1),
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444401', '01 · 0,50 m - Acc. sin desempate 238.2.1', 50, '2026-12-19 14:25:00+01', true, 'scheduled', 0),
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444401', '02 · 0,70 m - Acc. sin desempate 238.2.1', 70, '2026-12-19 14:45:00+01', true, 'scheduled', 1),
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444401', '03 · 0,80 m - Acc. sin desempate 238.2.1', 80, '2026-12-19 15:25:00+01', true, 'scheduled', 2),
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444401', '04 · 1,00 m - Acc. sin desempate 238.2.1', 100, '2026-12-19 16:20:00+01', true, 'scheduled', 3),
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444401', '05 · 1,10 m - Acc. sin desempate 238.2.1', 110, '2026-12-19 17:00:00+01', true, 'scheduled', 4),
-- Día 2
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444402', '06 · 0,50 m - Acc. sin desempate 238.2.1', 50, '2026-12-20 10:30:00+01', true, 'scheduled', 0),
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444402', '07 · 0,70 m - Acc. sin desempate 238.2.1', 70, '2026-12-20 11:00:00+01', true, 'scheduled', 1),
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444402', '08 · 0,80 m - Acc. sin desempate 238.2.1', 80, '2026-12-20 11:35:00+01', true, 'scheduled', 2),
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444402', '09 · 1,00 m - Acc. sin desempate 238.2.1', 100, '2026-12-20 12:25:00+01', true, 'scheduled', 3),
('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444402', '10 · 1,10 m - Acc. sin desempate 238.2.1', 110, '2026-12-20 13:25:00+01', true, 'scheduled', 4);

-- 8) Inscripciones por prueba: POST /api/admin/import-azkorra-entries
--    (clubs SDU / Lucia & Alejandro / Burtotxa / Gaubea / Zelai Alai
--     + atletas + caballos + entries por día y altura)
