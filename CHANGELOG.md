# Changelog

All notable changes to Phoenix RP 02 are documented here. This file uses Keep a Changelog formatting and Semantic Versioning where applicable.

## [Unreleased]

### Added

- Next.js App Router foundation with TypeScript, React, Tailwind CSS, ESLint, and npm checks.
- Node.js 26 LTS toolchain baseline via `.nvmrc` and `package.json` engines.
- Discord OAuth sign-in and callback flow.
- Server-side permission helper and one-time owner bootstrap flow.
- Database authorization core: roles, permissions, role grants, user role assignments, and permission checks.
- Service-role grant fixes for owner bootstrap and authorization tables.
- Role and permission management functions with owner-only checks and audit events.
- Role assignment create, disable, re-enable, and remove flows.
- Read-only management RPCs for roles, permissions, grants, assignments, users, and audit events.
- Owner-only `/admin` console for role, permission, assignment, and audit management.
- Public read-only `/docs` area with user, developer, and humorous entry points.
- Public route renderings of `README.md`, `CONTRIBUTING.md`, and `CHANGELOG.md` at `/readme`, `/contributing`, and `/changelog`.

### Changed

- `/app` now links to `/admin` only for users with `roles.manage`.
- Home and app pages now link to the public documentation.

### Notes

- Advisor checks on the fresh local database report INFO-only unused-index notices for intentional indexes. No warnings or errors are expected.
- Node.js 26 LTS validation remains a release gate until a Node 26 runtime is available locally.

## [0.1.0] - 2026-11-29

### Added

- Initial public repository with GNU AGPL-3.0 license.
- Phase 0 discovery record and Phase 1 architecture baseline.
