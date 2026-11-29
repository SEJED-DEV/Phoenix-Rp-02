import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import {
  assignUserRoleAction,
  createRoleAction,
  deleteRoleAction,
  removeUserRoleAction,
  setRolePermissionsAction,
  setUserRoleActiveAction,
  updateRoleAction,
} from "@/app/admin/actions";
import { signOut } from "@/app/login/actions";
import { getAuthenticatedUser } from "@/lib/auth/user";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type AdminPageProps = {
  searchParams: Promise<{ message?: string; error?: string }>;
};

type Role = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  is_system: boolean;
};

type Permission = {
  key: string;
  name: string;
  description: string | null;
};

type RolePermission = {
  role_id: string;
  permission_key: string;
};

type RoleAssignment = {
  user_id: string;
  role_id: string;
  active: boolean;
  updated_at: string;
};

type ManagedUser = {
  id: string;
  display_name: string;
  email: string | null;
  created_at: string;
};

type AuditEvent = {
  id: string;
  occurred_at: string;
  actor_user_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
};

function rowsFrom<T>(data: unknown): T[] {
  if (!Array.isArray(data)) {
    return [];
  }

  return data.filter((row): row is T => typeof row === "object" && row !== null);
}

function formatTimestamp(value: string): string {
  return `${value.slice(0, 19).replace("T", " ")} UTC`;
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">{description}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  await getAuthenticatedUser();

  const supabase = await createSupabaseServerClient();
  const { data: canManage, error: gateError } = await supabase.rpc(
    "current_user_has_permission",
    { p_permission_key: "roles.manage" }
  );

  if (gateError || canManage !== true) {
    redirect("/app?error=roles-manage-required");
  }

  const [
    rolesResult,
    permissionsResult,
    rolePermissionsResult,
    assignmentsResult,
    usersResult,
    auditResult,
    auditReadResult,
  ] = await Promise.all([
    supabase.rpc("list_roles_for_management"),
    supabase.rpc("list_permissions_for_management"),
    supabase.rpc("list_role_permissions_for_management"),
    supabase.rpc("list_role_assignments_for_management"),
    supabase.rpc("list_users_for_role_management"),
    supabase.rpc("list_audit_events_for_management"),
    supabase.rpc("current_user_has_permission", { p_permission_key: "audit.read" }),
  ]);

  const roles = rowsFrom<Role>(rolesResult.data);
  const permissions = rowsFrom<Permission>(permissionsResult.data);
  const rolePermissions = rowsFrom<RolePermission>(rolePermissionsResult.data);
  const assignments = rowsFrom<RoleAssignment>(assignmentsResult.data);
  const users = rowsFrom<ManagedUser>(usersResult.data);
  const auditEvents = rowsFrom<AuditEvent>(auditResult.data);
  const canReadAudit = auditReadResult.data === true;

  const rolesById = new Map(roles.map((role) => [role.id, role]));
  const usersById = new Map(users.map((user) => [user.id, user]));
  const permissionsByRole = new Map<string, Set<string>>();

  for (const grant of rolePermissions) {
    const existing = permissionsByRole.get(grant.role_id) ?? new Set<string>();
    existing.add(grant.permission_key);
    permissionsByRole.set(grant.role_id, existing);
  }

  const params = await searchParams;
  const notice = params.message ?? (params.error === "roles-manage-required" ? "You do not have permission to manage roles." : undefined);
  const loadError = [
    rolesResult.error,
    permissionsResult.error,
    rolePermissionsResult.error,
    assignmentsResult.error,
    usersResult.error,
  ].find((error) => error !== null);

  const assignableRoles = roles.filter((role) => role.key !== "owner");

  return (
    <main className="min-h-screen bg-stone-100 px-6 py-12 text-stone-950 sm:py-16">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div>
            <p className="text-sm font-semibold tracking-[0.2em] text-stone-600 uppercase">
              Administration
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Roles and access
            </h1>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Changes here are enforced by database functions and recorded in the audit log.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm font-medium transition hover:border-stone-950"
              href="/app"
            >
              Back to app
            </Link>
            <form action={signOut}>
              <button
                className="rounded-xl border border-stone-300 px-3 py-2 text-sm font-medium transition hover:border-stone-950"
                type="submit"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        {notice ? (
          <p className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700 shadow-sm" role="status">
            {notice}
          </p>
        ) : null}

        {loadError ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            Some administration data could not be loaded. Reload the page or check the local stack.
          </p>
        ) : null}

        <Section
          title="Create a role"
          description="Custom roles are granted only the permissions you select. Role keys cannot be changed later."
        >
          <form action={createRoleAction} className="grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-medium">
              Key
              <input
                className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-normal"
                name="key"
                pattern="[a-z][a-z0-9_.-]{1,62}"
                required
                title="Lowercase letters, numbers, dots, dashes, and underscores"
              />
            </label>
            <label className="text-sm font-medium">
              Name
              <input
                className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-normal"
                name="name"
                maxLength={80}
                required
              />
            </label>
            <label className="text-sm font-medium">
              Description
              <input
                className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-normal"
                maxLength={280}
                name="description"
              />
            </label>
            <button
              className="w-fit rounded-xl bg-stone-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800 sm:col-span-3"
              type="submit"
            >
              Create role
            </button>
          </form>
        </Section>

        <Section
          title="Roles and permissions"
          description="System roles are shown for context. Owner permissions are fixed and can only be seeded by the installer."
        >
          <div className="space-y-5">
            {roles.map((role) => {
              const granted = permissionsByRole.get(role.id) ?? new Set<string>();

              return (
                <article className="rounded-2xl border border-stone-200 p-5" key={role.id}>
                  <header className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold">{role.name}</h3>
                      <p className="mt-1 text-xs text-stone-500">
                        {role.key}
                        {role.is_system ? " · system role" : " · custom role"}
                      </p>
                    </div>
                    {!role.is_system ? (
                      <form action={deleteRoleAction}>
                        <input name="role_id" type="hidden" value={role.id} />
                        <button
                          className="rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-800 transition hover:border-red-500"
                          type="submit"
                        >
                          Delete role
                        </button>
                      </form>
                    ) : null}
                  </header>

                  <form action={updateRoleAction} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
                    <input name="role_id" type="hidden" value={role.id} />
                    <label className="text-xs font-medium text-stone-600">
                      Name
                      <input
                        className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-950"
                        defaultValue={role.name}
                        maxLength={80}
                        name="name"
                        required
                      />
                    </label>
                    <label className="text-xs font-medium text-stone-600">
                      Description
                      <input
                        className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-950"
                        defaultValue={role.description ?? ""}
                        key={`description-${role.id}-${role.description ?? ""}`}
                        maxLength={280}
                        name="description"
                      />
                    </label>
                    <button
                      className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium transition hover:border-stone-950"
                      type="submit"
                    >
                      Save details
                    </button>
                  </form>

                  {role.key === "owner" ? (
                    <p className="mt-5 rounded-xl bg-stone-100 px-3 py-2 text-xs text-stone-600">
                      Owner permissions are fixed. Bootstrap controls owner promotion.
                    </p>
                  ) : (
                    <form action={setRolePermissionsAction} className="mt-5 border-t border-stone-200 pt-5">
                      <input name="role_id" type="hidden" value={role.id} />
                      <fieldset>
                        <legend className="text-xs font-semibold tracking-wide text-stone-600 uppercase">
                          Permission grants
                        </legend>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {permissions.map((permission) => (
                            <label className="flex gap-2 text-sm text-stone-700" key={permission.key}>
                              <input
                                className="mt-1"
                                defaultChecked={granted.has(permission.key)}
                                name="permission_keys"
                                type="checkbox"
                                value={permission.key}
                              />
                              <span>
                                <span className="font-medium">{permission.name}</span>
                                <span className="block text-xs text-stone-500">{permission.key}</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <button
                        className="mt-4 rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium transition hover:border-stone-950"
                        type="submit"
                      >
                        Save permissions
                      </button>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        </Section>

        <Section
          title="Assign roles"
          description="Disabled assignments stay on record and can be re-enabled. Removed assignments are deleted. Owner assignments are never changed here."
        >
          <form action={assignUserRoleAction} className="grid gap-4 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end">
            <label className="text-sm font-medium">
              Member
              <select
                className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-normal"
                name="user_id"
                required
              >
                <option value="">Choose a member</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.display_name}
                    {user.email ? ` · ${user.email}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              Role
              <select
                className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-normal"
                name="role_id"
                required
              >
                <option value="">Choose a role</option>
                {assignableRoles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="rounded-xl bg-stone-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800"
              type="submit"
            >
              Assign
            </button>
          </form>

          <div className="mt-6 space-y-3 border-t border-stone-200 pt-6">
            {assignments.length === 0 ? (
              <p className="text-sm text-stone-500">No role assignments yet.</p>
            ) : (
              assignments.map((assignment) => {
                const role = rolesById.get(assignment.role_id);
                const user = usersById.get(assignment.user_id);

                return (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 px-4 py-3"
                    key={`${assignment.user_id}:${assignment.role_id}`}
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {user?.display_name ?? "Unknown member"} · {role?.name ?? "Unknown role"}
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        {assignment.active ? "Active" : "Disabled"} · updated {formatTimestamp(assignment.updated_at)}
                      </p>
                    </div>
                    {role?.key === "owner" ? (
                      <p className="text-xs text-stone-500">Bootstrap-managed</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <form action={setUserRoleActiveAction}>
                          <input name="user_id" type="hidden" value={assignment.user_id} />
                          <input name="role_id" type="hidden" value={assignment.role_id} />
                          <input name="active" type="hidden" value={assignment.active ? "false" : "true"} />
                          <button
                            className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium transition hover:border-stone-950"
                            type="submit"
                          >
                            {assignment.active ? "Disable" : "Enable"}
                          </button>
                        </form>
                        <form action={removeUserRoleAction}>
                          <input name="user_id" type="hidden" value={assignment.user_id} />
                          <input name="role_id" type="hidden" value={assignment.role_id} />
                          <button
                            className="rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-800 transition hover:border-red-500"
                            type="submit"
                          >
                            Remove
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </Section>

        {canReadAudit ? (
          <Section
            title="Audit history"
            description="The newest 200 events are shown here. Events expire automatically after 90 days."
          >
            {auditEvents.length === 0 ? (
              <p className="text-sm text-stone-500">No audit events yet.</p>
            ) : (
              <div className="space-y-3">
                {auditEvents.map((event) => (
                  <div className="rounded-2xl border border-stone-200 px-4 py-3" key={event.id}>
                    <p className="text-sm font-medium">{event.action}</p>
                    <p className="mt-1 text-xs text-stone-500">
                      {formatTimestamp(event.occurred_at)} · {event.target_type}
                      {event.actor_user_id ? ` · actor ${event.actor_user_id}` : ""}
                    </p>
                    <pre className="mt-2 overflow-x-auto text-xs text-stone-600">
                      {JSON.stringify(event.details ?? {})}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </Section>
        ) : null}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-5 text-sm text-stone-500">
          <span>Phoenix RP 02 · Role administration</span>
          <Link className="underline" href="/docs">
            Public documentation
          </Link>
        </footer>
      </div>
    </main>
  );
}
