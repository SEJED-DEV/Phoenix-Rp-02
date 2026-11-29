# Phase 1: Admin Console and Public Docs

Status: implemented and verified locally — 2026-11-29

## Scope

- `/admin` is a server-rendered, `force-dynamic` page gated by `roles.manage`.
- The console uses read-only database functions for roles, permissions, grants, assignments, users, and audit events.
- All mutations call the existing security-definer functions; the browser never writes those tables directly.
- `/app` links to `/admin` only for users with `roles.manage`.
- `/docs` is public and read-only. It asks visitors whether they are a user, a developer, or "here for the chaos" and routes them accordingly.
- Root routes `/readme`, `/contributing`, and `/changelog` render the real Markdown files without raw HTML.

## Security notes

- UI gating is convenience; database checks remain authoritative.
- `list_users_for_role_management()` casts `auth.users.email` to `text` so its declared return shape matches the underlying column type.
- `list_audit_events_for_management()` requires `audit.read`, not merely a valid session.
- Owner role controls remain: no assignment, disable, remove, permission edit, or system-role deletion through management functions.
- Markdown is rendered with `react-markdown` and `remark-gfm`; raw HTML is skipped. There is no browser editor for documentation.

## Verification

- Plain user calling `list_roles_for_management()` failed with `roles.manage permission required`.
- Owner-context calls returned the expected rows for role, permission, grant, assignment, user, and audit read functions after the email cast fix.
- A final `supabase db reset --local --no-seed --yes` applied all five migrations cleanly after that fix.
- Final advisors returned INFO-only unused-index notices for intentional indexes; no warnings or errors.
- `npm run check` passed locally on Node.js 22.21.0.
- `npm run build` passed locally on Node.js 22.21.0 with all documentation routes prerendered and `/admin` server-rendered on demand.
- Local Node.js 22.21.0 is below the declared Node.js 26 LTS target, so `EBADENGINE` warnings during installation are expected. Node 26 validation remains a release gate.
- Local test data was deleted after verification.
