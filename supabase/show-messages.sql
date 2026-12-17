-- Mensajes públicos por concurso (estilo online.equipe.com)

create table if not exists public.show_messages (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references public.shows(id) on delete cascade,
  title text not null,
  body text,
  kind text not null default 'info'
    check (kind in ('info', 'doc', 'alert', 'notice', 'contact')),
  sort_order int not null default 0,
  published_at timestamptz not null default now(),
  is_published boolean not null default true
);

create index if not exists show_messages_show_id_idx
  on public.show_messages (show_id, sort_order);

alter table public.show_messages enable row level security;

drop policy if exists "show_messages public read" on public.show_messages;
create policy "show_messages public read" on public.show_messages
  for select using (
    is_published = true
    and exists (
      select 1 from public.shows s
      where s.id = show_id
        and (s.is_published or public.is_org_member(s.organization_id))
    )
  );

drop policy if exists "show_messages write" on public.show_messages;
create policy "show_messages write" on public.show_messages
  for all
  using (
    exists (
      select 1 from public.shows s
      where s.id = show_id and public.is_org_member(s.organization_id)
    )
  )
  with check (
    exists (
      select 1 from public.shows s
      where s.id = show_id and public.is_org_member(s.organization_id)
    )
  );

grant select on public.show_messages to anon, authenticated;
grant all on public.show_messages to authenticated, service_role;

do $$
begin
  alter publication supabase_realtime add table public.show_messages;
exception
  when duplicate_object then null;
end $$;

-- Seed mensajes Azkorra (Equipe show 76340) → concurso Merino Arena
delete from public.show_messages
where show_id = '33333333-3333-3333-3333-333333333333';

insert into public.show_messages (show_id, title, body, kind, sort_order, published_at) values
(
  '33333333-3333-3333-3333-333333333333',
  'Informazio orokorra · Información general',
  'Información general del concurso Jumping Azkorra Iurreta.',
  'info',
  0,
  '2025-12-26 15:20:00+01'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Egitaraua · Avance de programa',
  'Documento de avance de programa del concurso.',
  'doc',
  1,
  '2025-12-26 15:21:00+01'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Ponizko Txapelketaren Araudia · Reglamento Cto de Ponis',
  'Reglamento del Campeonato de Ponis.',
  'doc',
  2,
  '2025-12-26 15:22:00+01'
),
(
  '33333333-3333-3333-3333-333333333333',
  'OHAR GARRANTZITSUAK · AVISOS IMPORTANTES',
  null,
  'alert',
  3,
  '2025-12-26 17:59:00+01'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Ostiral Pistak ixtea · Cierre de pistas Viernes',
  'Goiko pista · Pista Arriba – 18:00',
  'notice',
  4,
  '2025-12-26 17:59:00+01'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Hornidura banaketa · Entrega de suministros',
  'Entrega cada 3h de 9:00 a 19:00. Tel. 691 74 66 11 / 663 35 66 22',
  'contact',
  5,
  '2025-12-26 15:23:00+01'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Dokumentazioa · Documentación del caballo',
  'La documentación del caballo deberá entregarse en la secretaría del club antes del concurso.',
  'alert',
  6,
  '2025-12-26 15:23:00+01'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Aldaketak / ezeztapenak · Cambios o anulaciones',
  'Para cualquier cambio de prueba o anulación de inscripción, avisar al 663 35 66 22.',
  'contact',
  7,
  '2025-12-26 15:23:00+01'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Txakurrak · Perros',
  'Se ruega llevar a los perros con correa.',
  'notice',
  8,
  '2025-12-26 15:23:00+01'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Ferratzailea · Herrador',
  'Juan Jose Alvarez · Tel. 691 74 66 11',
  'contact',
  9,
  '2025-12-26 15:23:00+01'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Albaitaria · Veterinario',
  'Juan Jose Alvarez · Tel. 691 74 66 11',
  'contact',
  10,
  '2025-12-26 15:23:00+01'
);

-- Renumerar pruebas Azkorra in-place (sin borrar entries)
update public.classes set name = 'Cruzadas - Acc. sin desempate', sort_order = -1
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444401'
  and (height_cm = 0 or lower(name) like '%cruzad%');

update public.classes set name = '01 · 0,50 m - Acc. sin desempate 238.2.1', sort_order = 0
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444401' and height_cm = 50;

update public.classes set name = '02 · 0,70 m - Acc. sin desempate 238.2.1', sort_order = 1
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444401' and height_cm = 70;

update public.classes set name = '03 · 0,80 m - Acc. sin desempate 238.2.1', sort_order = 2
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444401' and height_cm = 80;

update public.classes set name = '04 · 1,00 m - Acc. sin desempate 238.2.1', sort_order = 3
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444401' and height_cm = 100;

update public.classes set name = '05 · 1,10 m - Acc. sin desempate 238.2.1', sort_order = 4
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444401' and height_cm = 110;

update public.classes set name = '06 · 0,50 m - Acc. sin desempate 238.2.1', sort_order = 0
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444402' and height_cm = 50;

update public.classes set name = '07 · 0,70 m - Acc. sin desempate 238.2.1', sort_order = 1
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444402' and height_cm = 70;

update public.classes set name = '08 · 0,80 m - Acc. sin desempate 238.2.1', sort_order = 2
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444402' and height_cm = 80;

update public.classes set name = '09 · 1,00 m - Acc. sin desempate 238.2.1', sort_order = 3
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444402' and height_cm = 100;

update public.classes set name = '10 · 1,10 m - Acc. sin desempate 238.2.1', sort_order = 4
where show_id = '33333333-3333-3333-3333-333333333333'
  and show_day_id = '44444444-4444-4444-4444-444444444402' and height_cm = 110;
