# Phase 1: Role, Permission, and Audit Management

Status: implemented and verified locally — 2026-11-29

This slice adds owner-controlled role administration and an audit trail. It does not add page permissions, Discord sync, or installer work.

## Scope

- Owners can create, rename, and delete custom roles.
- Owners can select which catalogued permissions a role grants.
- Owners can assign roles to users, disable assignments, re-enable them, and remove assignments.
- Owners and users with `audit.read` can view audit events.
- All mutations go through database functions that check permissions server-side and write audit records atomically.
- The UI is a server-rendered `/admin` page gated by `roles.manage`.

## Safety rules

- `roles.manage` is required for every mutation. UI gating is not the control.
- Permission keys come from the fixed catalog; V1 does not allow creating arbitrary permission keys.
- Role keys are immutable. Only name and description can be edited.
- The `owner` role cannot be deleted, reassigned through management functions, disabled, or have its permission set edited. Owner promotion remains bootstrap-only.
- System roles (`owner`, `admin`, `user`) cannot be deleted. Admin and user assignments can be managed.
- Disabled assignments remain as records and can be re-enabled. Removed assignments are deleted.
- Audit events do not store secrets or token values. They record actor, action, target, and small structured details.
- Audit events expire after 90 days through a service-role cleanup function. The scheduler is a later deployment slice.

## Data model

- `audit_events`: `id`, `occurred_at`, `expires_at`, `actor_user_id`, `action`, `target_type`, `target_id`, `details`.
- RLS allows `audit.read` holders to read audit events. No direct write grants are given to client roles.

## Function surface

- `create_role(key, name, description)`.
- `update_role(id, name, description)`.
- `delete_role(id)`.
- `set_role_permissions(id, permission_keys)`.
- `assign_user_role(user_id, role_id)`.
- `set_user_role_active(user_id, role_id, active)`.
- `remove_user_role(user_id, role_id)`.
- `list_users_for_role_management()`.
- `list_roles_for_management()`, `list_permissions_for_management()`, `list_role_permissions_for_management()`, `list_role_assignments_for_management()`, and `list_audit_events_for_management()` for read-only admin rendering.
- `delete_expired_audit_events()` for service-role cleanup.

## Verification checklist

- [x] Migration applied locally.
- [x] Advisor check completed.
- [x] Owner can manage roles and all changes are audited.
- [x] Non-owner cannot manage roles.
- [x] Owner role protections hold.
- [x] Disabled and removed assignments behave differently.
- [x] `npm run check` and `npm run build` pass.

## Verification results

- Non-owner `create_role` failed with `roles.manage permission required`.
- Owner created `moderator`, granted `pages.manage` and `audit.read`, and the assignment produced the expected permission through the authenticated REST probe.
- A plain user with only the default role saw no audit events and had no staff permissions.
- Disabling the assignment removed effective permissions while keeping the assignment record; re-enabling restored them. Removing the assignment deleted the record and removed the permissions.
- Owner role assignment, disable, remove, permission editing, and system-role deletion all failed with explicit database errors.
- An expired audit event was deleted by `delete_expired_audit_events()`.
- Audit actions observed: `role.created`, `role.permissions_set`, `user_role.assigned`, `user_role.disabled`, `user_role.enabled`, and `user_role.removed`.
- A plain user was denied the management read RPCs with `roles.manage permission required`; owner-context reads returned the expected rows.
- `list_users_for_role_management()` was corrected to cast `auth.users.email` to `text` so the function result shape matches the database column type.
- Local test users, custom role, assignments, and audit rows were deleted after verification.
- Final advisors returned INFO-only unused-index notices on the fresh local database; no warnings or errors.
