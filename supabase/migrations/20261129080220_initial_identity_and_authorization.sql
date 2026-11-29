create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  avatar_url text check (char_length(avatar_url) <= 2048),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_.-]{1,62}$'),
  name text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 280),
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_.-]{2,80}$'),
  name text not null check (char_length(name) between 1 and 120),
  description text check (char_length(description) <= 280),
  created_at timestamptz not null default now()
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete cascade,
  assigned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create index user_roles_role_id_idx on public.user_roles (role_id);
create index role_permissions_permission_id_idx on public.role_permissions (permission_id);

insert into public.roles (key, name, description, is_system)
values
  ('owner', 'Owner', 'Full control of this installation.', true),
  ('admin', 'Administrator', 'Administrative access assigned by an owner.', true),
  ('user', 'User', 'Standard authenticated community member.', true);

insert into public.permissions (key, name, description)
values
  ('site.manage', 'Manage site', 'Manage site-wide settings and configuration.'),
  ('roles.manage', 'Manage roles', 'Create roles and manage role assignments.'),
  ('pages.manage', 'Manage pages', 'Create, edit, publish, and remove pages.'),
  ('blocks.manage', 'Manage page blocks', 'Create and configure page blocks.'),
  ('members.manage', 'Manage members', 'Manage community member access.'),
  ('audit.read', 'Read audit history', 'View security and administrative audit history.');

insert into public.role_permissions (role_id, permission_id)
select roles.id, permissions.id
from public.roles
cross join public.permissions
where roles.key = 'owner';

insert into public.role_permissions (role_id, permission_id)
select roles.id, permissions.id
from public.roles
join public.permissions on permissions.key in ('pages.manage', 'blocks.manage', 'members.manage', 'audit.read')
where roles.key = 'admin';

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(left(new.raw_user_meta_data ->> 'full_name', 80), ''),
      nullif(left(new.raw_user_meta_data ->> 'name', 80), ''),
      nullif(left(new.raw_user_meta_data ->> 'preferred_username', 80), ''),
      'Member'
    )
  );

  insert into public.user_roles (user_id, role_id)
  select new.id, roles.id
  from public.roles
  where roles.key = 'user';

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public;

alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.roles from anon, authenticated;
revoke all on table public.permissions from anon, authenticated;
revoke all on table public.role_permissions from anon, authenticated;
revoke all on table public.user_roles from anon, authenticated;

grant select, update on table public.profiles to authenticated;

create policy "Profiles can be read by their owner"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

create policy "Profiles can be updated by their owner"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);
