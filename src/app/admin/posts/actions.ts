"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import {
  hasDangerousDoubleExtension,
  validateFileMagicBytes,
} from "@/lib/storage/upload-validation";
import { createClient } from "@/lib/supabase/server";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

const MAX_BYTES = 2 * 1024 * 1024;

async function uploadPostCover(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: File
): Promise<string | null> {
  const ext = ALLOWED_TYPES[file.type];
  if (!ext || file.size <= 0 || file.size > MAX_BYTES || hasDangerousDoubleExtension(file.name)) {
    return null;
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!validateFileMagicBytes(buffer, file.type)) return null;
  const filePath = `covers/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from("posts").upload(filePath, buffer, {
    contentType: file.type,
    upsert: true,
  });

  if (error) return null;
  const { data } = supabase.storage.from("posts").getPublicUrl(filePath);
  return data.publicUrl;
}

async function removePostCover(
  supabase: Awaited<ReturnType<typeof createClient>>,
  coverUrl: string | null | undefined
): Promise<void> {
  if (!coverUrl) return;
  const marker = "/storage/v1/object/public/posts/";
  const idx = coverUrl.indexOf(marker);
  if (idx === -1) return;
  const filePath = coverUrl.slice(idx + marker.length);
  if (filePath) {
    await supabase.storage.from("posts").remove([filePath]);
  }
}

export async function createPostAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.POSTS_CREATE);
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "artikel") === "berita" ? "berita" : "artikel";
  const excerpt = String(formData.get("excerpt") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const isWelcomeModal = formData.get("isWelcomeModal") === "on";
  const file = formData.get("file") as File | null;

  if (!title) return;

  const slug = `${slugify(title)}-${Date.now().toString(36)}`;
  const supabase = await createClient();

  let coverUrl: string | null = null;
  if (file && file.size > 0) {
    coverUrl = await uploadPostCover(supabase, file);
  }

  if (isWelcomeModal) {
    await supabase.from("posts").update({ is_welcome_modal: false }).eq("is_welcome_modal", true);
  }

  const { data } = await supabase
    .from("posts")
    .insert({
      title,
      slug,
      category,
      excerpt,
      content,
      cover_url: coverUrl,
      is_welcome_modal: isWelcomeModal,
      status: "draft",
      author_id: userId,
    })
    .select("id")
    .single();

  if (data) {
    await logActivity({
      actorId: userId,
      action: "posts.created",
      targetType: "posts",
      targetId: data.id,
      metadata: { title, category },
    });
  }

  revalidatePath("/admin/posts");
  revalidatePath("/admin/settings");
  revalidatePath("/berita");
  revalidatePath("/");
}

export async function toggleWelcomeModalPostAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.POSTS_PUBLISH);
  const id = String(formData.get("id") ?? "");
  const nextWelcome = formData.get("nextWelcome") === "true";

  if (!id) return;
  const supabase = await createClient();

  if (nextWelcome) {
    await supabase
      .from("posts")
      .update({ is_welcome_modal: false })
      .eq("is_welcome_modal", true)
      .neq("id", id);
  }

  await supabase
    .from("posts")
    .update({
      is_welcome_modal: nextWelcome,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: nextWelcome ? "posts.welcome_modal_enabled" : "posts.welcome_modal_disabled",
    targetType: "posts",
    targetId: id,
  });

  revalidatePath("/admin/posts");
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

export async function updatePostAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.POSTS_CREATE);
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "artikel") === "berita" ? "berita" : "artikel";
  const excerpt = String(formData.get("excerpt") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const isWelcomeModal = formData.get("isWelcomeModal") === "on";
  const file = formData.get("file") as File | null;
  if (!id || !title) return;

  const supabase = await createClient();
  if (isWelcomeModal) {
    await supabase
      .from("posts")
      .update({ is_welcome_modal: false })
      .eq("is_welcome_modal", true)
      .neq("id", id);
  }

  const updatePayload: Record<string, unknown> = {
    title,
    category,
    excerpt,
    content,
    is_welcome_modal: isWelcomeModal,
    updated_at: new Date().toISOString(),
  };

  if (file && file.size > 0) {
    const { data: existing } = await supabase
      .from("posts")
      .select("cover_url")
      .eq("id", id)
      .single();

    const uploadedUrl = await uploadPostCover(supabase, file);
    if (uploadedUrl) {
      updatePayload.cover_url = uploadedUrl;
      await removePostCover(supabase, existing?.cover_url);
    }
  }

  await supabase.from("posts").update(updatePayload).eq("id", id);

  await logActivity({
    actorId: userId,
    action: "posts.updated",
    targetType: "posts",
    targetId: id,
    metadata: { title },
  });

  revalidatePath("/admin/posts");
  revalidatePath("/admin/settings");
  revalidatePath("/berita");
  revalidatePath("/");
}

export async function togglePublishPostAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.POSTS_PUBLISH);
  const id = String(formData.get("id") ?? "");
  const nextStatus = String(formData.get("nextStatus") ?? "published") as "draft" | "published";

  if (!id) return;
  const supabase = await createClient();

  await supabase
    .from("posts")
    .update({
      status: nextStatus,
      published_at: nextStatus === "published" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: nextStatus === "published" ? "posts.published" : "posts.unpublished",
    targetType: "posts",
    targetId: id,
  });

  revalidatePath("/admin/posts");
  revalidatePath("/admin/settings");
  revalidatePath("/berita");
  revalidatePath("/");
}

export async function deletePostAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.POSTS_PUBLISH);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("posts")
    .select("cover_url")
    .eq("id", id)
    .single();

  await removePostCover(supabase, existing?.cover_url);
  await supabase.from("posts").delete().eq("id", id);

  await logActivity({
    actorId: userId,
    action: "posts.deleted",
    targetType: "posts",
    targetId: id,
  });

  revalidatePath("/admin/posts");
  revalidatePath("/admin/settings");
  revalidatePath("/berita");
  revalidatePath("/");
}
