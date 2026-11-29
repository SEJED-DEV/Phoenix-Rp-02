# Contributing to Phoenix RP 02

Thanks for helping improve a project that is deliberately public. Phoenix RP 02 is licensed under GNU AGPL-3.0.

## Ground rules

- The source, official artifacts, and documentation are public. Do not submit secrets, installer codes, service-role keys, tunnel credentials, personal tokens, or client-only data.
- Do not hide security in custom syntax, obfuscation, or a `.sad` file. The code should be understandable by the person operating the installation.
- Server-side authorization is the control. UI checks are convenience only.
- Treat self-hosted Supabase policies and security-definer functions as part of the security boundary.
- Do not add arbitrary owner-supplied code execution in V1. Page blocks are reviewed built-ins only.

## Before opening a pull request

Use Node.js 26 LTS and run:

```sh
npm install
npm run check
npm run build
```

For database changes, also run the local stack and migrations:

```sh
supabase start
supabase db reset --local --no-seed --yes
supabase db advisors --local --type all --level info --fail-on error
```

Local Supabase demo secrets are for development only. Never reuse or commit them.

## What a good change includes

- A clear explanation of the behavior change and why it is needed.
- Migration files for schema changes, never manual-only database edits.
- Server-side permission checks for new administrative actions.
- Audit events for new owner or staff mutations.
- Documentation updates when behavior, routes, or operator steps change.
- A short changelog entry for notable changes.

## Review expectations

Outside pull requests are welcome. The owner reviews all changes. There is no CLA or DCO requirement, and contributors keep authorship of their work. Once merged, the combined project remains GNU AGPL-3.0.

## Scope notes

- V1 uses Discord OAuth only. Do not add other identity providers without an explicit architecture decision.
- Email and SMTP are deferred.
- `.sad`, arbitrary code blocks, and custom syntax are not part of Phase 1.
- Retention is 90 days for logs and audit events; durable community content remains until an authorized deletion.
