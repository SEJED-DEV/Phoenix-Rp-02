# Phase 0: Project Baseline

Status: in progress

This document records the product boundaries and technical facts available before feature implementation. Confirmed requirements, architecture proposals, and unresolved choices are kept separate so proposals do not become accidental commitments.

## Current repository state

- Next.js App Router with TypeScript, React, Tailwind CSS, ESLint, and npm.
- TypeScript strict mode is enabled.
- The starter page is a foundation status screen.
- Authentication, database access, role management, page management, file storage, and monitoring have not been implemented.
- The repository is licensed under GNU AGPL-3.0.
- The working tree is local and uncommitted.

## Confirmed product requirements

### Product boundary

- One client operates one hosted installation for that client's community.
- This is not a multi-customer page-building service.
- The client and its staff manage the site; community members use the pages and services they are allowed to access.

### Accounts and authorization

- Accounts must support login. Public sign-up can be enabled or disabled by the owner.
- Google and Discord sign-in are desired. The exact provider rollout is not set.
- Default roles include owner, admin, and user. The owner can create and manage roles and permissions.
- Permissions may apply to a page or to content within a page.
- Discord roles may be mapped to site roles or permissions.
- A first owner must be established during initial setup. The secure bootstrap flow is unresolved.

### Community capabilities

- The owner may create and manage pages and their design.
- Pages may contain different kinds of content and community features, including real-time chat and Discord-derived content or events.
- The permission model must apply to individual page content as well as whole pages.
- V1 uses reviewed built-in blocks. Any future custom-code capability requires a separate isolation and security design.

### Hosting, data, and operations

- The client hosts the installation and wants a simple startup experience on Linux.
- Development is on Windows. The client production host will run Linux.
- The host should recover application services after an unexpected stop. An intentional shutdown initiated by the owner must stay stopped.
- The client is responsible for machine-level backups. Whether the application also provides data export or backup tooling is unresolved.
- The owner expects persistent storage for accounts, pages, uploaded files, logs, request records, IP addresses, Discord events, and monitoring data.
- Retain logs and event records for 90 days. Durable community content remains until an authorized owner deletes it.
- A previous site reportedly reached about 10 GB of database data and 1,300 requests per minute. Treat this as a sizing reference, not a measured target or service-level objective for this system.
- The client wants application, host-machine, and Discord-server monitoring. Metrics, alerting, and retention are unresolved.
- GNU AGPL-3.0 was selected for this project.

## Architecture decisions and proposals

### Confirmed direction

| ID | Decision | Status |
| --- | --- | --- |
| P0-01 | Build the application with Next.js. | Confirmed |
| P0-02 | Use self-hosted Supabase as the backend direction. | Confirmed direction; deployment and service boundaries still require validation |
| P0-03 | Keep the application specific to one client installation. | Confirmed |
| P0-04 | Use configurable roles and permissions, including page and content-level access. | Confirmed requirement |
| P0-05 | Keep project work local until the owner explicitly requests a commit. | Confirmed workflow |
| P0-06 | Develop on Windows and target Linux for the client production host. | Confirmed |
| P0-07 | Use reviewed built-in page blocks for V1. Arbitrary owner-authored code is outside V1. | Confirmed |
| P0-08 | Retain logs and event records for 90 days. Keep durable community content until an authorized owner deletes it. | Confirmed |

### Proposed guardrails for the next design phase

These are recommendations, not implementation decisions yet.

- Treat PostgreSQL as the authoritative store for structured application data.
- Keep authorization checks on the server and enforce database access with Row Level Security where applicable. Hiding a control in the interface is not an authorization check.
- Model permissions as stable keys and role assignments as data. Avoid storing the only copy of a user's effective permissions in a long-lived token, because role changes need to take effect promptly.
- Use a defined set of reviewed page blocks for the first page builder. Do not execute owner-authored JavaScript in the application process.
- Keep uploaded binary files in object storage rather than storing file bytes in relational rows. The storage provider and backup semantics remain open.
- Separate operational logs, request telemetry, Discord events, and business records by purpose and lifecycle instead of placing every record in one unbounded table.
- Keep secrets and machine-level connection credentials in operator-controlled configuration. Do not expose secret values through ordinary web settings.
- Treat IP addresses, authentication events, Discord events, and detailed activity logs as sensitive data. Restrict access and define retention, export, and deletion rules before implementation.

## Open decisions

1. **Linux deployment:** Select the supported Linux distributions and versions, installation privileges, and whether the production host is headless.
2. **Runtime supervision:** Decide how the one-click launcher, service restart, intentional shutdown flag, upgrades, and recovery interact.
3. **Supabase deployment:** Confirm which Supabase services are required, how they are deployed and upgraded, and what is supported for the target host.
4. **Authentication:** Choose the initial methods, email verification and password reset flows, provider configuration, and safe owner bootstrap.
5. **Authorization model:** Define role inheritance or its absence, permission keys, Discord role synchronization, conflict resolution, and expected revocation timing.
6. **Page builder:** Define the initial allowed block types, validation rules, and moderation/revision workflow.
7. **Storage and data sizing:** Set data categories, estimated growth, upload limits, request-rate targets, and the storage plan for 90-day logs and Discord event records.
8. **Backups and recovery:** Clarify how the operator's machine backup process works with database, object storage, configuration, and restore verification.
9. **Email delivery:** Select a provider for verification, password resets, and other account mail. The earlier provider discussion did not resolve a production choice.
10. **Privacy and audit:** Define the purpose and access policy for IP addresses and activity records, plus retention and deletion behavior for each category.
11. **Monitoring:** Define what is monitored, where metrics are stored, which alerts are needed, and whether monitoring data shares the 90-day retention.

## Official deployment constraints reviewed

The following facts were checked against vendor documentation on 2026-11-29:

- The supported self-hosting guide deploys Supabase with Docker Compose. Supabase's local CLI stack is for development and testing, is not production-hardened, and must not be exposed to external traffic. [Self-hosting overview](https://supabase.com/docs/guides/self-hosting) · [Docker deployment](https://supabase.com/docs/guides/self-hosting/docker)
- A self-hosted Supabase operator is responsible for host maintenance, service configuration, PostgreSQL maintenance, scaling, backups, and disaster recovery. Managed backups and point-in-time recovery are not included in self-hosting. Most settings use environment variables; self-hosted OAuth provider settings are also configured through the Compose deployment. [Self-hosting responsibilities](https://supabase.com/docs/guides/self-hosting) · [Auth configuration](https://supabase.com/docs/guides/self-hosting/auth/config)
- Docker Desktop supports Linux containers on supported Windows desktop editions through WSL 2, but Docker says Docker Desktop is not supported on Windows Server. This makes the exact customer host OS a production architecture decision, not just a development preference. [Docker Desktop on Windows](https://docs.docker.com/desktop/setup/install/windows-install/)
- Next.js supports Node.js or Docker self-hosting. Its guide recommends placing a reverse proxy in front of the Next.js server for request validation, rate limits, payload limits, and protection against slow or malformed requests. [Next.js self-hosting](https://nextjs.org/docs/app/guides/self-hosting)

### Recommendation to evaluate in Phase 1

- Use Windows as the development environment and a supported Linux host for the production container stack.
- Confirm the exact Linux distribution support matrix and installer privileges before promising a one-click setup.
- Use the production Supabase Compose deployment, not the Supabase CLI development stack. Put the application and Supabase behind a controlled reverse-proxy edge.
- Separate ordinary app settings from deployment secrets and infrastructure settings. The owner can manage safe business settings in the UI, while OAuth secrets, database credentials, signing keys, and Supabase service configuration remain operator-controlled. A web form should not become a general-purpose editor for host secrets.
- Plan explicit database and object-storage backup/restore procedures even though the client owns machine-level backups. A second folder on the same machine is not sufficient disaster recovery on its own.

These are recommendations based on the documented requirements and vendor constraints. They are not yet accepted architecture decisions.

## Phase 0 exit criteria

- [x] Record the product boundary and user-confirmed requirements.
- [x] Record the current repository baseline without claiming features that do not exist.
- [x] Separate confirmed choices from proposals and open decisions.
- [ ] Resolve deployment and recovery architecture before implementing the installer or background services.
- [ ] Resolve the first authentication and authorization design before implementing account flows.
- [ ] Define the initial data categories and retention rules before implementing detailed logging.

## Next phase

Phase 1 will produce architecture decision records for deployment, authentication and authorization, persistence and files, and event/logging flows. Feature code should start only after the relevant decision record is accepted.
