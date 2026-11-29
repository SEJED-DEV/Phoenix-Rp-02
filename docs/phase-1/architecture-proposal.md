# Phase 1: Architecture Proposal

Status: accepted architecture baseline — owner approved 2026-11-29

This document turns the completed Phase 0 decisions into the system shape for Phase 1. Implementation proceeds incrementally; each still-open item must be resolved before the feature that depends on it.

## Confirmed inputs

- Development happens on Windows; the production host is Ubuntu Server 24.04 LTS.
- Node.js 26 LTS is the runtime target for Phoenix and CLI tooling. Framework security patches stay current.
- The client runs one installation for one community.
- The application uses Next.js and self-hosted Supabase. V1 deploys PostgreSQL, Auth, Storage, and Realtime.
- Accounts, configurable roles, page permissions, and content-block permissions are required.
- Discord OAuth is the only first-release sign-in method. Any Discord user may sign in; roles and permissions decide access. Email/password and Google sign-in are deferred.
- The first owner comes from a one-time installer-generated bootstrap credential that is consumed on use, after which the bootstrap route is disabled.
- The public edge is Cloudflare Tunnel. TLS terminates at Cloudflare and the origin needs no inbound ports.
- systemd owns the desired service state: start-on-boot and restart-on-failure are OS-managed, while an intentional shutdown remains stopped.
- Discord events and files should be available to the platform, with operational monitoring.
- V1 uses reviewed built-in page blocks. Arbitrary owner-authored code is outside V1.
- The client owns machine-level backups. Phoenix provides restore documentation and scripts.
- Public delivery includes source, official artifacts, and a Linux installer binary that prompts for secrets and does not require cloning the repository.
- `.sad` is deferred and excluded from Phase 1; it is not a database security control.
- Logs and event records are retained for 90 days. Durable community content remains until an authorized owner deletes it.
- GNU AGPL-3.0 was selected. The V1 threat model is accepted: public source, client-controlled host, inspectable server code, and security enforced server-side.

## Proposed service layout

```mermaid
flowchart LR
    Browser[Community browser] --> CF[Cloudflare edge]
    CF --> Tunnel[cloudflared Tunnel]
    Tunnel --> Web[Next.js web application]
    Web --> Auth[Supabase Auth]
    Web --> DB[(PostgreSQL)]
    Web --> Files[Supabase Storage]
    Web --> RT[Supabase Realtime]
    Discord[Discord Gateway] --> Bot[Discord worker]
    Bot --> DB
    Bot --> Events[(Event and telemetry store)]
    Web --> Events
    Host[Ubuntu host, systemd, and containers] --> Monitor[Monitoring collector]
    Web --> Monitor
    Bot --> Monitor
```

The origin exposes no inbound public ports. Cloudflare terminates public TLS and forwards only the application route through the tunnel. Database administration, Supabase Studio, and internal monitoring interfaces stay off the public route unless a separate authenticated access path is deliberately designed. The tunnel management mode, token handling, DNS ownership, and Cloudflare security settings remain Phase 1 configuration decisions.

## Architecture proposals

### A1. Deployment and runtime

**Decision:** Run the production stack on **Ubuntu Server 24.04 LTS** using Docker Engine and the self-hosted Supabase Compose deployment. Run Phoenix on **Node.js 26 LTS** as a systemd-managed service or container. Keep Windows as a development machine only.

**Decision:** The public edge is **Cloudflare Tunnel**. `cloudflared` runs under systemd, public TLS terminates at Cloudflare, and the origin exposes no inbound ports. Cloudflare account/domain ownership, tunnel management mode, token rotation, DNS records, and WAF/Access/Turnstile scope are operator configuration, not application source.

**Decision:** systemd owns desired state for Phoenix, `cloudflared`, and the Docker-backed services: start-on-boot and restart-on-failure are OS-managed; an intentional stop persists until the unit is started again. Container restart policies must not override that state.

**Decision:** Public delivery includes source, official artifacts, and a **Linux installer binary** for Ubuntu 24.04. The installer checks prerequisites, prompts for secrets, writes protected runtime configuration, installs the stack, starts services, reports health, performs updates, and supports intentional shutdown. Secrets are never embedded in the binary, committed to Git, written to logs, or exposed to the browser.

**Constraints:** The Supabase CLI development stack is not the production deployment. Self-hosted Supabase makes the operator responsible for operating, securing, updating, monitoring, and backing up the service. Most settings and self-hosted provider configuration are deployment configuration, not ordinary dashboard settings. [Supabase self-hosting](https://supabase.com/docs/guides/self-hosting) · [Supabase Auth configuration](https://supabase.com/docs/guides/self-hosting/auth/config) · [Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/get-started/index.md)

**Still open:** Minimum resources, installation privileges, tunnel management mode, token rotation procedure, upgrade/rollback behavior, artifact release process, and installer verification checks.

### A2. Application structure

**Recommendation:** Start as a modular monolith, not a network of microservices. Keep domain areas separated in the codebase: identity, authorization, pages, media, Discord integration, audit events, and operations. Run the web server and Discord worker as separate processes from the same versioned application so bot tokens and event processing do not live in the request-rendering process.

This keeps deployment simple while allowing the Discord worker or event pipeline to scale independently if measured load requires it.

### A3. Persistence and data categories

**Recommendation:** Use PostgreSQL for accounts and identities, role definitions and assignments, pages, page-block definitions, site settings, media metadata, and low-volume security audit records. Use object storage for file bytes. Keep the files and database in separate backup and retention plans.

Do not put every kind of event into one generic, unbounded table. Keep these record classes distinct:

| Record class | Examples | Proposed handling |
| --- | --- | --- |
| Security audit | Sign-in changes, role grants, permission edits, owner actions | Append-only, access restricted, clear actor and target |
| Page analytics | Page visits, route, timestamp, IP or derived network identifier | Time-bounded retention, query/index plan, data minimization |
| Discord archive | Message/channel/server events and bot actions | Store only the fields required by product features; deduplicate event delivery |
| Operational logs | App errors, `cloudflared` and container logs, host logs | Keep separate from user content; cap volume and redact secrets |
| Domain data | Accounts, pages, settings, media references | PostgreSQL constraints and migrations |

If 1,300 requests per minute continued continuously for 90 days and each request became one event, that would be about **168 million event records**. This is a sizing scenario, not a traffic guarantee. Before deciding whether those records belong in partitioned PostgreSQL tables or a separate analytics store, define whether the requirement means every HTTP request, each page view, or security-relevant actions; then measure event size and query needs.

### A4. Authentication and first-owner bootstrap

**Decision:** Use Supabase Auth with **Discord OAuth as the only first-release sign-in method**. Keep Discord client credentials and deployment-level auth configuration on the host, not in public browser settings. Email/password, Google sign-in, and SMTP are deferred.

**Decision:** **Any Discord user may sign in.** There is no Discord-server membership gate. Access to pages, blocks, and administrative actions comes from Phoenix roles and permissions enforced server-side and at the database boundary.

**Decision:** The first owner comes from a **one-time installer-generated bootstrap credential**. It is entered after the first Discord sign-in, promotes that account to owner, is consumed immediately, and disables the bootstrap route. First public sign-in never grants owner by default.

**Still open:** Callback/session handling, token storage and refresh behavior, sign-out and revocation behavior, Discord identity linking rules, and OAuth credential rotation.

### A5. Roles and authorization

**Decision:** Store custom roles, permission keys, user-role assignments, page grants, block grants, and Discord-role mappings as database records. Treat the owner role as a protected control-plane role.

**Decision:** A user may hold multiple roles. Effective permissions are the **union** of permissions from active roles. V1 has no explicit deny permissions; deny is the absence of a grant. Every new user receives the built-in `user` role.

**Decision:** Discord sync is owner-triggered and offers three modes: disable old assignments and add new, add new without disabling, or remove old assignments and add new. These operations affect only the target user's assignments; they never delete role definitions globally and never change owner assignments automatically.

Do not make editable user metadata or long-lived token claims the only authority for mutable site permissions. Permission changes and removals must take effect without waiting for a long-lived token to expire. The UI may hide actions for usability, but every read and mutation still needs server-side authorization.

**Still open:** Representation of disabled versus removed assignments, Discord-role-to-Phoenix-role mapping, sync failure/retry/audit behavior, and whether the Discord bot is required before page permissions ship. See [authorization decisions](./authorization-decisions.md).

### A6. Page and content model

**Decision:** V1 uses a versioned, typed registry of reviewed page blocks. Store page structure and block configuration as validated data. Render only known block types. Apply permissions before returning page or block data to the browser, not only in client-side rendering.

Draft and published state should be distinct so owners can review changes before they become visible. Every published page and block should have a stable identifier so permissions, revisions, and audit events remain attached when a page is reordered.

**Still open:** The initial block catalog, page revision history, moderation workflow, embed allowlist, and whether isolated custom code is a later product requirement.

### A7. Files, Discord events, and real-time features

**Recommendation:** Store file bytes in object storage and metadata/permissions in PostgreSQL. Validate upload type and size, use non-guessable object keys, and authorize every download. Keep the Discord bot as a worker with its token available only to that process. Deduplicate Discord delivery and store normalized event records before exposing them to pages.

Use Realtime only for features that need live updates. Persist chat messages and other durable content before broadcasting them; realtime delivery alone is not the source of truth.

**Still open:** Supabase Storage backend and disk layout, upload limits, file scanning, deletion/retention, Discord event types to retain, and the first realtime feature.

### A8. Configuration, secrets, and backups

**Decision:** Separate settings into:

- Site settings that owners can manage in the application.
- Operator configuration that controls the host, container stack, Cloudflare Tunnel, domains, Discord OAuth secrets, database credentials, signing keys, and external integrations.

The Linux installer owns first-time configuration and updates. It prompts for secrets, writes them to protected host-only files, and never embeds them in artifacts or source. Self-hosted Supabase expects much of its configuration in deployment settings. If an owner must change a provider from the web UI, route that through a trusted host-side management component with secret redaction, authorization, audit history, and a controlled service restart. Do not expose a generic environment-file editor to the browser.

Machine-level backups remain the client's responsibility. Phoenix provides **both documentation and restore scripts** covering database dumps and stored files. The guide must identify every persistent volume and secret needed for recovery and require a restore check. A second copy on the same machine is not sufficient protection against machine loss or disk failure.

### A9. Observability and retention

**Decision:** Keep user-facing audit history separate from host/application diagnostics. Retain logs and event records for 90 days: security audit records, authentication events, page-view/request records, operational diagnostics, and stored Discord event records. Durable community content such as pages, files, and future chat messages does not expire under this rule. Each retention job must delete or expire data by category and produce a safe operational result; it must not silently erase durable community content.

Restrict access to IP addresses, authentication history, Discord events, and detailed request records. Redact credentials, cookies, OAuth tokens, and message content from operational logs. Define whether IP addresses are stored raw, shortened, or transformed before implementation.

**Still open:** Which request events are recorded, IP representation, event-store choice, log search requirements, alert delivery, host metrics, and monitoring retention.

## Recommended build sequence

1. Accept or revise A1–A9, then finalize the Ubuntu deployment contract, Cloudflare Tunnel boundary, installer contract, and one-time owner bootstrap.
2. Establish the repository/tooling baseline: Node.js 26 LTS, current framework patches, strict TypeScript checks, linting, and migration checks.
3. Implement Discord OAuth, server-side authorization, database policies, and bootstrap promotion.
4. Build role, permission, and audit management.
5. Add page creation, drafts, reviewed typed blocks, and page/block permissions.
6. Add Storage and Realtime only for defined built-in block features, with retention controls.
7. Add Discord ingestion, role mapping, monitoring, restore scripts, and installer verification.

## Decisions needed before feature code

1. Accept or revise A1–A9 and the still-open items in each section.
2. Finalize Cloudflare account/domain ownership, tunnel management mode, token rotation, and edge security scope.
3. Finalize installer artifact release, update, rollback, and health-check behavior.
4. Finalize disabled-versus-removed assignment representation and Discord-role mapping before implementing sync.
5. Define event categories, IP representation, throughput measurement, storage choice, and alert delivery.
6. Define the initial block catalog and the first Realtime feature.

## Phase 1 exit criteria

- [x] Owner accepts the revised service boundaries, Cloudflare Tunnel edge, systemd behavior, and Ubuntu deployment model.
- [x] Sign-in method and first-owner bootstrap are specified (Discord OAuth only; one-time installer credential).
- [x] V1 page-block and custom-code boundary are specified.
- [ ] Authorization semantics are specified and enforced server-side plus RLS.
- [ ] Event categories, expected throughput, storage, and retention details are specified.
- [ ] Storage buckets, Realtime channels, and their permissions are specified.
- [ ] Persistent volumes, backup inputs, and restore scripts are documented and restore-tested.
- [ ] Installer artifacts, secret prompts, update behavior, and health checks are verified.
- [ ] Node.js 26 LTS and current framework patch policy are enforced in checks and deployment.
- [ ] `.sad` remains excluded from Phase 1.
