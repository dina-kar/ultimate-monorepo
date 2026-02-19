import { initContract } from "@ts-rest/core";
import { z } from "zod/v4";

const c = initContract();

export const postSchema = z.object({
  id: z.string().uuid(),
  title: z.string().max(256),
  content: z.string().max(256),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().nullable(),
});

export const createPostSchema = z.object({
  title: z.string().min(1).max(256),
  content: z.string().min(1).max(256),
});

export const errorSchema = z.object({
  message: z.string(),
});

export const postContract = c.router(
  {
    list: {
      method: "GET",
      path: "/api/v1/posts",
      responses: {
        200: z.array(postSchema),
      },
      summary: "List latest posts",
    },
    byId: {
      method: "GET",
      path: "/api/v1/posts/:id",
      pathParams: z.object({ id: z.string().uuid() }),
      responses: {
        200: postSchema,
        404: errorSchema,
      },
      summary: "Get post by id",
    },
    create: {
      method: "POST",
      path: "/api/v1/posts",
      body: createPostSchema,
      responses: {
        201: postSchema,
        401: errorSchema,
      },
      summary: "Create post",
    },
    remove: {
      method: "DELETE",
      path: "/api/v1/posts/:id",
      pathParams: z.object({ id: z.string().uuid() }),
      responses: {
        200: z.object({ success: z.literal(true) }),
        401: errorSchema,
        404: errorSchema,
      },
      summary: "Delete post",
    },
  },
  {
    pathPrefix: "",
    strictStatusCodes: true,
  },
);

export type PostContract = typeof postContract;
export type PostDto = z.infer<typeof postSchema>;
export type CreatePostDto = z.infer<typeof createPostSchema>;
