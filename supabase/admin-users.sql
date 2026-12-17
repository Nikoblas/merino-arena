-- Admin de plataforma + email en profiles + políticas para gestionar miembros
-- Ejecutar en Supabase → SQL Editor (idempotente; se puede re-ejecutar)
--
-- Importante: las comprobaciones de admin NO deben leer public.profiles
-- desde una policy de profiles (ni memberships↔memberships sin security definer),
-- o Postgres lanza: infinite recursion detected in policy for relation "profiles".

alter table public.profiles
  add column if not exists email text;

alter table public.profiles
  add column if not exists is_platform_admin boolean not null default false;

-- Lecturas auxiliares sin RLS (evitan recursión en policies)
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_platform_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

create or replace function public.is_org_manager(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = org_id
      and m.user_id = auth.uid()
      and m.role in ('owner', 'admin')
  );
$$;

grant execute on function public.is_platform_admin() to anon, authenticated;
grant execute on function public.is_org_manager(uuid) to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, is_platform_admin)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.email,
    lower(coalesce(new.email, '')) = 'amerino.amenabar@gmail.com'
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(public.profiles.full_name, excluded.full_name);
  return new;
end;
$$;

-- Backfill
update public.profiles p
set
  email = coalesce(p.email, u.email),
  is_platform_admin = (lower(u.email) = 'amerino.amenabar@gmail.com')
from auth.users u
where u.id = p.id;

-- Policies (drop + create para poder re-aplicar)
drop policy if exists "profiles read own" on public.profiles;
drop policy if exists "profiles read own or mates or platform admin" on public.profiles;
drop policy if exists "profiles update own" on public.profiles;
drop policy if exists "profiles platform admin update" on public.profiles;

create policy "profiles read own or mates or platform admin" on public.profiles
  for select using (
    id = auth.uid()
    or public.is_platform_admin()
    or exists (
      select 1 from public.memberships mine
      join public.memberships theirs
        on theirs.organization_id = mine.organization_id
      where mine.user_id = auth.uid()
        and theirs.user_id = profiles.id
    )
  );

create policy "profiles update own" on public.profiles
  for update using (id = auth.uid());

create policy "profiles platform admin update" on public.profiles
  for update using (public.is_platform_admin());

drop policy if exists "memberships read own orgs" on public.memberships;
create policy "memberships read own orgs" on public.memberships
  for select using (
    user_id = auth.uid()
    or public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

drop policy if exists "memberships insert self owner" on public.memberships;
drop policy if exists "memberships insert by owner admin or platform" on public.memberships;
drop policy if exists "memberships update by owner admin or platform" on public.memberships;
drop policy if exists "memberships delete by owner admin or platform" on public.memberships;

create policy "memberships insert by owner admin or platform" on public.memberships
  for insert with check (
    user_id = auth.uid()
    or public.is_org_manager(organization_id)
    or public.is_platform_admin()
  );

create policy "memberships update by owner admin or platform" on public.memberships
  for update using (
    public.is_org_manager(organization_id)
    or public.is_platform_admin()
  );

create policy "memberships delete by owner admin or platform" on public.memberships
  for delete using (
    public.is_org_manager(organization_id)
    or public.is_platform_admin()
  );

drop policy if exists "orgs read member" on public.organizations;
drop policy if exists "orgs read member or platform admin" on public.organizations;

create policy "orgs read member or platform admin" on public.organizations
  for select using (
    public.is_org_member(id)
    or public.is_platform_admin()
  );
