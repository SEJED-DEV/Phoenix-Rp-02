alter table public.user_roles
  add column active boolean not null default true,
  add column updated_at timestamptz not null default now();

create table public.owner_bootstrap (
  singleton boolean primary key default true check (singleton),
  code_hash text not null check (length(code_hash) = 64),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  consumed_by uuid references auth.users (id) on delete set null
);

alter table public.owner_bootstrap enable row level security;

revoke all on table public.owner_bootstrap from anon, authenticated;

grant select on table public.roles to authenticated;
grant select on table public.permissions to authenticated;
grant select on table public.role_permissions to authenticated;
grant select on table public.user_roles to authenticated;

create policy "Roles are readable by signed-in users"
on public.roles
for select
to authenticated
using (true);

create policy "Permissions are readable by signed-in users"
on public.permissions
for select
to authenticated
using (true);

create policy "Users can read their own role assignments"
on public.user_roles
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Role grants are readable by role holders"
on public.role_permissions
for select
to authenticated
using (
  exists (
    select 1
    from public.user_roles as user_roles
    where user_roles.role_id = role_permissions.role_id
      and user_roles.user_id = (select auth.uid())
      and user_roles.active
  )
);

create function public.current_user_has_permission(p_permission_key text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles as user_roles
    join public.role_permissions as role_permissions
      on role_permissions.role_id = user_roles.role_id
    join public.permissions as permissions
      on permissions.id = role_permissions.permission_id
    where user_roles.user_id = (select auth.uid())
      and user_roles.active
      and permissions.key = p_permission_key
  );
$$;

revoke all on function public.current_user_has_permission(text) from public, anon;
grant execute on function public.current_user_has_permission(text) to authenticated;

create function public.consume_owner_bootstrap(p_code_hash text, p_user_id uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  owner_role_id uuid;
begin
  if p_user_id is null or p_code_hash is null then
    return false;
  end if;

  perform 1
  from public.owner_bootstrap
  where singleton
    and code_hash = p_code_hash
    and consumed_at is null
    and expires_at > now()
  for update;

  if not found then
    return false;
  end if;

  select id into owner_role_id
  from public.roles
  where key = 'owner';

  if owner_role_id is null then
    return false;
  end if;

  update public.owner_bootstrap
  set consumed_at = now(), consumed_by = p_user_id
  where singleton;

  insert into public.user_roles (user_id, role_id, active, assigned_by, created_at, updated_at)
  values (p_user_id, owner_role_id, true, p_user_id, now(), now())
  on conflict (user_id, role_id) do update
  set active = true, updated_at = now();

  return true;
end;
$$;

revoke all on function public.consume_owner_bootstrap(text, uuid) from public, anon, authenticated;
grant execute on function public.consume_owner_bootstrap(text, uuid) to service_role;
