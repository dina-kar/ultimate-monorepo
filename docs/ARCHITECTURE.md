# Architecture Overview

## High-Level Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Layer                             │
│                                                                 │
│  ┌────────────────────┐         ┌────────────────────────────┐  │
│  │   Next.js (Web)    │         │     Expo (Mobile)          │  │
│  │   Port: 3000       │         │     React Native           │  │
│  │   App Router       │         │     Expo Router            │  │
│  │   TanStack Query   │         │     NativeWind             │  │
│  └────────┬───────────┘         └──────────┬─────────────────┘  │
└───────────┼─────────────────────────────────┼───────────────────┘
            │   HTTP (fetch)                  │   HTTP (fetch)
            │   REST /api/v1/*                │   REST /api/v1/*
            ▼                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                     NestJS API (Port 8000)                      │
│                                                                 │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌──────────┐  │
│  │ PostModule │  │UserModule  │  │FileModule  │  │AuthModule│  │
│  │ controller │  │ controller │  │ controller │  │/api/auth │  │
│  │ service    │  │ service    │  │ service    │  │Better Auth│ │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  └────┬─────┘  │
│        └───────────────┴───────────────┴──────────────┘         │
│                            │                                    │
│                     ┌──────▼──────┐                             │
│                     │PrismaService│                             │
│                     └──────┬──────┘                             │
│                            │                                    │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │        NestJS Worker (Port 8001) — BullMQ jobs           │   │
│  │        Email sending, background tasks                   │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────────────────────┬──────────────────────────────────┘
                               │
            ┌──────────────────┼──────────────────┐
            ▼                  ▼                  ▼
     ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
     │  PostgreSQL  │  │    Redis     │  │  MinIO/S3    │
     │  Port: 15432 │  │  Port: 16379 │  │  Port: 19000 │
     │  (data)      │  │  (cache +    │  │  (file store)│
     │              │  │   queues)    │  │              │
     └──────────────┘  └──────────────┘  └──────────────┘
```

---

## Contract Layer

The `packages/contracts` package is the single source of truth for all API shapes. It bridges all three apps:

```
packages/contracts/src/index.ts
│
├── postSchema (Zod)          ← PostDto type
├── createPostSchema (Zod)    ← CreatePostDto type
├── errorSchema (Zod)         ← Error response type
└── postContract (ts-rest)    ← Routes: list, byId, create, remove
    ├── GET  /api/v1/posts
    ├── GET  /api/v1/posts/:id
    ├── POST /api/v1/posts
    └── DELETE /api/v1/posts/:id
```

**Data flow for a feature:**

```
Contract defines schema
    → NestJS validates request bodies via class-validator DTO
    → NestJS returns data matching the contract response shape
    → Next.js/Expo fetches using the contract's path + method constants
    → TypeScript enforces the contract types end-to-end
```

---

## Authentication

Better Auth runs inside NestJS, not Next.js:

```
Client (Next.js / Expo)
    → POST /api/auth/sign-in/email   (Email + Password)
    → GET  /api/auth/session
    → POST /api/auth/sign-out

NestJS
    → Better Auth handler processes the request
    → Sets auth session cookie
    → Better Auth stores session + user in PostgreSQL (via Prisma adapter)

Protected routes
    → NestJS AuthGuard reads the session cookie
    → Validates with Better Auth
    → Attaches user to request context
```

---

## Module Organization (NestJS)

```
src/
├── api/                   ← All REST/GraphQL endpoints
│   ├── api.module.ts      ← Root API module (imports all resource modules)
│   ├── post/              ← One folder per resource
│   │   ├── post.controller.ts
│   │   ├── post.service.ts
│   │   ├── post.module.ts
│   │   └── dto/
│   │       └── create-post.dto.ts
│   ├── user/
│   ├── file/
│   └── health/
├── auth/                  ← Better Auth integration
│   ├── auth.module.ts
│   ├── auth.guard.ts      ← JWT/session guard
│   └── auth.service.ts
├── config/                ← Validated config modules (from env vars)
│   ├── app/
│   ├── auth/
│   ├── database/
│   ├── mail/
│   ├── redis/
│   └── aws/
├── database/
│   └── prisma/
│       ├── prisma.module.ts
│       └── prisma.service.ts
└── shared/                ← Shared services, email templates
    └── mail/
```

---

## Data Flow: Creating a Post

1. **User submits form** in Next.js `<CreatePostForm>` (client component)
2. **TanStack Query `useMutation`** calls `postApi.create({ body: { title, content } })`
3. **`postApi.create`** (`~/lib/posts-api.ts`) sends `POST /api/v1/posts`
4. **NestJS `PostController`** receives request, validates `CreatePostDto`
5. **`PostService.create`** writes to PostgreSQL via PrismaService
6. **Response** follows `postSchema` shape → typed PostDto returned
7. **Query invalidation** triggers refetch of `postQueryKeys.all`
8. **UI updates** with new post in list

---

## Environments

| Env            | Database         | Redis             | S3/Storage      | NestJS           | Next.js          |
| -------------- | ---------------- | ----------------- | --------------- | ---------------- | ---------------- |
| Local (Docker) | `postgres:15432` | `localhost:16379` | MinIO `:19000`  | `localhost:8000` | `localhost:3000` |
| Production     | Managed Postgres | Managed Redis     | AWS S3 / Garage | Docker           | Docker           |

---

## Key Technology Decisions

### Why NestJS as the only API?

- Single auth layer with Better Auth
- Type-safe API layer shared across web and mobile without duplicating logic
- Prisma + NestJS gives a clean data layer with migrations
- BullMQ job processing co-located with business logic

### Why ts-rest for contracts?

- Runtime-validated schemas (Zod) + compile-time TypeScript types from one source
- Avoids code generation (unlike GraphQL codegen or tRPC client sync issues)
- Simple REST semantics — works with plain fetch on both web and mobile

### Why TanStack Query?

- Works identically on both Next.js (client components) and Expo
- Excellent cache invalidation, background refetch, optimistic updates
- Ships with DevTools

### Why Expo Router?

- File-based routing mirrors Next.js App Router conventions
- Universal links, deep linking out of the box
- `use-expo-router` as single navigation primitive

### Why Biome?

- 10-100x faster than ESLint for formatting
- Single tool for format + basic lint
- Complements ESLint's TypeScript-aware type checking rules
