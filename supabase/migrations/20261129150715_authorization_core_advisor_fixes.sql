create index owner_bootstrap_consumed_by_idx
on public.owner_bootstrap (consumed_by);

create index user_roles_assigned_by_idx
on public.user_roles (assigned_by);

create policy "No direct access to owner bootstrap"
on public.owner_bootstrap
for all
to authenticated
using (false)
with check (false);
