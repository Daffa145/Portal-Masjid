import { createClient } from "@/lib/supabase/server";
import { getUserPermissions } from "@/lib/auth/permissions";
import {
  VisitorChart,
  type DailyVisitorPoint,
  type TopPageItem,
} from "@/components/admin/visitor-chart";

function getJakartaDateOffset(daysAgo: number): string {
  const target = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(target);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const dateObj = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(dateObj);
}

export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const startDate = getJakartaDateOffset(29);
  const todayDate = getJakartaDateOffset(0);

  const [permissions, visitsRes] = await Promise.all([
    user ? getUserPermissions(user.id) : Promise.resolve(new Set<string>()),
    supabase
      .from("site_visits")
      .select("visit_date, path, visitor_id")
      .gte("visit_date", startDate)
      .order("visit_date", { ascending: true }),
  ]);

  const rows = (visitsRes.data ?? []) as Array<{
    visit_date: string;
    path: string;
    visitor_id: string;
  }>;

  const dayMap = new Map<string, { views: number; visitors: Set<string> }>();
  for (let i = 29; i >= 0; i--) {
    const d = getJakartaDateOffset(i);
    dayMap.set(d, { views: 0, visitors: new Set<string>() });
  }

  const pageMap = new Map<string, number>();
  const all30Visitors = new Set<string>();

  for (const row of rows) {
    const bucket = dayMap.get(row.visit_date);
    if (bucket) {
      bucket.views += 1;
      bucket.visitors.add(row.visitor_id);
    }
    all30Visitors.add(row.visitor_id);
    pageMap.set(row.path, (pageMap.get(row.path) ?? 0) + 1);
  }

  const dailyData: DailyVisitorPoint[] = Array.from(dayMap.entries()).map(([date, info]) => ({
    date,
    label: formatShortDate(date),
    views: info.views,
    uniqueVisitors: info.visitors.size,
  }));

  const topPages: TopPageItem[] = Array.from(pageMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([path, views]) => ({ path, views }));

  const todayBucket = dayMap.get(todayDate);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Ringkasan akun dan statistik pengunjung portal masjid.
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

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:col-span-2 lg:col-span-1">
          <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Status Sistem
          </div>
          <div className="mt-2 text-sm font-medium text-[var(--text-primary)]">
            Portal CMS, RBAC &amp; Analitik Aktif
          </div>
        </div>
      </div>

      <VisitorChart
        dailyData={dailyData}
        topPages={topPages}
        todayViews={todayBucket?.views ?? 0}
        todayUnique={todayBucket?.visitors.size ?? 0}
        total30DaysViews={rows.length}
        total30DaysUnique={all30Visitors.size}
      />
    </div>
  );
}
