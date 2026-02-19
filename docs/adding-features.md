# Adding a New Feature

Follow this step-by-step guide to add a new resource (e.g. `comment`) to all three layers of the stack.

---

## Step 1: Define the Contract

Edit `packages/contracts/src/index.ts`:

```typescript
import { initContract } from "@ts-rest/core";
import { z } from "zod/v4";

const c = initContract();

const CommentSchema = z.object({
  id: z.string().uuid(),
  content: z.string(),
  postId: z.string().uuid(),
  createdAt: z.string(),
});

export const commentContract = c.router({
  list: {
    method: "GET",
    path: "/api/v1/comments",
    query: z.object({ postId: z.string().uuid() }),
    responses: { 200: z.array(CommentSchema) },
  },
  create: {
    method: "POST",
    path: "/api/v1/comments",
    body: z.object({ content: z.string().min(1), postId: z.string().uuid() }),
    responses: { 201: CommentSchema },
  },
});
```

---

## Step 2: Add the Prisma Model

Edit `apps/nestjs/prisma/schema.prisma`:

```prisma
model Comment {
  id        String   @id @default(uuid())
  content   String
  postId    String
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
}
```

Run migration:

```bash
pnpm prisma:migrate:dev --name add-comment
pnpm prisma:generate
```

---

## Step 3: Implement the NestJS Module

Create `apps/nestjs/src/api/comment/`:

**`comment.service.ts`**

```typescript
@Injectable()
export class CommentService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(postId: string) {
    return this.prisma.comment.findMany({ where: { postId } });
  }

  create(dto: CreateCommentDto) {
    return this.prisma.comment.create({ data: dto });
  }
}
```

**`comment.controller.ts`**

```typescript
@ApiTags("comments")
@Controller("api/v1/comments")
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @Public()
  @Get()
  findAll(@Query("postId") postId: string) {
    return this.commentService.findAll(postId);
  }

  @Public()
  @Post()
  create(@Body() dto: CreateCommentDto) {
    return this.commentService.create(dto);
  }
}
```

**`comment.module.ts`**

```typescript
@Module({
  controllers: [CommentController],
  providers: [CommentService],
})
export class CommentModule {}
```

Register in `apps/nestjs/src/app.module.ts`:

```typescript
imports: [
  // ...existing modules
  CommentModule,
];
```

---

## Step 4: Add the Next.js API Client

Create `apps/nextjs/src/lib/comments-api.ts`:

```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const commentApi = {
  list: async (postId: string) => {
    const res = await fetch(`${API_URL}/api/v1/comments?postId=${postId}`);
    if (!res.ok) throw new Error("Failed to fetch comments");
    return res.json();
  },
  create: async (data: { content: string; postId: string }) => {
    const res = await fetch(`${API_URL}/api/v1/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create comment");
    return res.json();
  },
};
```

---

## Step 5: Wire Up the UI

**Next.js page** (`apps/nextjs/src/app/post/[id]/page.tsx`):

```typescript
import { commentApi } from "~/lib/comments-api";

// In the component:
const comments = await commentApi.list(postId);
```

**Expo screen** (`apps/expo/src/app/post/[id].tsx`):

```typescript
const { data: comments } = useQuery({
  queryKey: ["comments", postId],
  queryFn: () => commentApi.list(postId),
});
```

---

## Checklist

- [ ] Contract defined in `packages/contracts/`
- [ ] Prisma model + migration
- [ ] NestJS service + controller + module
- [ ] Module registered in `app.module.ts`
- [ ] Next.js API client in `lib/`
- [ ] Next.js UI component
- [ ] Expo screen
- [ ] Auth guards added if needed (`@UseGuards(AuthGuard)`)
