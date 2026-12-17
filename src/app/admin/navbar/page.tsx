import { adminPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { toggleNavItemAction } from "./actions";

export default async function AdminNavbarPage() {
  try {
    await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  } catch {
    redirect(adminPath());
  }
8
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("site_nav_items")
    .select("key, label, href, is_active, sort_order")
    .order("sort_order", { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Menu Navbar Publik</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Aktifkan atau nonaktifkan menu yang tampil di navbar website publik.
        </p>
      </div>

      <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5">
        {(items ?? []).map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-4 py-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    item.is_active
                      ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                      : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                  }`}
                >
                  {item.is_active ? "Aktif" : "Nonaktif"}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">{item.href}</div>
            </div>

            <form action={toggleNavItemAction} className="flex items-center">
              <input type="hidden" name="key" value={item.key} />
              <input type="hidden" name="nextActive" value={String(!item.is_active)} />
              <ToggleSwitch
                enabled={item.is_active}
                label={item.is_active ? `Nonaktifkan ${item.label}` : `Aktifkan ${item.label}`}
              />
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
