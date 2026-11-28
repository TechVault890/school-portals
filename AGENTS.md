# AGENTS.md — conventions for automated contributors

This file tells coding agents how to work in this repo. Follow it precisely.

## Stack (do not change without approval)
- Monorepo: pnpm workspaces + Turborepo. Node 20, TypeScript strict.
- API: Express + TypeScript. Web: React + Vite + Tailwind. DB: Prisma + PostgreSQL 16 (RLS).

## Non-negotiable rules
1. **Tenant isolation**: every tenant-scoped table has `tenant_id` and an RLS policy. Never rely on
   app filters alone. All tenant queries run with `SET LOCAL app.tenant_id = ...` in a transaction.
2. **Money**: store as integer cents (`BIGINT`). Never use floats for amounts. Format at the edge.
3. **Authorization**: deny by default. Every endpoint declares required roles; add ownership checks.
4. **Validation**: every input validated with a zod schema from `@sp/shared`. Reject unknown keys.
5. **Errors**: use the standard error envelope (see `packages/shared/src/errors.ts`). Never leak raw
   error codes, stack traces, or PII to clients. Log correlation id, not secrets.
6. **Secrets**: only from env. Never hardcode. Never log PII or secrets.
7. **Audit**: sensitive actions (login, role change, grade change, payment, export) write an
   immutable `AuditLog` entry.
8. **Migrations**: reversible. Use the admin role; keep RLS policies in `packages/db/prisma/rls/`.
9. **No comments** unless asked. Prefer self-documenting code.
10. **i18n**: no hardcoded user-facing strings; add keys to both `en` and `sw`.

## Naming
- Files: kebab-case. React components: PascalCase. DB tables/columns: snake_case (Prisma `@map`).
- API error codes: `SCREAMING_SNAKE_CASE`. Shared enums live in `@sp/shared`.

## Before finishing any task
Run `pnpm lint && pnpm typecheck && pnpm test` (scoped with `--filter` when possible) and fix failures.