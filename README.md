# Acme Stack — Production-Grade Monorepo Template

A battle-tested, full-stack monorepo for building web + mobile apps from a single codebase. NestJS backend serves both Next.js web and Expo mobile clients via a shared contract layer.

> **Vibe-coding ready:** See [AGENT.md](./AGENT.md) for AI coding guidelines, `.cursorrules` for Cursor AI, and `.github/copilot-instructions.md` for GitHub Copilot context.

---

## Stack

| Layer      | Technology                                              |
| ---------- | ------------------------------------------------------- |
| API        | NestJS 11 + Fastify + Better Auth                       |
| ORM        | Prisma 6 + PostgreSQL                                   |
| Queue      | BullMQ + Redis                                          |
| Storage    | S3-compatible (MinIO local / Garage prod)               |
| Email      | NestJS Mailer + Mailpit local dev                       |
| Web        | Next.js 16 App Router + TanStack Query                  |
| Mobile     | Expo (Expo Router) + NativeWind                         |
| Contracts  | ts-rest + Zod v4                                        |
| UI         | shadcn/ui (packages/ui)                                 |
| Tooling    | Turborepo · pnpm workspaces · Biome · ESLint · Prettier |
| Auth       | Better Auth (username/email + password)                 |
| Monitoring | Prometheus + Grafana                                    |
| API Docs   | Scalar (OpenAPI)                                        |

---

## Project Structure

```
.
├── AGENT.md                   # AI coding guide (read before contributing)
├── .cursorrules               # Cursor AI rules
├── .github/
│   └── copilot-instructions.md
├── biome.json                 # Biome linter/formatter config
├── apps/
│   ├── nestjs/                # Backend API + auth + workers
│   │   ├── prisma/            # Schema + migrations
│   │   ├── src/api/           # REST endpoints (one folder per resource)
│   │   ├── src/auth/          # Better Auth integration
│   │   └── src/config/        # Validated env config modules
│   ├── nextjs/                # Web client (App Router)
│   │   └── src/
│   │       ├── app/           # Pages + layouts
│   │       ├── lib/           # API fetch wrappers
│   │       └── env.ts         # Validated env (t3-oss)
│   └── expo/                  # Mobile client
│       └── src/
│           ├── app/           # Expo Router pages
│           └── utils/         # API wrappers + auth
├── packages/
│   ├── contracts/             # ts-rest contracts + Zod schemas
│   └── ui/                    # Shared shadcn/ui components
└── tooling/                   # Shared ESLint, Tailwind, TypeScript, Prettier
```

---

## Quick Start

### Prerequisites

| Tool    | Version | Install                          |
| ------- | ------- | -------------------------------- |
| Node.js | 24+     | `nvm install` (`.nvmrc` present) |
| pnpm    | 10+     | `npm i -g pnpm@10`               |
| Docker  | latest  | [docker.com](https://docker.com) |

### 1. Clone & install

```bash
git clone <your-repo-url> my-app
cd my-app
cp .env.example .env   # fill in your secrets
pnpm install
```

### 2. Start infrastructure

```bash
pnpm docker:dev:up
# starts: postgres, redis, mailpit, minio (garage-compatible)
```

### 3. Run DB migrations

```bash
pnpm prisma:migrate:dev
pnpm prisma:generate
```

### 4. Start dev servers

```bash
# Terminal 1 — NestJS API (port 8000)
pnpm dev:nest

# Terminal 2 — Next.js web (port 3000)
pnpm dev:next

# Terminal 3 (optional) — Expo mobile
pnpm -F @acme/expo dev
```

### 5. Open your app

| Service           | URL                            |
| ----------------- | ------------------------------ |
| Web app           | http://localhost:3000          |
| API               | http://localhost:8000/api/v1   |
| API docs (Scalar) | http://localhost:8000/api/docs |
| Mailpit           | http://localhost:11080         |
| MinIO console     | http://localhost:19001         |
| BullMQ dashboard  | http://localhost:8000/queues   |

---

## Environment Variables

Copy `.env.example` to `.env` and fill in the required values:

```bash
cp .env.example .env
```

### Required for Auth

```dotenv
AUTH_SECRET=<run: openssl rand -base64 32>
```

### Database (preconfigured for Docker)

```dotenv
DATABASE_URL=postgresql://postgres:postgres@localhost:15432/placement_app?schema=public
```

### API URLs

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8000
API_INTERNAL_URL=http://nestjs:8000  # Docker internal
```

---

## Development Commands

### Root (all workspaces via Turborepo)

```bash
pnpm dev                    # All apps in watch mode
pnpm dev:nest               # NestJS + email worker
pnpm dev:next               # Next.js web
pnpm build                  # Build all apps
pnpm typecheck              # Type-check all apps
pnpm lint                   # ESLint all apps
pnpm format:fix             # Prettier format all files
pnpm biome:check            # Biome lint + format
```

### Database (Prisma)

```bash
pnpm prisma:migrate:dev     # Create a new migration (prompts for name)
pnpm prisma:migrate:dev -- --name add-comments   # Named migration
pnpm prisma:generate        # Regenerate Prisma Client after schema changes
pnpm prisma:studio          # Open Prisma Studio GUI at localhost:5555
pnpm -F ultimate-nestjs-boilerplate prisma:migrate:deploy  # Production deploy
```

### Docker

```bash
pnpm docker:dev:up          # Start all services (detached)
pnpm docker:dev:logs        # Tail all logs
pnpm docker:dev:down        # Stop all services
```

### Testing

```bash
pnpm -F ultimate-nestjs-boilerplate test        # Unit tests
pnpm -F ultimate-nestjs-boilerplate test:watch  # Watch mode
pnpm -F ultimate-nestjs-boilerplate test:e2e    # E2E (needs running DB)
pnpm -F ultimate-nestjs-boilerplate test:cov    # Coverage report
```

---

## Adding a New Feature

Read the full guide in [AGENT.md](./AGENT.md). Quick summary:

1. **Define the DB schema** in `apps/nestjs/prisma/schema.prisma`
2. **Add the contract** in `packages/contracts/src/index.ts` (Zod schemas + ts-rest router)
3. **Run migration**: `pnpm prisma:migrate:dev --name add-feature`
4. **Implement NestJS module** in `apps/nestjs/src/api/{resource}/`
5. **Register module** in `apps/nestjs/src/api/api.module.ts`
6. **Add API wrapper** in `apps/nextjs/src/lib/{resource}-api.ts`
7. **Build UI** in `apps/nextjs/src/app/{resource}/`

---

## API Design

All endpoints are versioned under `/api/v1/`:

```
GET    /api/v1/posts          → list all posts
GET    /api/v1/posts/:id      → get post by ID
POST   /api/v1/posts          → create post (auth required)
DELETE /api/v1/posts/:id      → delete post (auth required)
```

Auth routes served by NestJS at `/api/auth/*` (Better Auth handlers).

Health check: `GET /api/v1/health`

---

## Linting & Formatting

This project uses two complementary tools:

| Tool                               | Purpose                              |
| ---------------------------------- | ------------------------------------ |
| **ESLint** (`tooling/eslint/`)     | TypeScript-aware lint rules          |
| **Biome** (`biome.json`)           | Ultra-fast formatter + basic linting |
| **Prettier** (`tooling/prettier/`) | Code formatting with import sorting  |

Run all checks:

```bash
pnpm lint         # ESLint
pnpm format       # Prettier check
pnpm biome:check  # Biome check + fix
```

---

## Deployment

See `docker/` for production Dockerfiles.

```bash
# Build + start production stack
pnpm docker:prod:up

# View logs
pnpm docker:prod:logs
```

Environment variables for production should be set in your hosting platform or a `.env.production` file (gitignored).

---

## Monorepo Conventions

- **Package names:** `@acme/*` for shared packages
- **App names:** unique identifiers (`ultimate-nestjs-boilerplate`, `@acme/nextjs`, `@acme/expo`)
- **Imports:** use the `~/` alias in Next.js, `@/` alias in NestJS
- **Commits:** Conventional Commits enforced (`feat|fix|chore|docs|refactor|test(scope): msg`)
- **Zod imports:** always `import { z } from "zod/v4"` (not `"zod"`)

---

## Resources

- [AGENT.md](./AGENT.md) — full AI coding guide
- [NestJS docs](https://docs.nestjs.com)
- [Prisma docs](https://www.prisma.io/docs)
- [Better Auth docs](https://www.better-auth.com)
- [ts-rest docs](https://ts-rest.com)
- [TanStack Query docs](https://tanstack.com/query)
- [Expo Router docs](https://expo.github.io/router)
