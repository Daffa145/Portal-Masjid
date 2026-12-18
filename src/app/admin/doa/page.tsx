import { redirect } from "next/navigation";
import { DoaManager, type DoaAdminItem } from "@/components/admin/doa-manager";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { adminPath } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";

export default async function AdminDoaPage() {
  try {
    await requirePermission(PERMISSIONS.DOA_MANAGE);
  } catch {
    redirect(adminPath());
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("doa_dzikir")
    .select(
      "id, type, category, title, arabic, latin, translation, source, repeat_count, sort_order, is_published"
    )
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  return <DoaManager items={(data ?? []) as DoaAdminItem[]} />;
}
