"use client";

import { useMemo, useState } from "react";
import { BarChart3, Eye, Globe, TrendingUp, Users } from "lucide-react";

export interface DailyVisitorPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. "17 Des"
  views: number;
  uniqueVisitors: number;
}

export interface TopPageItem {
  path: string;
  views: number;
}

interface VisitorChartProps {
  dailyData: DailyVisitorPoint[];
  topPages: TopPageItem[];
  todayViews: number;
  todayUnique: number;
  total30DaysViews: number;
  total30DaysUnique: number;
}

type RangeDays = 7 | 14 | 30;
type MetricMode = "views" | "uniqueVisitors";

const PATH_LABELS: Record<string, string> = {
  "/": "Beranda",
  "/berita": "Berita & Artikel",
  "/galeri": "Galeri Masjid",
  "/keuangan": "Laporan Keuangan",
  "/kontak": "Kontak & Saran",
  "/profil": "Profil Masjid",
};

function formatPathLabel(path: string): string {
  if (PATH_LABELS[path]) return PATH_LABELS[path];
  if (path.startsWith("/berita/")) return `Artikel (${path.replace("/berita/", "")})`;
  if (path.startsWith("/keuangan/")) return `Keuangan (${path.replace("/keuangan/", "")})`;
  return path;
}

export function VisitorChart({
  dailyData,
  topPages,
  todayViews,
  todayUnique,
  total30DaysViews,
  total30DaysUnique,
}: VisitorChartProps) {
  const [range, setRange] = useState<RangeDays>(14);
  const [metric, setMetric] = useState<MetricMode>("views");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const visibleData = useMemo(() => {
    return dailyData.slice(-range);
  }, [dailyData, range]);

  const stats = useMemo(() => {
    const values = visibleData.map((d) => d[metric]);
    const total = values.reduce((acc, v) => acc + v, 0);
    const max = Math.max(0, ...values);
    const avg = values.length > 0 ? Math.round((total / values.length) * 10) / 10 : 0;
    const peakPoint = visibleData.find((d) => d[metric] === max);
    return { total, max, avg, peakLabel: peakPoint?.label ?? "-" };
  }, [visibleData, metric]);

  // SVG chart dimensions
  const width = 760;
  const height = 250;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const yMax = Math.max(4, Math.ceil(stats.max * 1.2));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(yMax * ratio));

  const points = useMemo(() => {
    const count = visibleData.length;
    return visibleData.map((d, idx) => {
      const x = count <= 1 ? padLeft + innerW / 2 : padLeft + (idx / (count - 1)) * innerW;
      const val = d[metric];
      const y = padTop + innerH - (val / yMax) * innerH;
      return { ...d, x, y, val, idx };
    });
  }, [visibleData, metric, innerW, innerH, yMax]);

  const linePath = useMemo(() => {
    if (points.length === 0) return "";
    return points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length === 0) return "";
    const first = points[0];
    const last = points[points.length - 1];
    const baseY = padTop + innerH;
    return `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
  }, [linePath, points, innerH]);

  const hoveredPoint = hoveredIdx !== null ? points[hoveredIdx] ?? null : null;
  const topPageMax = Math.max(1, ...topPages.map((p) => p.views));
  const totalTopViews = topPages.reduce((sum, p) => sum + p.views, 0);

  return (
    <div className="space-y-6">
      {/* KPI Pengunjung */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Kunjungan Hari Ini
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[var(--text-primary)]">{todayViews}</p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {todayUnique} pengunjung unik
            </p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <Eye className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Total ({range} Hari)
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[var(--accent-primary)]">{stats.total}</p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {metric === "views" ? "Total halaman dilihat" : "Total pengunjung unik"}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <BarChart3 className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Rata-rata / Hari
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[var(--text-primary)]">{stats.avg}</p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              Puncak: {stats.max} ({stats.peakLabel})
            </p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <TrendingUp className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              30 Hari Terakhir
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[var(--text-primary)]">
              {total30DaysViews}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {total30DaysUnique} pengunjung unik
            </p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <Users className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Grafik Utama + Halaman Terpopuler */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Grafik Pengunjung Web */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 lg:col-span-2">
          <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Grafik Pengunjung Web
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Statistik kunjungan portal publik secara real-time dari database.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Toggle Metrik */}
              <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setMetric("views")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    metric === "views"
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Kunjungan
                </button>
                <button
                  type="button"
                  onClick={() => setMetric("uniqueVisitors")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    metric === "uniqueVisitors"
                      ? "bg-[var(--accent-gold)] text-slate-950"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Unik
                </button>
              </div>

              {/* Toggle Rentang Hari */}
              <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-0.5 text-xs">
                {([7, 14, 30] as RangeDays[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setRange(d)}
                    className={`rounded-lg px-2.5 py-1 font-medium transition ${
                      range === d
                        ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {d}H
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="relative mt-4">
            {/* Tooltip Hover */}
            {hoveredPoint && (
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 px-3.5 py-2 text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  {hoveredPoint.label} ({hoveredPoint.date})
                </span>
                <div className="flex items-center gap-4">
                  <span className="text-[var(--accent-primary)]">
                    Kunjungan: <strong>{hoveredPoint.views}</strong>
                  </span>
                  <span className="text-[var(--accent-gold)]">
                    Pengunjung Unik: <strong>{hoveredPoint.uniqueVisitors}</strong>
                  </span>
                </div>
              </div>
            )}

            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-60 w-full min-w-[480px] select-none"
                role="img"
                aria-label="Grafik pengunjung web portal masjid"
              >
                <defs>
                  <linearGradient id="visitorAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={metric === "views" ? "var(--accent-primary)" : "var(--accent-gold)"}
                      stopOpacity="0.32"
                    />
                    <stop
                      offset="100%"
                      stopColor={metric === "views" ? "var(--accent-primary)" : "var(--accent-gold)"}
                      stopOpacity="0.02"
                    />
                  </linearGradient>
                </defs>

                {/* Gridlines horizontal + label Y */}
                {yTicks.map((tick, idx) => {
                  const y = padTop + innerH - (tick / yMax) * innerH;
                  return (
                    <g key={`y-${idx}-${tick}`}>
                      <line
                        x1={padLeft}
                        y1={y}
                        x2={width - padRight}
                        y2={y}
                        stroke="var(--border-subtle)"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={padLeft - 8}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="11"
                        fill="var(--text-muted)"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {/* Area & Garis */}
                {areaPath && <path d={areaPath} fill="url(#visitorAreaGrad)" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke={metric === "views" ? "var(--accent-primary)" : "var(--accent-gold)"}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Garis panduan hover */}
                {hoveredPoint && (
                  <line
                    x1={hoveredPoint.x}
                    y1={padTop}
                    x2={hoveredPoint.x}
                    y2={padTop + innerH}
                    stroke="var(--border-strong)"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Titik & label X */}
                {points.map((p) => {
                  const isHovered = hoveredIdx === p.idx;
                  const showLabel =
                    range <= 14 || p.idx === 0 || p.idx === points.length - 1 || p.idx % 5 === 0;
                  const accentColor =
                    metric === "views" ? "var(--accent-primary)" : "var(--accent-gold)";

                  return (
                    <g key={p.date}>
                      {showLabel && (
                        <text
                          x={p.x}
                          y={height - 10}
                          textAnchor="middle"
                          fontSize="10.5"
                          fill="var(--text-muted)"
                        >
                          {p.label}
                        </text>
                      )}
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={isHovered ? 5.5 : 3.2}
                        fill={isHovered ? accentColor : "var(--bg-card)"}
                        stroke={accentColor}
                        strokeWidth={isHovered ? 2.5 : 2}
                      />
                      {/* Hit area transparan agar mudah di-hover */}
                      <rect
                        x={p.x - innerW / Math.max(points.length * 2, 2)}
                        y={padTop}
                        width={innerW / Math.max(points.length, 1)}
                        height={innerH + 20}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(p.idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {total30DaysViews === 0 && (
              <p className="mt-2 text-center text-xs text-[var(--text-muted)]">
                Belum ada kunjungan tercatat dalam 30 hari terakhir. Data akan terisi otomatis saat
                halaman publik portal diakses.
              </p>
            )}
          </div>
        </section>

        {/* Halaman Terpopuler */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Halaman Terpopuler
              </h2>
              <p className="text-xs text-[var(--text-muted)]">30 hari terakhir</p>
            </div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-[var(--accent-primary)]">
              <Globe className="h-4 w-4" />
            </span>
          </div>

          <div className="mt-4 max-h-64 space-y-3.5 overflow-y-auto pr-1">
            {topPages.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                Belum ada data halaman yang dikunjungi.
              </p>
            ) : (
              topPages.map((item) => {
                const widthPct = Math.max(6, Math.round((item.views / topPageMax) * 100));
                const sharePct =
                  totalTopViews > 0 ? Math.round((item.views / totalTopViews) * 100) : 0;
                return (
                  <div key={item.path} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {formatPathLabel(item.path)}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)]">
                        {item.views} ({sharePct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-gold)]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
