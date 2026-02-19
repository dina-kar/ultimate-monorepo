# Authentication

This project uses [Better Auth](https://www.better-auth.com/) — a TypeScript-first auth library that runs server-side in NestJS and provides client SDKs for web and mobile.

---

## Supported Strategies

| Strategy         | Status     | Notes                             |
| ---------------- | ---------- | --------------------------------- |
| Email + Password | ✅ Enabled | `requireEmailVerification: false` |
| Username plugin  | ✅ Enabled | Users can set a username          |

---

## Server Setup

Better Auth is configured in `apps/nestjs/src/auth/` and mounted at `/api/auth/*`.

The NestJS global guard (`AuthGuard`) validates sessions on protected routes.
Mark routes **public** with the `@Public()` decorator to bypass auth:

```typescript
import { Public } from '@/decorators/public.decorator';

@Public()
@Get('/')
list() { ... }
```

---

## Client Setup (Next.js)

```typescript
// apps/nextjs/src/auth/index.ts
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

export const { signIn, signOut, useSession } = authClient;
```

Use the session hook in components:

```typescript
'use client';
import { useSession } from '~/auth';

const { data: session } = useSession();
if (session?.user) { ... }
```

---

## Client Setup (Expo)

```typescript
// apps/expo/src/utils/auth.ts
import { createAuthClient } from "better-auth/react-native";

export const authClient = createAuthClient({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
});
```

---

## Environment Variables

```env
# Required for Better Auth
AUTH_SECRET=your-secret-here
```

---

## Adding Auth to a Route

1. Remove `@Public()` (or don't add it)
2. Add `@UseGuards(AuthGuard)` and `@ApiBearerAuth()`:

```typescript
@UseGuards(AuthGuard)
@ApiBearerAuth()
@Post()
create(@Body() dto: CreatePostDto, @CurrentUser() user: User) {
  return this.postService.create(dto, user.id);
}
```

3. Use the `@CurrentUser()` decorator to inject the authenticated user.

---

## Session Storage

Sessions are stored in **Redis** (via Better Auth's built-in Redis adapter).
The Redis connection is configured in `apps/nestjs/src/config/`.
