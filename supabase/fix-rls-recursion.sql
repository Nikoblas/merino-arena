-- Fix: infinite recursion detected in policy for relation "profiles"
-- Ejecutar en Supabase → SQL Editor (o vía Postgres). Idempotente.

alter table public.profiles
  add column if not exists email text;
alter table public.profiles
  add column if not exists is_platform_admin boolean not null default false;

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

grant execute on function public.is_platform_admin() to anon, authenticated, service_role;
grant execute on function public.is_org_manager(uuid) to anon, authenticated, service_role;

-- Aitor = admin plataforma + email confirmado + owner
update public.profiles p
set
  email = coalesce(p.email, u.email),
  is_platform_admin = true,
  full_name = coalesce(nullif(p.full_name, ''), 'Aitor Merino')
from auth.users u
where u.id = p.id
  and lower(u.email) = 'amerino.amenabar@gmail.com';

update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where lower(email) = 'amerino.amenabar@gmail.com';

insert into public.memberships (organization_id, user_id, role)
select o.id, u.id, 'owner'
from public.organizations o
cross join auth.users u
where o.slug = 'equipo-merino'
  and lower(u.email) = 'amerino.amenabar@gmail.com'
on conflict (organization_id, user_id) do update set role = 'owner';

-- Quitar policies viejas recursivas y recrear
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
