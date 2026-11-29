# Phase 1: Toolchain Baseline

Status: implementation slice complete locally — 2026-11-29; Node.js 26 validation pending

This record covers only the repository/toolchain baseline. It does not implement application features.

## Runtime

- Target: **Node.js 26 LTS** for local development, CI, and the Ubuntu production host.
- `.nvmrc` contains `26`.
- `package.json` declares `engines.node: ">=26 <27"`.
- The local development machine used for this slice has Node.js `22.21.0`. That is a local validation limitation, not a change to the target.

## Dependencies

- Next.js is pinned at `16.4.6`; React and React DOM are pinned at `19.3.0`.
- `@types/node` was updated from the stale `^20` range to `^26.6.11`.
- `package-lock.json` is the source of truth for installed dependency versions.

## Scripts

- `npm run dev` — development server.
- `npm run build` — production build.
- `npm run start` — production server.
- `npm run lint` — ESLint across the repository.
- `npm run typecheck` — TypeScript without emit.
- `npm run check` — lint plus typecheck.

## Secret handling

- `.env*` remains ignored except `.env.example`.
- No credentials, tokens, or tunnel secrets belong in this repository.
- The future Linux installer will prompt for secrets and write them to protected host-only runtime config.

## Validation checklist

- [x] `.nvmrc` added.
- [x] `engines.node` set to Node 26 LTS.
- [x] `@types/node` updated to the Node 26 line.
- [x] `lint`, `typecheck`, and `check` scripts added.
- [x] README updated with the Node 26 requirement.
- [x] Lockfile regenerated.
- [x] Existing foundation type/lint issues fixed: root layout props type, unused cookie option, and removed unsupported `email` display.
- [x] `npm run check` passed locally on Node.js `22.21.0` (lint: clean, typecheck: clean).
- [x] `npm run build` passed locally on Node.js `22.21.0` with Next.js `16.4.6` (Turbopack).
- [ ] Validation repeated on Node.js 26 LTS before release.
