create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '90 days'),
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null check (action ~ '^[a-z][a-z0-9_.-]{2,80}$'),
  target_type text not null check (target_type ~ '^[a-z][a-z0-9_.-]{2,40}$'),
  target_id uuid,
  details jsonb not null default '{}'::jsonb
);

create index audit_events_occurred_at_idx on public.audit_events (occurred_at desc);
create index audit_events_expires_at_idx on public.audit_events (expires_at);
create index audit_events_actor_user_id_idx on public.audit_events (actor_user_id);

alter table public.audit_events enable row level security;

revoke all on table public.audit_events from anon, authenticated;
grant select on table public.audit_events to authenticated;

create policy "Audit events are readable by audit readers"
on public.audit_events
for select
to authenticated
using (public.current_user_has_permission('audit.read'));

create function public.assert_roles_manage()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.current_user_has_permission('roles.manage') then
    raise exception 'roles.manage permission required' using errcode = '42501';
  end if;
end;
$$;

create function public.log_audit_event(
  p_action text,
  p_target_type text,
  p_target_id uuid,
  p_details jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_events (actor_user_id, action, target_type, target_id, details)
  values ((select auth.uid()), p_action, p_target_type, p_target_id, coalesce(p_details, '{}'::jsonb));
end;
$$;

create function public.create_role(p_key text, p_name text, p_description text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role_id uuid;
begin
  perform public.assert_roles_manage();

  if p_key is null or p_key !~ '^[a-z][a-z0-9_.-]{1,62}$' then
    raise exception 'invalid role key' using errcode = '22023';
  end if;

  if p_name is null or char_length(p_name) not between 1 and 80 then
    raise exception 'invalid role name' using errcode = '22023';
  end if;

  if p_description is not null and char_length(p_description) > 280 then
    raise exception 'role description is too long' using errcode = '22023';
  end if;

  insert into public.roles (key, name, description, is_system)
  values (p_key, p_name, p_description, false)
  returning id into v_role_id;

  perform public.log_audit_event(
    'role.created',
    'role',
    v_role_id,
    jsonb_build_object('key', p_key)
  );

  return v_role_id;
end;
$$;

create function public.update_role(p_role_id uuid, p_name text, p_description text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text;
begin
  perform public.assert_roles_manage();

  if p_name is null or char_length(p_name) not between 1 and 80 then
    raise exception 'invalid role name' using errcode = '22023';
  end if;

  if p_description is not null and char_length(p_description) > 280 then
    raise exception 'role description is too long' using errcode = '22023';
  end if;

  select key into v_key from public.roles where id = p_role_id;

  if not found then
    return false;
  end if;

  update public.roles
  set name = p_name, description = p_description, updated_at = now()
  where id = p_role_id;

  perform public.log_audit_event(
    'role.updated',
    'role',
    p_role_id,
    jsonb_build_object('key', v_key)
  );

  return true;
end;
$$;

create function public.delete_role(p_role_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text;
  v_is_system boolean;
begin
  perform public.assert_roles_manage();

  select key, is_system into v_key, v_is_system from public.roles where id = p_role_id;

  if not found then
    return false;
  end if;

  if v_is_system then
    raise exception 'system roles cannot be deleted' using errcode = '23514';
  end if;

  delete from public.roles where id = p_role_id;

  perform public.log_audit_event(
    'role.deleted',
    'role',
    p_role_id,
    jsonb_build_object('key', v_key)
  );

  return true;
end;
$$;

create function public.set_role_permissions(p_role_id uuid, p_permission_keys text[])
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text;
begin
  perform public.assert_roles_manage();

  if p_permission_keys is null then
    raise exception 'permission keys are required' using errcode = '22023';
  end if;

  select key into v_key from public.roles where id = p_role_id;

  if not found then
    return false;
  end if;

  if v_key = 'owner' then
    raise exception 'owner permissions cannot be changed' using errcode = '23514';
  end if;

  if exists (
    select 1
    from unnest(p_permission_keys) as candidate(key)
    where candidate.key is null
       or not exists (
         select 1 from public.permissions where permissions.key = candidate.key
       )
  ) then
    raise exception 'unknown permission key' using errcode = '22023';
  end if;

  delete from public.role_permissions where role_id = p_role_id;

  insert into public.role_permissions (role_id, permission_id)
  select p_role_id, permissions.id
  from public.permissions
  where permissions.key = any(p_permission_keys);

  perform public.log_audit_event(
    'role.permissions_set',
    'role',
    p_role_id,
    jsonb_build_object('key', v_key, 'permission_keys', p_permission_keys)
  );

  return true;
end;
$$;

create function public.assign_user_role(p_user_id uuid, p_role_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role_key text;
begin
  perform public.assert_roles_manage();

  select key into v_role_key from public.roles where id = p_role_id;

  if not found then
    return false;
  end if;

  if v_role_key = 'owner' then
    raise exception 'owner role cannot be assigned here' using errcode = '23514';
  end if;

  if not exists (select 1 from auth.users where id = p_user_id) then
    return false;
  end if;

  insert into public.user_roles (user_id, role_id, assigned_by, active, created_at, updated_at)
  values (p_user_id, p_role_id, (select auth.uid()), true, now(), now())
  on conflict (user_id, role_id) do update
  set active = true, assigned_by = (select auth.uid()), updated_at = now();

  perform public.log_audit_event(
    'user_role.assigned',
    'user_role',
    p_user_id,
    jsonb_build_object('role_key', v_role_key)
  );

  return true;
end;
$$;

create function public.set_user_role_active(p_user_id uuid, p_role_id uuid, p_active boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role_key text;
begin
  perform public.assert_roles_manage();

  if p_active is null then
    raise exception 'active flag is required' using errcode = '22023';
  end if;

  select key into v_role_key from public.roles where id = p_role_id;

  if not found then
    return false;
  end if;

  if v_role_key = 'owner' then
    raise exception 'owner role status cannot be changed here' using errcode = '23514';
  end if;

  update public.user_roles
  set active = p_active, updated_at = now()
  where user_id = p_user_id and role_id = p_role_id;

  if not found then
    return false;
  end if;

  perform public.log_audit_event(
    case when p_active then 'user_role.enabled' else 'user_role.disabled' end,
    'user_role',
    p_user_id,
    jsonb_build_object('role_key', v_role_key)
  );

  return true;
end;
$$;

create function public.remove_user_role(p_user_id uuid, p_role_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role_key text;
begin
  perform public.assert_roles_manage();

  select key into v_role_key from public.roles where id = p_role_id;

  if not found then
    return false;
  end if;

  if v_role_key = 'owner' then
    raise exception 'owner role cannot be removed here' using errcode = '23514';
  end if;

  delete from public.user_roles where user_id = p_user_id and role_id = p_role_id;

  if not found then
    return false;
  end if;

  perform public.log_audit_event(
    'user_role.removed',
    'user_role',
    p_user_id,
    jsonb_build_object('role_key', v_role_key)
  );

  return true;
end;
$$;

create function public.list_users_for_role_management()
returns table (id uuid, display_name text, email text, created_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_roles_manage();

  return query
  select
    users.id,
    coalesce(profiles.display_name, 'Member'::text) as display_name,
    users.email::text as email,
    users.created_at
  from auth.users as users
  left join public.profiles as profiles on profiles.id = users.id
  order by users.created_at desc
  limit 200;
end;
$$;

create function public.delete_expired_audit_events()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted bigint;
begin
  delete from public.audit_events where expires_at <= now();
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

create function public.list_roles_for_management()
returns table (id uuid, key text, name text, description text, is_system boolean)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_roles_manage();

  return query
  select roles.id, roles.key, roles.name, roles.description, roles.is_system
  from public.roles
  order by roles.is_system desc, roles.name;
end;
$$;

create function public.list_permissions_for_management()
returns table (key text, name text, description text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_roles_manage();

  return query
  select permissions.key, permissions.name, permissions.description
  from public.permissions
  order by permissions.name;
end;
$$;

create function public.list_role_permissions_for_management()
returns table (role_id uuid, permission_key text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_roles_manage();

  return query
  select role_permissions.role_id, permissions.key
  from public.role_permissions
  join public.permissions on permissions.id = role_permissions.permission_id
  order by permissions.name;
end;
$$;

create function public.list_role_assignments_for_management()
returns table (user_id uuid, role_id uuid, active boolean, updated_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_roles_manage();

  return query
  select user_roles.user_id, user_roles.role_id, user_roles.active, user_roles.updated_at
  from public.user_roles
  order by user_roles.updated_at desc;
end;
$$;

create function public.list_audit_events_for_management()
returns table (
  id uuid,
  occurred_at timestamptz,
  actor_user_id uuid,
  action text,
  target_type text,
  target_id uuid,
  details jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.current_user_has_permission('audit.read') then
    raise exception 'audit.read permission required' using errcode = '42501';
  end if;

  return query
  select
    audit_events.id,
    audit_events.occurred_at,
    audit_events.actor_user_id,
    audit_events.action,
    audit_events.target_type,
    audit_events.target_id,
    audit_events.details
  from public.audit_events
  order by audit_events.occurred_at desc
  limit 200;
end;
$$;

revoke all on function public.assert_roles_manage() from public, anon, authenticated, service_role;
revoke all on function public.log_audit_event(text, text, uuid, jsonb) from public, anon, authenticated, service_role;
revoke all on function public.delete_expired_audit_events() from public, anon, authenticated, service_role;

revoke all on function public.create_role(text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.update_role(uuid, text, text) from public, anon, authenticated, service_role;
revoke all on function public.delete_role(uuid) from public, anon, authenticated, service_role;
revoke all on function public.set_role_permissions(uuid, text[]) from public, anon, authenticated, service_role;
revoke all on function public.assign_user_role(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function public.set_user_role_active(uuid, uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.remove_user_role(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function public.list_users_for_role_management() from public, anon, authenticated, service_role;
revoke all on function public.list_roles_for_management() from public, anon, authenticated, service_role;
revoke all on function public.list_permissions_for_management() from public, anon, authenticated, service_role;
revoke all on function public.list_role_permissions_for_management() from public, anon, authenticated, service_role;
revoke all on function public.list_role_assignments_for_management() from public, anon, authenticated, service_role;
revoke all on function public.list_audit_events_for_management() from public, anon, authenticated, service_role;

grant execute on function public.create_role(text, text, text) to authenticated;
grant execute on function public.update_role(uuid, text, text) to authenticated;
grant execute on function public.delete_role(uuid) to authenticated;
grant execute on function public.set_role_permissions(uuid, text[]) to authenticated;
grant execute on function public.assign_user_role(uuid, uuid) to authenticated;
grant execute on function public.set_user_role_active(uuid, uuid, boolean) to authenticated;
grant execute on function public.remove_user_role(uuid, uuid) to authenticated;
grant execute on function public.list_users_for_role_management() to authenticated;
grant execute on function public.list_roles_for_management() to authenticated;
grant execute on function public.list_permissions_for_management() to authenticated;
grant execute on function public.list_role_permissions_for_management() to authenticated;
grant execute on function public.list_role_assignments_for_management() to authenticated;
grant execute on function public.list_audit_events_for_management() to authenticated;
grant execute on function public.delete_expired_audit_events() to service_role;
