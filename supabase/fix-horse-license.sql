-- Licencia en caballos (antes passport) + dorsal de entries ya no se usa en UI
-- Ejecutar en Supabase → SQL Editor

alter table public.horses
  add column if not exists license text;

-- Migrar valores antiguos si existía passport
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'horses' and column_name = 'passport'
  ) then
    update public.horses
    set license = coalesce(license, passport)
    where passport is not null;
  end if;
end $$;
