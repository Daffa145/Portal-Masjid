import { notFound } from "next/navigation";
import { requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requirePublicNavActive("berita");
  const { slug } = await params;
  const supabase = await createClient();

  const { data: post } = await supabase
    .from("posts")
    .select("title, content, cover_url, published_at")
    .eq("slug", slug)
    .eq("status", "published")
    .single();

  if (!post) notFound();

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <header className="space-y-2">
        {post.published_at && (
          <div className="text-xs text-[var(--text-muted)]">
            {new Date(post.published_at).toLocaleDateString("id-ID", {
              dateStyle: "long",
            })}
          </div>
        )}
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">{post.title}</h1>
      </header>
      {post.cover_url && (
        <img
          src={post.cover_url}
          alt={post.title}
          className="max-h-96 w-full rounded-2xl border border-[var(--border-subtle)] object-cover"
        />
      )}
      <div className="whitespace-pre-line text-base leading-relaxed text-[var(--text-secondary)]">
        {post.content}
      </div>
    </article>
  );
}
