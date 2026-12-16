"use client";

import { useRef, useState, useTransition } from "react";
import { Upload, Trash2, RefreshCw } from "lucide-react";
import { LogoSlotDefinition, LogoVariant } from "@/lib/logos/registry";
import { SiteLogoRecord } from "@/lib/logos/resolve";
import { deleteLogoAction, uploadLogoAction } from "@/app/admin/settings/logos/actions";

interface LogoSlotCardProps {
  slot: LogoSlotDefinition;
  variant: LogoVariant;
  existing?: SiteLogoRecord;
}

export function LogoSlotCard({ slot, variant, existing }: LogoSlotCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [altText, setAltText] = useState(existing?.alt_text ?? slot.label);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    const submitFile = (width?: number, height?: number) => {
      const formData = new FormData();
      formData.append("slotKey", slot.key);
      formData.append("variant", variant);
      formData.append("altText", altText);
      if (width) formData.append("width", String(width));
      if (height) formData.append("height", String(height));
      formData.append("file", file);

      startTransition(async () => {
        const res = await uploadLogoAction(formData);
        if (res.error) setError(res.error);
        if (inputRef.current) inputRef.current.value = "";
      });
    };

    if (file.type === "image/svg+xml") {
      submitFile();
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      submitFile(img.naturalWidth, img.naturalHeight);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setError("Gagal membaca dimensi gambar.");
    };
    img.src = objectUrl;
  };

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteLogoAction({ slotKey: slot.key, variant });
      if (res.error) setError(res.error);
    });
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {slot.label}
              {variant !== "default" && (
                <span className="ml-2 rounded bg-[var(--bg-secondary)] px-2 py-0.5 text-xs font-medium uppercase text-[var(--text-secondary)]">
                  {variant}
                </span>
              )}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{slot.usageLocation}</p>
          </div>
        </div>

        <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-secondary)] p-3">
          {existing ? (
            <img
              src={existing.public_url}
              alt={existing.alt_text || slot.label}
              className="max-h-20 w-auto object-contain"
            />
          ) : (
            <span className="text-xs text-[var(--text-muted)]">
              Belum ada logo (menggunakan fallback)
            </span>
          )}
        </div>

        <div className="text-xs text-[var(--text-secondary)]">
          Rekomendasi: <span className="font-medium">{slot.recommendedSize}</span> &bull;{" "}
          {slot.aspectRatioLabel}
        </div>

        <div className="rounded-lg border border-[var(--status-danger)]/25 bg-[var(--status-danger-bg)] px-3 py-2 text-xs font-medium text-[var(--status-danger)]">
          Perhatian: Maksimal ukuran file{" "}
          {(slot.maxFileSizeBytes / (1024 * 1024)).toFixed(0)} MB (PNG, JPG, WebP, atau SVG).
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Teks Alternatif (Alt)
          </label>
          <input
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-[var(--status-danger-bg)] px-3 py-2 text-xs text-[var(--status-danger)]"
          >
            {error}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={slot.allowedTypes.join(",")}
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          type="button"
          disabled={isPending}
          onClick={() => inputRef.current?.click()}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
        >
          {existing ? (
            <>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{isPending ? "Mengunggah..." : "Ganti"}</span>
            </>
          ) : (
            <>
              <Upload className="h-3.5 w-3.5" />
              <span>{isPending ? "Mengunggah..." : "Upload"}</span>
            </>
          )}
        </button>

        {existing && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleDelete}
            aria-label={`Hapus ${slot.label} (${variant})`}
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
