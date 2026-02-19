# Architecture Overview

## Monorepo Structure

This project is a **pnpm monorepo** managed by [Turborepo](https://turbo.build/). It contains three apps and two shared packages:

```
placment-app/
├── apps/
│   ├── nestjs/        → REST + GraphQL API (port 8000)
│   ├── nextjs/        → Web client (port 3000)
│   └── expo/          → Mobile client (iOS/Android/Web)
├── packages/
│   ├── contracts/     → Shared API contracts (ts-rest + Zod)
│   └── ui/            → Shared React components (shadcn/ui)
└── tooling/           → Shared ESLint, TypeScript, Tailwind, Prettier configs
```

---

## The "Contract Triangle"

Every feature follows a contract-first approach:

```
packages/contracts  ←→  apps/nestjs  ←→  apps/nextjs + apps/expo
    (Zod schemas)        (REST API)           (UI clients)
```

1. **Define the contract** in `packages/contracts/src/index.ts` — Zod schemas + ts-rest router
2. **Implement the API** in `apps/nestjs/src/api/<resource>/`
3. **Wire up the client** in `apps/nextjs/src/lib/<resource>-api.ts` and Expo screens

This guarantees the API, web, and mobile all share the same types — runtime errors from mismatched shapes are impossible.

---

## Data Flow

### Web (Next.js)

```
Browser
  │
  ├─ Server Components → fetch directly via postApi.* (lib/posts-api.ts)
  │                       → NestJS REST API → Prisma → PostgreSQL
  │
  └─ Client Components → TanStack Query (useQuery / useMutation)
                          → postApi.* → NestJS REST API
```

### Mobile (Expo)

```
Device
  │
  └─ React Native Screens → TanStack Query
                             → fetch to NestJS REST API
                             → Prisma → PostgreSQL
```

### Authentication (Better Auth)

```
Client (web/mobile)
  │
  ├─ Session cookie / Bearer token
  │
  └─ NestJS /api/auth/* (Better Auth handler)
  └─ Email + Password (+ username plugin)
```

---

## Key Technologies

| Layer            | Technology                | Notes                                                |
| ---------------- | ------------------------- | ---------------------------------------------------- |
| API Framework    | NestJS 11 + Fastify       | Modular, DI-based                                    |
| ORM              | Prisma 6                  | Schema-first, migrations                             |
| Database         | PostgreSQL 17             | Via Docker in dev                                    |
| Cache / Queue    | Redis                     | BullMQ jobs                                          |
| Auth             | Better Auth 1.4           | Session-based, multi-strategy                        |
| API Contracts    | ts-rest + Zod v4          | Type-safe REST contracts                             |
| Web Framework    | Next.js 16 App Router     | Server + Client Components                           |
| Mobile Framework | Expo ~54 + Expo Router    | File-based routing                                   |
| Mobile Styling   | NativeWind 5              | Tailwind for React Native                            |
| State/Data       | TanStack Query v5         | Web + Mobile                                         |
| Forms            | TanStack Form             | Web                                                  |
| UI Components    | shadcn/ui (`packages/ui`) | Web only                                             |
| Monorepo         | Turborepo + pnpm          | Cached, parallel builds                              |
| Linting          | Biome + ESLint            | Biome for JS/TS, ESLint for framework-specific rules |

---

## NestJS Module Structure

```
apps/nestjs/src/
├── api/              → Feature modules (posts, users, etc.)
│   └── post/
│       ├── post.controller.ts   → HTTP routes (thin)
│       ├── post.service.ts      → Business logic
│       ├── post.module.ts       → DI wiring
│       └── dto/                 → Request/response DTOs
├── auth/             → Better Auth integration
├── common/           → Shared guards, filters, interceptors
├── config/           → Validated env config modules
├── database/         → Prisma service + module
├── graphql/          → GraphQL resolvers
├── middlewares/      → HTTP middlewares
├── services/         → Shared services (cache, mail, etc.)
└── worker/           → BullMQ background jobs
```

---

## Next.js App Structure

```
apps/nextjs/src/
├── app/              → App Router pages and layouts
│   ├── layout.tsx    → Root layout (header, providers)
│   ├── page.tsx      → Home page
│   ├── _components/  → Page-level components
│   └── post/[id]/    → Post detail page
├── auth/             → Better Auth client setup
├── lib/              → API clients, query client factory
│   ├── posts-api.ts  → Post endpoint fetch wrappers
│   └── query-client.ts → TanStack QueryClient factory
├── providers/        → React context providers
└── env.ts            → Type-safe environment variables (t3-env)
```

---

## Environment Variables

All environment variables live in the **root `.env`** file. Apps reference it relatively:

- **NestJS:** Uses `dotenv -e ../../.env` prefix in npm scripts (see `apps/nestjs/package.json`)
- **Next.js:** Uses `dotenv -e ../../.env` prefix via `with-env` script; imports from `~/env` (never `process.env` directly)
- **Expo:** Inlined at build time via `app.config.ts`

See `.env.example` at the root for all required variables.

---

## Database

Prisma schema is at `apps/nestjs/prisma/schema.prisma`.
The generated client outputs to `apps/nestjs/generated/prisma/`.

```bash
# After modifying schema.prisma:
pnpm prisma:migrate:dev --name <migration-name>
pnpm prisma:generate
```

Migrations are tracked in `apps/nestjs/prisma/migrations/`.

---

## Caching & Background Jobs

- **Redis** handles session storage (Better Auth) and BullMQ job queues
- Worker processes live in `apps/nestjs/src/worker/`
- Redis runs in Docker (see `docker-compose.yml`)

---

## Build Pipeline (Turborepo)

```
turbo run build
  │
  ├─ packages/ui:build        (Tailwind CSS compile)
  ├─ packages/contracts:build (TypeScript compile)
  │
  ├─ apps/nestjs:build   (depends on packages)
  └─ apps/nextjs:build   (depends on packages)
```

Turborepo caches build outputs — unchanged packages are never rebuilt.
