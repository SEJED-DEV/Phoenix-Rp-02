# Phase 1: Authorization Decisions

Status: accepted decisions — 2026-11-29

This document records the authorization semantics for Phoenix V1. It does not implement them.

## Role model

- A user may hold **multiple roles**.
- Effective permissions are the **union** of permissions granted by all active roles.
- V1 has no explicit deny permissions. Deny is expressed by absence of a grant.
- The built-in roles are `owner`, `admin`, and `user`.
- Every newly created Discord account automatically receives the `user` role.
- Authorization is always enforced server-side and at the database boundary. UI visibility is not an authorization control.

## Discord role synchronization

- V1 exposes an owner-triggered **sync with Discord** action.
- Three modes are wanted:
  1. **Disable old roles and add new** — deactivate the target user's existing role assignments, then add mapped roles from Discord.
  2. **Add new without disabling** — add mapped roles and leave existing assignments active.
  3. **Remove old and add new** — remove the target user's old role assignments, then add mapped roles from Discord.
- Sync never deletes a role definition globally. It affects only the target user's role assignments.
- Owner role assignments are never changed automatically by Discord sync.
- Exact schema representation of “disabled” versus “removed” assignments is an implementation detail for the next slice, but both must be reversible and auditable.

## Safety invariants

- First sign-in never grants `owner`.
- The first owner is promoted only through the one-time installer bootstrap credential.
- System roles require explicit protection from accidental removal or deletion.
- Permission checks must read current database state, not mutable claims in a long-lived token.

## Still open

- Whether disabled assignments are represented with an `active` flag or a timestamp.
- Which Discord roles map to which Phoenix roles.
- Sync failure, retry, and audit behavior.
- Whether the Discord bot is required before page permissions ship.
