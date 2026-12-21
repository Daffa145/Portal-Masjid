import { redirect } from "next/navigation";
import { JumatManager, type JumatAdminItem } from "@/components/admin/jumat-manager";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { adminPath } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";

export default async function AdminJumatPage() {
  try {
    await requirePermission(PERMISSIONS.PRAYER_MANAGE);
  } catch {
    redirect(adminPath());
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("jumat_schedules")
    .select("id, schedule_date, khatib, imam, muadzin, sermon_title, notes, is_published")
    .order("schedule_date", { ascending: false });

  return <JumatManager items={(data ?? []) as JumatAdminItem[]} />;
}
