-- Restaurar Cruzadas sábado si falta
insert into public.classes (
  show_id, show_day_id, name, height_cm, scheduled_at, is_published, status, sort_order
)
select
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444401',
  'Cruzadas - Acc. sin desempate',
  0,
  '2026-12-19 14:00:00+01',
  true,
  'scheduled',
  -1
where not exists (
  select 1 from public.classes
  where show_id = '33333333-3333-3333-3333-333333333333'
    and show_day_id = '44444444-4444-4444-4444-444444444401'
    and (height_cm = 0 or lower(name) like '%cruzad%')
);
