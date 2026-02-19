import { QueryClient } from "@tanstack/react-query";
import type { CreatePostDto, PostDto } from "@acme/contracts";
import { postContract } from "@acme/contracts";

import { authClient } from "./auth";
import { getBaseUrl } from "./base-url";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // ...
    },
  },
});

type ErrorBody = { message: string };

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const hasBody = init.body !== undefined && init.body !== null;
  const headers = new Headers(init.headers);
  headers.set("x-client-source", "expo");
  headers.set("Cookie", authClient.getCookie() ?? "");
  if (hasBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${getBaseUrl()}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  const rawBody = await response.text();
  const contentType = response.headers.get("content-type") ?? "";
  const body = (
    rawBody
      ? contentType.includes("application/json")
        ? (JSON.parse(rawBody) as T | ErrorBody)
        : ({ message: rawBody } as ErrorBody)
      : null
  ) as T | ErrorBody | null;

  if (!response.ok) {
    throw new Error((body as ErrorBody | null)?.message ?? "Request failed");
  }

  return body as T;
}

export const postApi = {
  list: () =>
    request<PostDto[]>(postContract.list.path, {
      method: postContract.list.method,
    }),
  byId: ({ id }: { id: string }) =>
    request<PostDto>(postContract.byId.path.replace(":id", id), {
      method: postContract.byId.method,
    }),
  create: ({ body }: { body: CreatePostDto }) =>
    request<PostDto>(postContract.create.path, {
      method: postContract.create.method,
      body: JSON.stringify(body),
    }),
  remove: ({ id }: { id: string }) =>
    request<{ success: true }>(postContract.remove.path.replace(":id", id), {
      method: postContract.remove.method,
    }),
};

export const postQueryKeys = {
  all: ["posts", "all"] as const,
  byId: (id: string) => ["posts", "by-id", id] as const,
};
