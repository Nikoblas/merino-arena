-- Merino Arena schema + RLS
-- Paste in Supabase SQL Editor (free project)

create extension if not exists "pgcrypto";

grant usage on schema public to anon, authenticated, service_role;

-- Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

-- Organizations (multi-tenant)
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'scorer')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

-- Catalogs
create table if not exists public.clubs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.athletes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  club_id uuid references public.clubs(id) on delete set null,
  first_name text not null,
  last_name text not null,
  license text,
  created_at timestamptz not null default now()
);

create table if not exists public.horses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  passport text,
  created_at timestamptz not null default now()
);

-- Shows
create table if not exists public.shows (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  slug text not null unique,
  venue text,
  starts_on date,
  ends_on date,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.show_days (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references public.shows(id) on delete cascade,
  day_date date not null,
  label text,
  sort_order int not null default 0
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references public.shows(id) on delete cascade,
  show_day_id uuid not null references public.show_days(id) on delete cascade,
  name text not null,
  height_cm int,
  scheduled_at timestamptz,
  is_published boolean not null default false,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'finished')),
  sort_order int not null default 0
);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  horse_id uuid not null references public.horses(id) on delete cascade,
  club_id uuid references public.clubs(id) on delete set null,
  start_order int not null default 0,
  bib int,
  created_at timestamptz not null default now()
);

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null unique references public.entries(id) on delete cascade,
  faults numeric(6,2) not null default 0,
  time_seconds numeric(10,3),
  rank int,
  status text not null default 'pending' check (status in ('pending', 'ok', 'dns', 'ret', 'eli')),
  updated_at timestamptz not null default now()
);

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references public.shows(id) on delete cascade,
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  entry_id uuid references public.entries(id) on delete set null,
  concept text not null,
  amount_cents int not null,
  kind text not null check (kind in ('charge', 'payment')),
  paid_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

-- Helpers
create or replace function public.is_org_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = org_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.clubs enable row level security;
alter table public.athletes enable row level security;
alter table public.horses enable row level security;
alter table public.shows enable row level security;
alter table public.show_days enable row level security;
alter table public.classes enable row level security;
alter table public.entries enable row level security;
alter table public.results enable row level security;
alter table public.ledger_entries enable row level security;

-- Profiles
create policy "profiles read own" on public.profiles for select using (id = auth.uid());
create policy "profiles update own" on public.profiles for update using (id = auth.uid());

-- Organizations
create policy "orgs read member" on public.organizations for select using (public.is_org_member(id));
create policy "orgs insert authenticated" on public.organizations for insert with check (auth.uid() is not null);
create policy "orgs update member" on public.organizations for update using (public.is_org_member(id));

-- Memberships
create policy "memberships read own orgs" on public.memberships for select
  using (user_id = auth.uid() or public.is_org_member(organization_id));
create policy "memberships insert self owner" on public.memberships for insert
  with check (user_id = auth.uid());

-- Public read for published shows
create policy "shows public read published" on public.shows for select
  using (is_published = true or public.is_org_member(organization_id));
create policy "shows write member" on public.shows for all
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy "show_days public" on public.show_days for select
  using (exists (select 1 from public.shows s where s.id = show_id and (s.is_published or public.is_org_member(s.organization_id))));
create policy "show_days write" on public.show_days for all
  using (exists (select 1 from public.shows s where s.id = show_id and public.is_org_member(s.organization_id)))
  with check (exists (select 1 from public.shows s where s.id = show_id and public.is_org_member(s.organization_id)));

create policy "classes public" on public.classes for select
  using (exists (select 1 from public.shows s where s.id = show_id and ((s.is_published and is_published) or public.is_org_member(s.organization_id))));
create policy "classes write" on public.classes for all
  using (exists (select 1 from public.shows s where s.id = show_id and public.is_org_member(s.organization_id)))
  with check (exists (select 1 from public.shows s where s.id = show_id and public.is_org_member(s.organization_id)));

create policy "entries public" on public.entries for select
  using (exists (
    select 1 from public.classes c
    join public.shows s on s.id = c.show_id
    where c.id = class_id and ((s.is_published and c.is_published) or public.is_org_member(s.organization_id))
  ));
create policy "entries write" on public.entries for all
  using (exists (
    select 1 from public.classes c
    join public.shows s on s.id = c.show_id
    where c.id = class_id and public.is_org_member(s.organization_id)
  ))
  with check (exists (
    select 1 from public.classes c
    join public.shows s on s.id = c.show_id
    where c.id = class_id and public.is_org_member(s.organization_id)
  ));

create policy "results public" on public.results for select
  using (exists (
    select 1 from public.entries e
    join public.classes c on c.id = e.class_id
    join public.shows s on s.id = c.show_id
    where e.id = entry_id and ((s.is_published and c.is_published) or public.is_org_member(s.organization_id))
  ));
create policy "results write" on public.results for all
  using (exists (
    select 1 from public.entries e
    join public.classes c on c.id = e.class_id
    join public.shows s on s.id = c.show_id
    where e.id = entry_id and public.is_org_member(s.organization_id)
  ))
  with check (exists (
    select 1 from public.entries e
    join public.classes c on c.id = e.class_id
    join public.shows s on s.id = c.show_id
    where e.id = entry_id and public.is_org_member(s.organization_id)
  ));

-- Catalogs member-only (public needs names via joins in app with published entries - grant select via org or published entry)
create policy "clubs read" on public.clubs for select using (
  public.is_org_member(organization_id)
  or exists (
    select 1 from public.entries e
    join public.classes c on c.id = e.class_id
    join public.shows s on s.id = c.show_id
    where e.club_id = clubs.id and s.is_published and c.is_published
  )
);
create policy "clubs write" on public.clubs for all
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy "athletes read" on public.athletes for select using (
  public.is_org_member(organization_id)
  or exists (
    select 1 from public.entries e
    join public.classes c on c.id = e.class_id
    join public.shows s on s.id = c.show_id
    where e.athlete_id = athletes.id and s.is_published and c.is_published
  )
);
create policy "athletes write" on public.athletes for all
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy "horses read" on public.horses for select using (
  public.is_org_member(organization_id)
  or exists (
    select 1 from public.entries e
    join public.classes c on c.id = e.class_id
    join public.shows s on s.id = c.show_id
    where e.horse_id = horses.id and s.is_published and c.is_published
  )
);
create policy "horses write" on public.horses for all
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy "ledger member" on public.ledger_entries for all
  using (exists (select 1 from public.shows s where s.id = show_id and public.is_org_member(s.organization_id)))
  with check (exists (select 1 from public.shows s where s.id = show_id and public.is_org_member(s.organization_id)));

-- Realtime
alter publication supabase_realtime add table public.results;
alter publication supabase_realtime add table public.classes;
