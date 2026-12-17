"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, History, Moon, Palette, RotateCcw, Sun } from "lucide-react";
import {
  deleteThemeHistoryAction,
  resetThemeColorsAction,
  restoreThemeHistoryAction,
  saveThemeColorsAction,
  type ThemeActionState,
} from "@/app/admin/settings/theme-actions";
import { DeleteIconButton } from "@/components/admin/icon-action-buttons";
import {
  DEFAULT_THEME_COLORS,
  THEME_COLOR_FIELDS,
  type ThemeColorsConfig,
  type ThemePalette,
} from "@/lib/theme/colors";
import type { ThemeColorHistoryItem } from "@/lib/theme/server";

interface ThemeColorsFormProps {
  initial: ThemeColorsConfig;
  history: ThemeColorHistoryItem[];
}

function ModePreview({ mode, palette }: { mode: "light" | "dark"; palette: ThemePalette }) {
  return (
    <div
      className="rounded-2xl border p-4 transition-colors"
      style={{
        backgroundColor: palette.bgPrimary,
        borderColor: palette.borderSubtle,
        color: palette.textPrimary,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{
            backgroundColor: palette.accentGoldSoft,
            color: palette.accentGold,
          }}
        >
          Pratinjau {mode === "light" ? "Light" : "Dark"}
        </span>
        <span className="text-[11px]" style={{ color: palette.textMuted }}>
          Teks redup
        </span>
      </div>
      <div
        className="mt-3 rounded-xl border p-3.5"
        style={{
          backgroundColor: palette.bgCard,
          borderColor: palette.borderSubtle,
        }}
      >
        <div className="text-sm font-bold" style={{ color: palette.textPrimary }}>
          Judul Card Portal Masjid
        </div>
        <p className="mt-1 text-xs" style={{ color: palette.textSecondary }}>
          Contoh teks sekunder di dalam card agar keterbacaan tetap terjaga.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <span
            className="inline-block rounded-lg px-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: palette.accentPrimary,
              color: palette.accentPrimaryForeground,
            }}
          >
            Tombol Utama
          </span>
          <span
            className="inline-block rounded-lg px-3 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: palette.bgSecondary,
              color: palette.textPrimary,
            }}
          >
            Sekunder
          </span>
        </div>
      </div>
    </div>
  );
}

export function ThemeColorsForm({ initial, history }: ThemeColorsFormProps) {
  const [colors, setColors] = useState<ThemeColorsConfig>(initial);
  const [label, setLabel] = useState("");
  const [state, formAction, isPending] = useActionState<ThemeActionState | null, FormData>(
    saveThemeColorsAction,
    null
  );

  function updateColor(mode: "light" | "dark", key: keyof ThemePalette, value: string) {
    setColors((prev) => ({
      ...prev,
      [mode]: {
        ...prev[mode],
        [key]: value,
      },
    }));
  }

  return (
    <div className="space-y-6">
      <form action={formAction} className="space-y-6">
        {state?.error && (
          <div
            role="alert"
            className="rounded-2xl border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-4 py-3 text-sm text-[var(--status-danger)]"
          >
            {state.error}
          </div>
        )}

        {state?.ok && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-[var(--status-success)]/30 bg-[var(--status-success-bg)] px-4 py-3 text-sm text-[var(--status-success)]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{state.message}</span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Light Mode Card */}
          <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                <Sun className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Warna Light Mode
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Palet warna saat pengunjung memakai mode terang
                </p>
              </div>
            </div>

            <ModePreview mode="light" palette={colors.light} />

            <div className="grid gap-3 sm:grid-cols-2">
              {THEME_COLOR_FIELDS.map((field) => {
                const val = colors.light[field.key];
                return (
                  <div
                    key={field.key}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3"
                  >
                    <label
                      htmlFor={`light_${field.key}`}
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {field.label}
                    </label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="color"
                        aria-label={`Pilih ${field.label} Light Mode`}
                        value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : DEFAULT_THEME_COLORS.light[field.key]}
                        onChange={(e) => updateColor("light", field.key, e.target.value)}
                        className="h-8 w-10 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent p-0.5"
                      />
                      <input
                        id={`light_${field.key}`}
                        name={`light_${field.key}`}
                        type="text"
                        required
                        pattern="^#[0-9a-fA-F]{6}$"
                        value={val}
                        onChange={(e) => updateColor("light", field.key, e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Dark Mode Card */}
          <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                <Moon className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Warna Dark Mode
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Palet warna saat pengunjung memakai mode gelap
                </p>
              </div>
            </div>

            <ModePreview mode="dark" palette={colors.dark} />

            <div className="grid gap-3 sm:grid-cols-2">
              {THEME_COLOR_FIELDS.map((field) => {
                const val = colors.dark[field.key];
                return (
                  <div
                    key={field.key}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3"
                  >
                    <label
                      htmlFor={`dark_${field.key}`}
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {field.label}
                    </label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="color"
                        aria-label={`Pilih ${field.label} Dark Mode`}
                        value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : DEFAULT_THEME_COLORS.dark[field.key]}
                        onChange={(e) => updateColor("dark", field.key, e.target.value)}
                        className="h-8 w-10 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent p-0.5"
                      />
                      <input
                        id={`dark_${field.key}`}
                        name={`dark_${field.key}`}
                        type="text"
                        required
                        pattern="^#[0-9a-fA-F]{6}$"
                        value={val}
                        onChange={(e) => updateColor("dark", field.key, e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Catatan Riwayat & Tombol Simpan */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-3">
            <Palette className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
            <input
              name="label"
              type="text"
              maxLength={80}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Catatan perubahan tema untuk riwayat (opsional, mis. Tema Ramadhan)"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="submit"
              formAction={resetThemeColorsAction}
              onClick={() => setColors(DEFAULT_THEME_COLORS)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Default</span>
            </button>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-sm font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              {isPending ? "Menyimpan..." : "Simpan Warna Tema"}
            </button>
          </div>
        </div>
      </form>

      {/* Riwayat Perubahan Warna */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-5 py-4">
          <History className="h-4 w-4 text-[var(--accent-gold)]" />
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Riwayat Perubahan Warna
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Pulihkan palet warna sebelumnya kapan saja dengan 1 klik
            </p>
          </div>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {history.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5"
            >
              <div className="min-w-0 space-y-1">
                <div className="font-medium text-[var(--text-primary)]">{item.label}</div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                  <span>
                    {new Date(item.created_at).toLocaleString("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    Light:
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: item.theme_colors.light.bgPrimary }}
                    />
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: item.theme_colors.light.accentPrimary }}
                    />
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: item.theme_colors.light.accentGold }}
                    />
                  </span>
                  <span className="inline-flex items-center gap-1">
                    Dark:
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-white/20"
                      style={{ backgroundColor: item.theme_colors.dark.bgPrimary }}
                    />
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-white/20"
                      style={{ backgroundColor: item.theme_colors.dark.accentPrimary }}
                    />
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-white/20"
                      style={{ backgroundColor: item.theme_colors.dark.accentGold }}
                    />
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <form action={restoreThemeHistoryAction}>
                  <input type="hidden" name="historyId" value={item.id} />
                  <button
                    type="submit"
                    onClick={() => setColors(item.theme_colors)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Pulihkan</span>
                  </button>
                </form>
                <form action={deleteThemeHistoryAction}>
                  <input type="hidden" name="historyId" value={item.id} />
                  <DeleteIconButton label={`Hapus riwayat ${item.label}`} />
                </form>
              </div>
            </div>
          ))}

          {history.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-[var(--text-muted)]">
              Belum ada riwayat perubahan warna. Simpan perubahan pertama Anda di atas.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
