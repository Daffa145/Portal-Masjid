"use client";

import { useTheme } from "@/components/theme/theme-provider";
import { resolveLogoWithFallback, SiteLogoRecord } from "@/lib/logos/resolve";

interface SiteLogoProps {
  slot: string;
  logos: SiteLogoRecord[];
  mosqueName?: string;
  showText?: boolean;
  className?: string;
  imgClassName?: string;
}

/**
 * Komponen wajib untuk menampilkan logo di seluruh aplikasi.
 * Otomatis memilih varian light/dark sesuai tema aktif dan menerapkan fallback.
 */
export function SiteLogo({
  slot,
  logos,
  mosqueName = "Portal Masjid",
  showText = true,
  className = "",
  imgClassName = "h-9 w-auto object-contain",
}: SiteLogoProps) {
  const { resolvedTheme } = useTheme();
  const logo = resolveLogoWithFallback(logos, slot, resolvedTheme);

  if (!logo) {
    return (
      <span className={`inline-flex items-center gap-2.5 ${className}`}>
        <span
          aria-hidden="true"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-sm font-semibold text-[var(--accent-primary-foreground)]"
        >
          {mosqueName.slice(0, 1).toUpperCase()}
        </span>
        {showText && (
          <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
            {mosqueName}
          </span>
        )}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <img
        src={logo.public_url}
        alt={logo.alt_text || mosqueName}
        width={logo.width ?? undefined}
        height={logo.height ?? undefined}
        className={imgClassName}
      />
      {showText && (
        <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
          {mosqueName}
        </span>
      )}
    </span>
  );
}
