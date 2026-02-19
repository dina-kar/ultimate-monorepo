# Deployment

## Overview

This project ships as Docker containers. Production images are defined in `docker/` and orchestrated via `docker-compose.prod.yml`.

---

## Services

| Service     | Image                           | Port |
| ----------- | ------------------------------- | ---- |
| NestJS API  | `docker/Dockerfile.nestjs.prod` | 8000 |
| Next.js Web | `docker/Dockerfile.nextjs.prod` | 3000 |
| PostgreSQL  | `postgres:17`                   | 5432 |
| Redis       | `redis:7`                       | 6379 |

---

## Production Docker Compose

```bash
# Build and start all services
docker compose -f docker-compose.prod.yml up -d --build

# View logs
docker compose -f docker-compose.prod.yml logs -f

# Stop
docker compose -f docker-compose.prod.yml down
```

---

## Environment Variables for Production

Copy `.env.example` to `.env` and fill in all values:

```env
# Database
DATABASE_URL=postgresql://user:password@postgres:5432/db_name

# Redis
REDIS_URL=redis://redis:6379

# Better Auth
BETTER_AUTH_SECRET=<strong-random-secret>
BETTER_AUTH_URL=https://your-api-domain.com

# Next.js
NEXT_PUBLIC_API_URL=https://your-api-domain.com

# Expo (baked in at build time)
EXPO_PUBLIC_API_URL=https://your-api-domain.com
```

---

## NestJS Production Build

```bash
cd apps/nestjs
pnpm build        # tsc compile
node dist/main    # start
# or via PM2:
pm2 start pm2.config.json
```

The `Dockerfile.nestjs.prod` handles this automatically.

---

## Next.js Production Build

```bash
cd apps/nextjs
pnpm build        # next build
pnpm start        # next start
```

The `Dockerfile.nextjs.prod` handles this automatically.

---

## Expo / Mobile

Expo apps are distributed via EAS (Expo Application Services):

```bash
cd apps/expo

# Build for iOS (requires Apple Developer account)
eas build --platform ios

# Build for Android
eas build --platform android

# Over-the-air update (no app store review)
eas update --branch production
```

EAS configuration is in `apps/expo/eas.json`.

---

## Database Migrations in Production

Run migrations before starting the API:

```bash
cd apps/nestjs
pnpm prisma:migrate:deploy   # applies pending migrations (non-interactive)
```

This is typically added as an entrypoint step in the Dockerfile or a pre-deploy CI step.

---

## CI/CD Recommendations

1. **Lint + typecheck** on every PR: `pnpm biome:check && pnpm typecheck`
2. **Run migrations** before deploying the API
3. **Build Docker images** with build args for env vars
4. **Zero-downtime deploys** with rolling restarts in Docker Swarm or Kubernetes

---

## Monitoring

Prometheus metrics are exposed by NestJS at `/metrics`.
A sample `prometheus.config.yml` is at `apps/nestjs/prometheus.config.yml`.
