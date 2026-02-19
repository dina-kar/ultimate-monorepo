import Link from "next/link";
import { notFound } from "next/navigation";

import { postApi } from "~/lib/posts-api";

export default async function PostPage(props: {
  params: Promise<{ id: string }>;
}) {
  const params = await props.params;

  let data;

  try {
    data = await postApi.byId({ id: params.id });
  } catch {
    notFound();
  }

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(data.createdAt));

  return (
    <main className="container py-12">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="text-muted-foreground hover:text-foreground mb-8 inline-flex items-center gap-1.5 text-sm transition-colors"
        >
          <span aria-hidden>←</span>
          All posts
        </Link>

        <article className="mt-6">
          <header className="mb-6">
            <h1 className="text-foreground text-2xl leading-snug font-bold tracking-tight">
              {data.title}
            </h1>
            <time className="text-muted-foreground mt-2 block text-sm">
              {formattedDate}
            </time>
          </header>
          <div className="border-border border-t pt-6">
            <p className="text-foreground/80 text-base leading-relaxed">
              {data.content}
            </p>
          </div>
        </article>
      </div>
    </main>
  );
}
