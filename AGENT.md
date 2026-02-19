# AGENT.md — AI Coding Guide for this Monorepo

> This document is the single source of truth for AI coding agents (Claude, Cursor, GitHub Copilot, etc.).
> Read this fully before making any changes. Every section is intentional and must be respected.

---

## 1. Project Overview

**Stack:** NestJS 11 (API) · Next.js 16 (web) · Expo (mobile) · Prisma (ORM) · PostgreSQL · Redis

This is a **contract-first, backend-first monorepo** for building web + mobile apps from a single codebase. The backend (NestJS) is the only server. The web app (Next.js) is a pure client — no Next.js API routes or server actions for data mutations.

### Apps

| App           | Purpose                         | Port |
| ------------- | ------------------------------- | ---- |
| `apps/nestjs` | REST + GraphQL + Auth + Workers | 8000 |
| `apps/nextjs` | Web client                      | 3000 |
| `apps/expo`   | Mobile client                   | N/A  |

### Packages

| Package              | Purpose                                    |
| -------------------- | ------------------------------------------ |
| `packages/contracts` | Shared ts-rest contracts & Zod schemas     |
| `packages/ui`        | Shared React component library (shadcn/ui) |

### Tooling

| Tool                 | Purpose                         |
| -------------------- | ------------------------------- |
| `tooling/eslint`     | Shared ESLint config            |
| `tooling/tailwind`   | Shared Tailwind theme + PostCSS |
| `tooling/typescript` | Shared tsconfig bases           |
| `tooling/prettier`   | Shared Prettier config          |

---

## 2. Architecture Rules — MUST FOLLOW

### API Design

- All API routes live in `apps/nestjs/src/api/`
- All routes are **versioned**: `/api/v1/...`
- Each resource gets its own module folder: `api/{resource}/`
  - `{resource}.controller.ts` — HTTP handlers only, no business logic
  - `{resource}.service.ts` — all business logic + Prisma calls
  - `{resource}.module.ts` — NestJS module declaration
  - `dto/` — class-validator DTOs for request bodies
- Use `@Public()` decorator for unauthenticated routes
- Use `@UseGuards(AuthGuard)` for authenticated routes

### Contracts

- **ALL** API endpoint contracts are defined in `packages/contracts/src/index.ts`
- Use Zod v4 (`zod/v4`) for all schemas — never raw TypeScript types for validation
- Add to `postContract` or create new contract routers
- Contracts define: method, path, body schema, response schemas
- Both web and mobile consume the same contract types

### Database

- Prisma schema at `apps/nestjs/prisma/schema.prisma`
- Generated client output: `apps/nestjs/generated/prisma/`
- Run migrations from root: `pnpm prisma:migrate:dev`
- Run generate from root: `pnpm prisma:generate`
- All Prisma queries go in service files — never in controllers

### Authentication

- Better Auth is served by NestJS at `/api/auth/*`
- Web client: `apps/nextjs/src/auth/client.ts`
- Mobile client: `apps/expo/src/utils/auth.ts`
- Auth models are managed by Better Auth's `prisma` adapter

### Environment Variables

- Single `.env` file at monorepo root
- Template: `.env.example`
- NestJS loads env via `dotenv -e ../../.env`
- Next.js loads env via `dotenv -e ../../.env` (with-env script)
- **Never** hardcode env values in code — always use typed config modules
- NestJS env is validated in `apps/nestjs/src/config/`
- Next.js env is validated via `@t3-oss/env-nextjs` in `apps/nextjs/src/env.ts`

---

## 3. Code Style & Conventions

### TypeScript

- Strict mode enabled everywhere (`"strict": true`)
- Prefer `type` over `interface` for data shapes
- Never use `any` — use `unknown` + type guards, or proper generics
- Prefer named exports over default exports (except Next.js/Expo pages which require default)
- Use Zod schemas as the canonical source for types: `z.infer<typeof schema>`

### NestJS Patterns

```typescript
// ✅ Controller: thin, only HTTP concerns
@Get(':id')
async byId(@Param('id', ParseUUIDPipe) id: string) {
  return this.service.byId(id);
}

// ✅ Service: all logic + Prisma
async byId(id: string) {
  const record = await this.prisma.resource.findUnique({ where: { id } });
  if (!record) throw new NotFoundException('Resource not found');
  return record;
}
```

### Next.js Patterns

- App Router only — no Pages Router
- Server Components by default; add `"use client"` only when needed
- Data fetching in server components using `postApi` directly
- Mutations use `useMutation` from TanStack Query in client components
- Import env as: `import { env } from '~/env'` — never `process.env` directly
- Use `~/` alias for `apps/nextjs/src/` throughout

### React / Component Patterns

- Use `@acme/ui` components before creating custom ones
- For forms: use `@tanstack/react-form` + Zod `validators.onSubmit`
- For server state: TanStack Query (`useQuery`, `useMutation`)
- For UI feedback: use `toast` from `@acme/ui/toast`

### Expo / React Native Patterns

- Expo Router file-based routing
- NativeWind for styling (Tailwind class names)
- `LegendList` for performant lists (replaces FlatList)
- Auth cookie is manually forwarded: `Cookie: authClient.getCookie()`

### Styling

- **Tailwind CSS + NativeWind** for both web and mobile
- Theme CSS variables live in `tooling/tailwind/theme.css`
- Never hardcode colors — always use CSS variable-backed Tailwind classes
- `cn()` from `@acme/ui` for conditional class merging

---

## 4. Adding a New Feature — Step-by-Step

### Example: Add a "Comments" resource

**Step 1: Database schema**

```prisma
// apps/nestjs/prisma/schema.prisma
model Comment {
  id        String   @id @default(uuid()) @db.Uuid
  content   String   @db.VarChar(1000)
  postId    String   @db.Uuid
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("comment")
}
```

**Step 2: Contract**

```typescript
// packages/contracts/src/index.ts
export const commentContract = c.router({
  list: {
    method: "GET",
    path: "/api/v1/posts/:postId/comments",
    responses: { 200: z.array(commentSchema) },
  },
  create: {
    method: "POST",
    path: "/api/v1/posts/:postId/comments",
    body: createCommentSchema,
    responses: { 201: commentSchema, 401: errorSchema },
  },
});
```

**Step 3: NestJS module** (`apps/nestjs/src/api/comment/`)

- `comment.controller.ts`, `comment.service.ts`, `comment.module.ts`, `dto/create-comment.dto.ts`

**Step 4: Register in `ApiModule`**

```typescript
// apps/nestjs/src/api/api.module.ts — add CommentModule to imports
```

**Step 5: Migrate**

```bash
pnpm prisma:migrate:dev --name add-comments
```

**Step 6: Client wrappers**

- `apps/nextjs/src/lib/comments-api.ts` — fetch wrapper
- `apps/expo/src/utils/comments-api.ts` — fetch wrapper

**Step 7: UI**

- `apps/nextjs/src/app/post/[id]/page.tsx` — add comments section
- `apps/expo/src/app/post/[id].tsx` — add comments section

---

## 5. Running the Project

### Prerequisites

- Docker Desktop
- Node.js 24+ (use `nvm use` — `.nvmrc` present)
- pnpm 10+: `npm i -g pnpm@10`

### Quick Start (Docker recommended)

```bash
cp .env.example .env
pnpm install
pnpm docker:dev:up      # Start Postgres, Redis, Mailpit, MinIO
pnpm prisma:migrate:dev # Run DB migrations
pnpm dev:nest           # Start NestJS
pnpm dev:next           # Start Next.js (separate terminal)
```

### Available Commands (root)

```bash
pnpm dev                # All apps in watch mode
pnpm dev:nest           # NestJS + email worker
pnpm dev:next           # Next.js web
pnpm build              # Build all apps
pnpm typecheck          # Type-check all apps
pnpm lint               # Lint all apps
pnpm format:fix         # Format all files
pnpm prisma:migrate:dev # Create and run DB migrations
pnpm prisma:generate    # Regenerate Prisma client
pnpm prisma:studio      # Open Prisma Studio (DB GUI)
pnpm docker:dev:up      # Start all Docker services
pnpm docker:dev:down    # Stop Docker services
```

---

## 6. Project File Map

```
placment-app/
├── AGENT.md                      ← You are here
├── .env                          ← Local env (gitignored)
├── .env.example                  ← Env template (committed)
├── .cursorrules                  ← Cursor AI rules
├── .github/
│   └── copilot-instructions.md  ← GitHub Copilot context
├── apps/
│   ├── nestjs/
│   │   ├── prisma/
│   │   │   └── schema.prisma    ← Database schema
│   │   └── src/
│   │       ├── api/             ← REST endpoints
│   │       │   └── {resource}/ ← One folder per resource
│   │       ├── auth/            ← Better Auth integration
│   │       ├── config/          ← Validated env configs
│   │       ├── database/        ← PrismaModule + PrismaService
│   │       └── shared/          ← Email templates, etc.
│   ├── nextjs/
│   │   └── src/
│   │       ├── app/             ← Next.js App Router pages
│   │       │   ├── _components/ ← Page-specific components
│   │       │   └── post/        ← Post feature pages
│   │       ├── auth/            ← Better Auth client
│   │       ├── env.ts           ← Validated env
│   │       ├── lib/             ← API fetch wrappers
│   │       └── providers/       ← QueryProvider, etc.
│   └── expo/
│       └── src/
│           ├── app/             ← Expo Router pages
│           └── utils/           ← API wrappers, auth, base-url
├── packages/
│   ├── contracts/               ← ts-rest contracts + Zod schemas
│   └── ui/                      ← Shared shadcn/ui components
└── tooling/                     ← Shared configs
```

---

## 7. Common Pitfalls — Avoid These

1. **Never import directly from `@prisma/client`** — always import from `@/database/prisma/prisma.service` or the generated client at `apps/nestjs/generated/prisma`
2. **Never use `process.env` directly** — use the config modules in NestJS or `env` in Next.js
3. **Never add business logic to controllers** — controllers are HTTP adapters only
4. **Never skip Zod validation on contracts** — all request bodies must have Zod schemas in contracts
5. **Never create Next.js API routes** — all data mutations go through the NestJS backend
6. **Never use `any` type** — use proper generics or `unknown`
7. **Never modify generated files** in `apps/nestjs/generated/prisma/` — these are auto-generated
8. **Always run `pnpm prisma:generate` after modifying `schema.prisma`**
9. **Use `ParseUUIDPipe` on UUID params** in NestJS controllers
10. **Mobile app: always forward auth cookie** using `authClient.getCookie()`

---

## 8. Tech Stack Versions

| Technology     | Version    | Notes                            |
| -------------- | ---------- | -------------------------------- |
| Node.js        | 24+        | Use nvm                          |
| pnpm           | 10+        | Workspace manager                |
| NestJS         | 11         | Fastify adapter                  |
| Next.js        | 16         | App Router                       |
| Expo           | ~53        | Expo Router                      |
| TypeScript     | 5.6        | Strict mode                      |
| Prisma         | 6          | Generated to `generated/prisma/` |
| Better Auth    | 1.2        | Auth server in NestJS            |
| TanStack Query | 5          | Client-side data fetching        |
| ts-rest        | 3.52       | Contract-first API typing        |
| Zod            | 3 (v4 API) | `import from "zod/v4"`           |
| Tailwind CSS   | 4          | `@import "tailwindcss"` syntax   |
| shadcn/ui      | latest     | Components in `packages/ui`      |

---

## 9. Git & Commit Conventions

This repo uses **Conventional Commits** (enforced by commitlint):

```
feat: add comment creation endpoint
fix: handle missing post in byId query
chore: update prisma schema with comment model
docs: update AGENT.md with comment feature guide
refactor: extract post validation to shared helper
test: add unit tests for PostService
```

Scopes: `nestjs`, `nextjs`, `expo`, `contracts`, `ui`, `tooling`, `docker`

---

## 10. Testing

```bash
# Unit tests (NestJS)
pnpm -F ultimate-nestjs-boilerplate test

# Watch mode
pnpm -F ultimate-nestjs-boilerplate test:watch

# E2E tests (requires running DB)
pnpm -F ultimate-nestjs-boilerplate test:e2e
```

Test files live alongside source files: `{name}.spec.ts`

---

## 11. API Documentation

When the NestJS server is running, API docs are available at:

- **Scalar UI**: `http://localhost:8000/api/docs`
- **OpenAPI JSON**: `http://localhost:8000/api-json`

Add `@ApiTags`, `@ApiOperation`, `@ApiResponse` decorators to controllers for accurate docs.

---

## 12. Quick Checklist for AI Agents

Before completing any task:

- [ ] Did I update `packages/contracts` if I added/changed an API endpoint?
- [ ] Did I run `pnpm prisma:generate` mentally (or instruct the user to) after schema changes?
- [ ] Did I add proper Swagger decorators to new NestJS endpoints?
- [ ] Did I use `@acme/ui` components instead of building from scratch?
- [ ] Did I add the new module to `ApiModule` imports?
- [ ] Did I avoid `any` types?
- [ ] Did I use Zod schemas for all validation?
- [ ] Did I add `@Public()` or auth guards appropriately?
