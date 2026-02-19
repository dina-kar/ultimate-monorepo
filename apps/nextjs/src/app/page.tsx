import { Suspense } from "react";

import { AuthPanel } from "./_components/auth-panel";
import {
  CreatePostForm,
  PostCardSkeleton,
  PostList,
} from "./_components/posts";

export default function HomePage() {
  return (
    <main className="container py-12">
      <div className="mx-auto max-w-2xl">
        {/* Hero */}
        <div className="mb-10">
          <h1 className="text-foreground mb-2 text-3xl font-bold tracking-tight">
            Posts
          </h1>
          <p className="text-muted-foreground text-sm">
            Simple posts app with username/password authentication
          </p>
        </div>

        {/* Auth */}
        <div className="mb-8">
          <AuthPanel />
        </div>

        {/* Create post */}
        <div className="mb-8">
          <CreatePostForm />
        </div>

        {/* Post list */}
        <Suspense
          fallback={
            <div className="flex flex-col gap-3">
              <PostCardSkeleton />
              <PostCardSkeleton />
              <PostCardSkeleton />
            </div>
          }
        >
          <PostList />
        </Suspense>
      </div>
    </main>
  );
}
