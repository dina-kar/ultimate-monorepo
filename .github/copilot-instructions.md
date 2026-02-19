# GitHub Copilot Instructions

This is a **pnpm monorepo** with NestJS (API), Next.js (web), and Expo (mobile).

## Key Architectural Context

### The "Contract Triangle"

Every feature follows this triangle:

```
packages/contracts  ←→  apps/nestjs  ←→  apps/nextjs + apps/expo
    (Zod schemas)         (REST API)           (UI clients)
```

**Always start with the contract, then implement the API, then wire up clients.**

### Tech Stack at a Glance

- **API:** NestJS 11 + Fastify + Prisma 6 + PostgreSQL + Redis
- **Web:** Next.js 16 App Router + TanStack Query + Better Auth client
- **Mobile:** Expo Router + NativeWind + TanStack Query
- **Contracts:** ts-rest + Zod v4 (`import { z } from "zod/v4"`)
- **Shared UI:** packages/ui (shadcn/ui components)

## When Writing NestJS Code

```typescript
// Controllers are thin — HTTP only
@Get(':id')
@ApiOperation({ summary: 'Get by id' })
async getById(@Param('id', ParseUUIDPipe) id: string) {
  return this.myService.getById(id);
}

// Services own all logic
async getById(id: string) {
  const item = await this.prisma.myModel.findUnique({ where: { id } });
  if (!item) throw new NotFoundException('Not found');
  return item;
}
```

## When Writing Next.js Code

```typescript
// Server Component — fetch directly
export default async function Page() {
  const posts = await postApi.list(); // calls NestJS
  return <PostList posts={posts} />;
}

// Client Component — TanStack Query
'use client';
const { data } = useQuery({ queryKey: postQueryKeys.all, queryFn: postApi.list });
```

## When Writing Contracts

```typescript
// packages/contracts/src/index.ts
export const myContract = c.router({
  list: {
    method: "GET",
    path: "/api/v1/my-resource",
    responses: { 200: z.array(mySchema) },
  },
});
```

## Environment Variables

- Root `.env` is loaded by all apps
- Next.js: `import { env } from '~/env'` (NEVER `process.env`)
- NestJS: validated via config modules in `apps/nestjs/src/config/`

## Common Patterns

- UUID params → always `ParseUUIDPipe`
- Public routes → `@Public()` decorator
- Auth required → `@UseGuards(AuthGuard)`
- Form validation → `@tanstack/react-form` + Zod `validators.onSubmit`
- Lists → `useQuery` or `LegendList` (Expo)
- Mutations → `useMutation` + `queryClient.invalidateQueries`

## Prisma Workflow

```bash
# After changing schema.prisma:
pnpm prisma:migrate:dev --name add-my-model
pnpm prisma:generate
```

## File Structure for New Resources

```
apps/nestjs/src/api/resource/
├── resource.controller.ts
├── resource.service.ts
├── resource.module.ts
└── dto/
    └── create-resource.dto.ts

apps/nextjs/src/app/resource/
├── page.tsx          (list)
└── [id]/
    └── page.tsx      (detail)

apps/nextjs/src/lib/
└── resource-api.ts   (fetch wrapper)
```
