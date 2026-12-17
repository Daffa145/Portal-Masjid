import { adminPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { DeleteIconButton } from "@/components/admin/icon-action-buttons";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { getSiteSettings } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";
import { deleteFeedbackAction, toggleFeedbackSectionAction } from "./actions";

const PAGE_SIZE = 8;

export default async function AdminFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  try {
    await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  } catch {
    redirect(adminPath());
  }

  const params = await searchParams;
  const currentPage = Math.max(1, Number(params.page ?? 1) || 1);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = await createClient();
  const [{ data: feedbacks, count }, settings] = await Promise.all([
    supabase
      .from("feedbacks")
      .select("id, name, message, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to),
    getSiteSettings(),
  ]);

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Kritik &amp; Saran</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Daftar masukan jamaah yang dikirim melalui landing page. Data hanya dapat dihapus jika tidak sesuai.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5">
          <div className="text-right">
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              Tampilkan di Portal
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              {settings.feedback_enabled ? "Aktif (Ditampilkan)" : "Nonaktif (Disembunyikan)"}
            </div>
          </div>
          <form action={toggleFeedbackSectionAction} className="inline-flex">
            <input type="hidden" name="enabled" value={String(settings.feedback_enabled)} />
            <ToggleSwitch
              enabled={settings.feedback_enabled}
              label={
                settings.feedback_enabled
                  ? "Nonaktifkan tampilan kritik & saran di portal"
                  : "Aktifkan tampilan kritik & saran di portal"
              }
            />
          </form>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Masukan Jamaah ({totalCount})
          </h2>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Kritik / Saran</th>
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {(feedbacks ?? []).map((item) => (
              <tr key={item.id}>
                <td className="whitespace-nowrap px-4 py-3 font-medium text-[var(--text-primary)]">
                  {item.name}
                </td>
                <td className="max-w-lg px-4 py-3 text-[var(--text-secondary)]">
                  {item.message}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--text-muted)]">
                  {new Date(item.created_at).toLocaleDateString("id-ID", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>
                <td className="px-4 py-3 text-right">
                  <form action={deleteFeedbackAction} className="inline-flex">
                    <input type="hidden" name="id" value={item.id} />
                    <DeleteIconButton label={`Hapus masukan dari ${item.name}`} />
                  </form>
                </td>
              </tr>
            ))}
            {(!feedbacks || feedbacks.length === 0) && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">
                  Belum ada kritik atau saran dari jamaah.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="px-5 pb-4">
          <AdminPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={totalCount}
            from={from}
            to={to}
            baseHref={adminPath("/feedback?")}
            itemLabel="masukan"
          />
        </div>
      </div>
    </div>
  );
}
