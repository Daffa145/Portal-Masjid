import { redirect } from "next/navigation";
import { Activity, Clock, Filter, History, Search, ShieldAlert, User } from "lucide-react";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { getUserPermissions, PERMISSIONS } from "@/lib/auth/permissions";
import { adminPath } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 15;

const ACTION_LABELS: Record<string, string> = {
  "users.created": "Buat Akun Pengurus",
  "users.updated": "Ubah Akun Pengurus",
  "users.deleted": "Hapus Akun Pengurus",
  "users.activated": "Aktifkan Akun",
  "users.deactivated": "Nonaktifkan Akun",
  "rbac.role_created": "Buat Role Baru",
  "rbac.role_deleted": "Hapus Role",
  "rbac.permission_granted": "Beri Hak Akses",
  "rbac.permission_revoked": "Cabut Hak Akses",
  "rbac.user_role_assigned": "Tetapkan Role User",
  "rbac.user_role_removed": "Lepas Role User",
  "settings.updated": "Ubah Pengaturan Situs",
  "theme.updated": "Ubah Warna Tema",
  "theme.reset": "Reset Warna Tema",
  "theme.restored": "Pulihkan Riwayat Tema",
  "feedback.deleted": "Hapus Kritik & Saran",
  "feedback.section_enabled": "Aktifkan Kritik & Saran",
  "feedback.section_disabled": "Nonaktifkan Kritik & Saran",
  "finance.transaction_created": "Buat Transaksi Keuangan",
  "finance.transaction_updated": "Ubah Transaksi Keuangan",
  "finance.transaction_voided": "Void Transaksi Keuangan",
  "finance.fund_transfer_created": "Transfer Antar Dana",
  "finance.account_transfer_created": "Transfer Antar Akun",
  "finance.report_exported": "Ekspor Laporan Keuangan",
  "logos.uploaded": "Unggah Logo Situs",
  "logos.deleted": "Hapus Logo Situs",
};

function getActionBadgeStyle(action: string): string {
  if (action.includes("deleted") || action.includes("void") || action.includes("revoked") || action.includes("deactivated")) {
    return "bg-red-500/15 text-red-600 dark:text-red-300";
  }
  if (action.includes("created") || action.includes("granted") || action.includes("activated") || action.includes("enabled")) {
    return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300";
  }
  return "bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]";
}

function formatMetadataSummary(meta: Record<string, unknown> | null): string {
  if (!meta || Object.keys(meta).length === 0) return "—";
  const parts: string[] = [];
  for (const [k, v] of Object.entries(meta)) {
    if (v === null || v === undefined || v === "") continue;
    const val = typeof v === "object" ? JSON.stringify(v) : String(v);
    parts.push(`${k}: ${val}`);
  }
  return parts.join(" · ") || "—";
}

export default async function AdminLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; mod?: string; q?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(adminPath());
  }

  const permissions = await getUserPermissions(user.id);
  const canViewLogs =
    permissions.has(PERMISSIONS.RBAC_MANAGE) || permissions.has(PERMISSIONS.USERS_MANAGE);

  if (!canViewLogs) {
    redirect(adminPath());
  }

  const params = await searchParams;
  const currentPage = Math.max(1, Number(params.page ?? 1) || 1);
  const selectedModule = (params.mod ?? "all").trim();
  const query = (params.q ?? "").trim();

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let logsQuery = supabase
    .from("activity_logs")
    .select(
      "id, actor_id, action, target_type, target_id, metadata, created_at, profiles(full_name, email)",
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (selectedModule !== "all") {
    logsQuery = logsQuery.ilike("action", `${selectedModule}.%`);
  }
  if (query) {
    logsQuery = logsQuery.or(`action.ilike.%${query}%,target_type.ilike.%${query}%`);
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [logsRes, todayCountRes] = await Promise.all([
    logsQuery.range(from, to),
    supabase
      .from("activity_logs")
      .select("id", { count: "exact", head: true })
      .gte("created_at", todayStart.toISOString()),
  ]);

  const logs = (logsRes.data ?? []) as Array<{
    id: string;
    actor_id: string | null;
    action: string;
    target_type: string;
    target_id: string | null;
    metadata: Record<string, unknown> | null;
    created_at: string;
    profiles: { full_name?: string; email?: string } | null;
  }>;

  const totalCount = logsRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const todayCount = todayCountRes.count ?? 0;
  const uniqueActorsOnPage = new Set(logs.map((l) => l.actor_id).filter(Boolean)).size;

  const moduleFilters = [
    { key: "all", label: "Semua" },
    { key: "finance", label: "Keuangan" },
    { key: "users", label: "Pengurus" },
    { key: "rbac", label: "RBAC" },
    { key: "settings", label: "Pengaturan" },
    { key: "theme", label: "Tema" },
    { key: "feedback", label: "Kritik & Saran" },
    { key: "logos", label: "Logo" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Log Aktivitas</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Jejak audit perubahan data, hak akses, dan aktivitas pengurus di portal admin.
        </p>
      </div>

      {/* Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Total Log Tercatat</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{totalCount}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <History className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Aktivitas Hari Ini</p>
            <p className="mt-1 text-2xl font-bold text-[var(--accent-primary)]">{todayCount}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <Activity className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Pengurus Aktif (Halaman)</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
              {uniqueActorsOnPage}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <ShieldAlert className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
              <Filter className="h-3.5 w-3.5" />
              Modul:
            </span>
            {moduleFilters.map((m) => {
              const href = adminPath(
                `/logs?mod=${m.key}${query ? `&q=${encodeURIComponent(query)}` : ""}`
              );
              const active = selectedModule === m.key;
              return (
                <a
                  key={m.key}
                  href={href}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                      : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {m.label}
                </a>
              );
            })}
          </div>

          <form method="GET" action={adminPath("/logs")} className="flex w-full max-w-xs gap-2">
            {selectedModule !== "all" && (
              <input type="hidden" name="mod" value={selectedModule} />
            )}
            <div className="flex flex-1 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-1.5">
              <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              <input
                type="text"
                name="q"
                defaultValue={query}
                placeholder="Cari aksi atau target..."
                className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)]"
            >
              Cari
            </button>
          </form>
        </div>

        {/* Tabel Log */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="px-5 py-3">Waktu</th>
                <th className="px-4 py-3">Pelaku</th>
                <th className="px-4 py-3">Aksi</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-5 py-3">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[var(--bg-secondary)]/40">
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[var(--text-muted)]">
                    <div className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                      <span>
                        {new Date(log.created_at).toLocaleString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-secondary)] text-[var(--accent-primary)]">
                        <User className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <div className="text-xs font-medium text-[var(--text-primary)]">
                          {log.profiles?.full_name || "Sistem / Terhapus"}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {log.profiles?.email ?? "—"}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getActionBadgeStyle(
                        log.action
                      )}`}
                    >
                      {ACTION_LABELS[log.action] ?? log.action}
                    </span>
                    <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                      {log.action}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                    <span className="font-medium text-[var(--text-primary)]">
                      {log.target_type}
                    </span>
                    {log.target_id && (
                      <div className="max-w-[140px] truncate font-mono text-[10px] text-[var(--text-muted)]">
                        {log.target_id}
                      </div>
                    )}
                  </td>
                  <td className="max-w-xs px-5 py-3.5 text-xs text-[var(--text-secondary)]">
                    <span className="line-clamp-2" title={formatMetadataSummary(log.metadata)}>
                      {formatMetadataSummary(log.metadata)}
                    </span>
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-xs text-[var(--text-muted)]">
                    Belum ada log aktivitas yang sesuai dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 pb-4">
          <AdminPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={totalCount}
            from={from}
            to={to}
            baseHref={adminPath(
              `/logs${
                selectedModule !== "all" || query
                  ? `?${new URLSearchParams({
                      ...(selectedModule !== "all" ? { mod: selectedModule } : {}),
                      ...(query ? { q: query } : {}),
                    }).toString()}`
                  : ""
              }`
            )}
            itemLabel="log aktivitas"
          />
        </div>
      </section>
    </div>
  );
}
