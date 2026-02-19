"use client";

import Link from "next/link";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";

import type { PostDto } from "@acme/contracts";
import { createPostSchema } from "@acme/contracts";
import { cn } from "@acme/ui";
import { Button } from "@acme/ui/button";
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@acme/ui/field";
import { Input } from "@acme/ui/input";
import { toast } from "@acme/ui/toast";

import { authClient } from "~/auth/client";
import { postQueryKeys } from "~/lib/posts-api";
import { tsr } from "~/lib/tsr";

function getErrorMessage(error: unknown, fallback: string) {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number"
  ) {
    if (error.status === 401) {
      return "You must be signed in to perform this action";
    }
    return fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

function formatDate(dateString: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(dateString));
}

export function CreatePostForm() {
  const { data: session } = authClient.useSession();
  const queryClient = useQueryClient();
  const createPost = tsr.create.useMutation({
    onSuccess: async () => {
      form.reset();
      await queryClient.invalidateQueries({ queryKey: postQueryKeys.all });
      toast.success("Post created successfully");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to create post"));
    },
  });

  const form = useForm({
    defaultValues: {
      content: "",
      title: "",
    },
    validators: {
      onSubmit: createPostSchema,
    },
    onSubmit: (data) => createPost.mutate({ body: data.value }),
  });

  return (
    <div className="border-border rounded-xl border p-5">
      <h2 className="text-foreground mb-4 text-sm font-semibold">
        Create a post
      </h2>
      {!session && (
        <p className="text-muted-foreground mb-3 text-xs">
          Sign in to create posts.
        </p>
      )}
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!session) {
            toast.error("Sign in required");
            return;
          }
          void form.handleSubmit();
        }}
      >
        <FieldGroup>
          <form.Field name="title">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldContent>
                    <FieldLabel htmlFor={field.name}>Title</FieldLabel>
                  </FieldContent>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="Post title"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
          <form.Field name="content">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldContent>
                    <FieldLabel htmlFor={field.name}>Content</FieldLabel>
                  </FieldContent>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="What's on your mind?"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
        </FieldGroup>
        <div className="flex justify-end">
          <Button
            type="submit"
            size="sm"
            disabled={createPost.isPending || !session}
          >
            {createPost.isPending ? "Publishing…" : "Publish"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export function PostList() {
  const { data: postsResponse } = tsr.list.useQuery({
    queryKey: postQueryKeys.all,
    queryData: {},
  });

  const posts = postsResponse?.body;

  if (!posts) {
    return null;
  }

  if (posts.length === 0) {
    return (
      <div className="border-border rounded-xl border border-dashed px-6 py-12 text-center">
        <p className="text-muted-foreground text-sm">
          No posts yet. Be the first to publish something.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wider uppercase">
        {posts.length} {posts.length === 1 ? "post" : "posts"}
      </p>
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </div>
  );
}

export function PostCard({ post }: { post: PostDto }) {
  const { data: session } = authClient.useSession();
  const queryClient = useQueryClient();
  const deletePost = tsr.remove.useMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: postQueryKeys.all });
      toast.success("Post deleted");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete post"));
    },
  });

  return (
    <article className="border-border group rounded-xl border transition-shadow hover:shadow-sm">
      <div className="flex items-start gap-4 p-5">
        <div className="min-w-0 flex-1">
          <Link href={`/post/${post.id}`} className="block focus:outline-none">
            <h2 className="text-foreground group-hover:text-primary truncate text-base font-semibold transition-colors">
              {post.title}
            </h2>
            <p className="text-muted-foreground mt-1 line-clamp-2 text-sm leading-relaxed">
              {post.content}
            </p>
          </Link>
          <time className="text-muted-foreground mt-2 block text-xs">
            {formatDate(post.createdAt)}
          </time>
        </div>
        {session && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-destructive h-7 shrink-0 px-2 text-xs opacity-0 transition-opacity group-hover:opacity-100"
            onClick={() => deletePost.mutate({ params: { id: post.id } })}
            disabled={deletePost.isPending}
            aria-label="Delete post"
          >
            {deletePost.isPending ? "…" : "Delete"}
          </Button>
        )}
      </div>
    </article>
  );
}

export function PostCardSkeleton({ pulse = true }: { pulse?: boolean }) {
  return (
    <div className="border-border rounded-xl border p-5">
      <div className="flex flex-col gap-2">
        <div
          className={cn("bg-muted h-4 w-2/5 rounded", pulse && "animate-pulse")}
        />
        <div
          className={cn("bg-muted h-3 w-3/5 rounded", pulse && "animate-pulse")}
        />
        <div
          className={cn(
            "bg-muted mt-1 h-3 w-1/5 rounded",
            pulse && "animate-pulse",
          )}
        />
      </div>
    </div>
  );
}
