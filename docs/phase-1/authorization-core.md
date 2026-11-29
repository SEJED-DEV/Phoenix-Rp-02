# Phase 1: Authorization Core

Status: implementation slice complete locally — 2026-11-29; Node.js 26 validation pending

This slice adds server-side authorization primitives and one-time owner bootstrap. It does not add role management UI, page permissions, Discord sync, or audit history.

## Database

Migrations:

- `supabase/migrations/20261129080220_initial_identity_and_authorization.sql` — existing identity/authorization foundation.
- `supabase/migrations/20261129145952_authorization_core.sql` — active assignments, bootstrap state, policies, and functions.
- `supabase/migrations/20261129150715_authorization_core_advisor_fixes.sql` — covering indexes and explicit bootstrap deny policy.
- `supabase/migrations/20261129151016_authorization_service_role_grants.sql` — DML grants required by the invoker-rights bootstrap function.

Schema and access:

- `user_roles` has `active` and `updated_at` columns.
- `owner_bootstrap` stores only a SHA-256 code hash, expiry, consumption time, and consumer.
- Authenticated users may read roles, permissions, their own assignments, and grants for their active roles. They have no direct write grants.
- `anon` and `authenticated` have no direct grants on `owner_bootstrap`. The explicit deny-all policy is defence in depth.
- `current_user_has_permission(text)` is an invoker-rights function that checks current active role assignments.
- `consume_owner_bootstrap(text, uuid)` is invoker-rights and executable only by `service_role`.
- `service_role` has exactly the needed grants: `SELECT, UPDATE` on `owner_bootstrap`, `SELECT` on `roles`, and `SELECT, INSERT, UPDATE` on `user_roles`. This was required because Supabase default privileges do not grant DML on tables owned by `postgres`.

## Application

- `SUPABASE_SERVICE_ROLE_KEY` is server-only and never prefixed with `NEXT_PUBLIC_`.
- `createSupabaseAdminClient()` is the only service-role client.
- `/bootstrap` accepts the installer-generated code after Discord sign-in and redirects to `/app` on success.
- `userHasPermission(key)` is the server-side permission helper for future protected routes and actions.
- `/bootstrap` is server-rendered on demand so availability is checked per request.

## Security properties

- No bootstrap plaintext is stored in the database or repository.
- Bootstrap fails closed when configuration or state is unavailable.
- A consumed or expired code cannot promote another account.
- Permission checks read current database state rather than token claims.
- Disabled assignments remain visible to their owner but no longer grant permissions.

## Validation checklist

- [x] Migration created with Supabase CLI.
- [x] Server-only service-role configuration added.
- [x] Bootstrap page and action added.
- [x] Permission helper added.
- [x] `npm run check` passed locally on Node.js `22.21.0` (lint: clean, typecheck: clean).
- [x] `npm run build` passed locally; `/bootstrap` is server-rendered on demand.
- [x] Migration applied and verified against a local Supabase database.
- [x] Advisors reviewed after migration verification.
- [ ] Validation repeated on Node.js 26 LTS before release.

## Verification record — 2026-11-29

Local verification used Supabase CLI `2.109.1`, Docker Desktop, and the local development stack. Local demo secrets remained in the local stack only; none were committed or reused.

### Applied migrations

`supabase db reset --local --no-seed --yes` applied all four migrations in order.

### Metadata checks

Verified directly against the local database:

- `user_roles` and `owner_bootstrap` column names, types, defaults, and nullability.
- Function signatures, return types, `search_path`, and security-definer flags.
- Execute privileges: `anon` cannot execute any checked function; `authenticated` can execute only `current_user_has_permission`; `service_role` can execute only `consume_owner_bootstrap` among the checked functions.
- Table grants: no direct `anon` or `authenticated` access to `owner_bootstrap`; read-only authenticated grants on the role catalog; corrected service-role DML grants.
- All expected RLS policies and covering indexes.

### Functional checks

Exercised through local PostgREST with signed development JWTs, plus direct SQL calls as `service_role`:

| Check | Result |
| --- | --- |
| New user gets an active `user` role and profile | Pass |
| Standard user sees only their own role assignments | Pass |
| Standard user sees no role grants and has no admin permission | Pass |
| Active `admin` assignment adds its grants and permissions | Pass |
| Inactive `admin` assignment stops granting permissions | Pass |
| Owner role grants all six catalogued permissions | Pass |
| Wrong bootstrap hash is rejected | Pass |
| Valid bootstrap hash is consumed once and grants owner to that user | Pass |
| Reusing a consumed bootstrap code is rejected | Pass |
| Expired bootstrap code is rejected | Pass |
| A second user never receives owner from the first user's bootstrap | Pass |
| Authenticated users cannot execute the bootstrap function | Pass |

All temporary users, assignments, and bootstrap rows created for these checks were deleted afterwards.

### Database advisors

- After the advisor-fix migration: `No issues found`.
- Final rerun after functional checks: one INFO-level unused-index notice for an intentional foreign-key index; no warnings or errors.

## Open items

- Bootstrap attempt rate limiting at the Cloudflare edge.
- Installer-side generation, storage, and display of the bootstrap code.
- Audit records for bootstrap consumption and role changes.
