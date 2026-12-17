-- Admin de plataforma + email en profiles + políticas para gestionar miembros
-- Ejecutar en Supabase → SQL Editor

alter table public.profiles
  add column if not exists email text;

alter table public.profiles
  add column if not exists is_platform_admin boolean not null default false;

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

-- Lectura de perfiles entre compañeros de org o admin de plataforma
drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own or mates or platform admin" on public.profiles
  for select using (
    id = auth.uid()
    or exists (
      select 1 from public.memberships mine
      join public.memberships theirs
        on theirs.organization_id = mine.organization_id
      where mine.user_id = auth.uid()
        and theirs.user_id = profiles.id
    )
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.is_platform_admin
    )
  );

create policy "profiles platform admin update" on public.profiles
  for update using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.is_platform_admin
    )
  );

-- Owners/admins pueden añadir miembros (no solo self-signup)
drop policy if exists "memberships insert self owner" on public.memberships;
create policy "memberships insert by owner admin or platform" on public.memberships
  for insert with check (
    user_id = auth.uid()
    or exists (
      select 1 from public.memberships m
      where m.organization_id = memberships.organization_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.is_platform_admin
    )
  );

create policy "memberships update by owner admin or platform" on public.memberships
  for update using (
    exists (
      select 1 from public.memberships m
      where m.organization_id = memberships.organization_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.is_platform_admin
    )
  );

create policy "memberships delete by owner admin or platform" on public.memberships
  for delete using (
    exists (
      select 1 from public.memberships m
      where m.organization_id = memberships.organization_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.is_platform_admin
    )
  );

-- Platform admin ve todas las orgs
drop policy if exists "orgs read member" on public.organizations;
create policy "orgs read member or platform admin" on public.organizations
  for select using (
    public.is_org_member(id)
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.is_platform_admin
    )
  );
