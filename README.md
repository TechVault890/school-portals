# School Portals

Multi-tenant Student Portal / College Management SaaS for newly established colleges in Kenya
(TVET, private colleges, university campuses).

One platform, many colleges. Each college is an isolated tenant with its own subdomain, branding,
academic calendar, grading scale, fee structure and SMS sender ID.

## Principles

- **Tenant isolation at the database level** — `tenant_id` on every tenant table + PostgreSQL
  Row-Level Security (RLS). Application code is never the only guard.
- **Money is integer cents** (`BIGINT`), never floating point.
- **Deny by default** authorization; RBAC + ownership checks on every endpoint.
- **Plain language UX**, mobile-first, low-bandwidth, English + Swahili from day one.
- **Immutable audit log** for logins, role changes, grade changes, payments and exports.

## Tech stack

React (Vite) + TypeScript + Tailwind · Node/Express + TypeScript · Prisma · PostgreSQL 16 (RLS) ·
Redis · S3-compatible storage · M-Pesa Daraja · Africa's Talking · Docker Compose · GitHub Actions.

## Repository layout

```
apps/api      Express API (modules, middleware, jobs)
apps/web      React + Vite PWA
packages/db   Prisma schema, migrations, RLS policies, seed
packages/shared  zod schemas, DTO types, shared business logic, i18n
packages/config  tsconfig, eslint, tailwind preset, design tokens
infra         Docker Compose, Dockerfiles, Caddy
tests         e2e (Playwright), tenant-isolation, authz
docs          STRIDE threat model, ADRs, runbooks, per-phase guides
```

## Getting started (local, Fedora)

```bash
# 1. Install Node 20 and pnpm
nvm install 20 && nvm use 20
corepack enable && corepack prepare pnpm@9.12.3 --activate

# 2. Install dependencies
pnpm install

# 3. Start datastores (Postgres, Redis, MinIO, MailHog)
docker compose -f infra/docker-compose.yml up -d

# 4. Configure env
cp .env.example .env   # then edit secrets

# 5. Generate client, run migrations, seed
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# 6. Run api + web
pnpm dev
```

## Quality gates

`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` must all pass before a module is "done".
See `docs/SECURITY-CHECKLIST.md` and `docs/THREAT-MODEL.md`.