# Phoenix RP V2

Phoenix RP 02 is a community platform for one client and that client's community. The owner and staff manage the installation; community members use the pages and services they are allowed to access.

## Project status

The repository contains the Next.js foundation, Discord OAuth, server-side authorization and owner bootstrap, database-backed role and permission management with audit events, the owner-only `/admin` console, and a public read-only documentation area. Page management, Discord role sync, storage, monitoring, and community features are not implemented yet.

## Public documentation

The documentation site is public, read-only, and available at these routes:

- `/docs` — chooser for community members, developers, and the obviously necessary silly page.
- `/docs/user` — sign-in, default access, and safety basics for community members.
- `/docs/developer` — architecture, local setup, authorization, migrations, and verification commands.
- `/docs/funny` — the official unofficial snack-based onboarding checklist.
- `/readme` — this README, rendered safely from Markdown.
- `/contributing` — contribution rules, rendered safely from Markdown.
- `/changelog` — project changes, rendered safely from Markdown.

There is no browser editor for documentation. Change the Markdown files in the repository and rebuild to update the site.

## Repository documentation

- [Documentation index](docs/README.md) lists the Phase 0 and Phase 1 records.
- [Phase 0 project baseline](docs/phase-0/project-baseline.md) records confirmed requirements, architecture proposals, open decisions, and phase exit criteria.
- [Phase 1 architecture baseline](docs/phase-1/architecture-proposal.md) records the accepted deployment, data, identity, authorization, page, event, and operations boundaries.
- [Phase 1 toolchain baseline](docs/phase-1/toolchain-baseline.md) records the Node.js runtime, dependency, script, and validation baseline.
- [Phase 1 authorization decisions](docs/phase-1/authorization-decisions.md) records role, permission, default-role, and Discord sync semantics.
- [Phase 1 authorization core](docs/phase-1/authorization-core.md) records the server-side permission helpers and one-time owner bootstrap slice.
- [Phase 1 role management](docs/phase-1/role-management.md) records the role, permission, assignment, and audit design plus verification results.
- [Phase 1 admin console and docs](docs/phase-1/admin-console-and-docs.md) records the `/admin` console and public `/docs` slice.

## Development

Phoenix targets Node.js 26 LTS. The included `.nvmrc` selects that version.

```sh
nvm use
npm install
npm run dev
```

Run repository checks with:

```sh
npm run check
npm run build
```

For local database work:

```sh
supabase start
supabase db reset --local --no-seed --yes
supabase db advisors --local --type all --level info --fail-on error
```

The project uses Next.js App Router, TypeScript, React, Tailwind CSS, ESLint, and npm with self-hosted Supabase. The repository is licensed under GNU AGPL-3.0.
