import { NextResponse } from "next/server";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  let userId: string;
  try {
    const auth = await requirePermission(PERMISSIONS.FINANCE_EXPORT);
    userId = auth.userId;
  } catch {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const rawMonth = searchParams.get("month") ?? "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth)
    ? rawMonth
    : new Date().toISOString().slice(0, 7);

  const supabase = await createClient();
  const { data: txs } = await supabase
    .from("finance_transactions")
    .select(
      "number, tx_date, direction, kind, amount, internal_note, status, finance_accounts(name), finance_funds(name), finance_categories(name)"
    )
    .gte("tx_date", `${month}-01`)
    .lte("tx_date", `${month}-31`)
    .order("tx_date", { ascending: true });

  const header = [
    "Nomor",
    "Tanggal",
    "Jenis",
    "Arah",
    "Akun Kas",
    "Dana",
    "Kategori",
    "Jumlah",
    "Status",
    "Keterangan",
  ].join(",");

  const rows = (txs ?? []).map((t) => {
    const acc = (t.finance_accounts as unknown as { name?: string } | null)?.name ?? "";
    const fund = (t.finance_funds as unknown as { name?: string } | null)?.name ?? "";
    const cat = (t.finance_categories as unknown as { name?: string } | null)?.name ?? "";
    const esc = (v: string) => {
      const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    return [
      esc(t.number),
      esc(t.tx_date),
      esc(t.kind),
      esc(t.direction),
      esc(acc),
      esc(fund),
      esc(cat),
      Number(t.amount),
      esc(t.status),
      esc(t.internal_note ?? ""),
    ].join(",");
  });

  await logActivity({
    actorId: userId,
    action: "finance.report_exported",
    targetType: "finance_reports",
    targetId: month,
    metadata: { format: "csv" },
  });

  const csv = [header, ...rows].join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-keuangan-${month}.csv"`,
    },
  });
}
