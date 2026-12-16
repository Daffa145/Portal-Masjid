import { createClient } from "@/lib/supabase/server";
import { getUserPermissions } from "@/lib/auth/permissions";

export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const permissions = user ? await getUserPermissions(user.id) : new Set<string>();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Selamat datang di Portal CMS Masjid.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Akun Aktif
          </div>
          <div className="mt-2 truncate text-base font-semibold text-[var(--text-primary)]">
            {user?.email ?? "-"}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Total Izin Dimiliki
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--accent-primary)]">
            {permissions.size}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Status Tahap
          </div>
          <div className="mt-2 text-sm font-medium text-[var(--text-primary)]">
            Tahap 1 &amp; 2 Aktif (Fondasi, RBAC, Situs &amp; Logo)
          </div>
        </div>
      </div>
    </div>
  );
}
