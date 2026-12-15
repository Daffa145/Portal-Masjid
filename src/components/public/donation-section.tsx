"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Copy,
  Download,
  HeartHandshake,
  Landmark,
  QrCode,
  ShieldCheck,
  X,
  ZoomIn,
} from "lucide-react";

export interface PublicDonationAccount {
  id: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
  note: string;
}

export interface PublicDonationQris {
  id: string;
  title: string;
  image_url: string;
  note: string;
}

interface DonationSectionProps {
  accounts: PublicDonationAccount[];
  qris: PublicDonationQris[];
}

export function DonationSection({ accounts, qris }: DonationSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeQris, setActiveQris] = useState<PublicDonationQris | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!activeQris) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveQris(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeQris]);

  if (accounts.length === 0 && qris.length === 0) {
    return null;
  }

  async function handleCopy(account: PublicDonationAccount) {
    try {
      await navigator.clipboard.writeText(account.account_number);
      setCopiedId(account.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === account.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard API unavailable; ignore silently
    }
  }

  async function handleDownload(item: PublicDonationQris) {
    const safeName = item.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const filename = `${safeName || "qris-donasi"}.png`;

    try {
      const response = await fetch(item.image_url);
      if (!response.ok) throw new Error("Fetch failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.open(item.image_url, "_blank", "noopener,noreferrer");
    }
  }

  const hasBoth = accounts.length > 0 && qris.length > 0;

  return (
    <section
      id="donasi"
      className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="mb-8 flex flex-col gap-2">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
            style={{
              backgroundColor: "rgba(var(--accent-gold-rgb, 198, 168, 79), 0.12)",
              borderColor: "rgba(var(--accent-gold-rgb, 198, 168, 79), 0.3)",
              color: "var(--accent-gold)",
            }}
          >
            <HeartHandshake className="h-3.5 w-3.5" />
            Infaq &amp; Sedekah
          </span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Salurkan Donasi Terbaik Anda
        </h2>
        <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
          Dukung operasional, dakwah, serta pemeliharaan masjid melalui rekening resmi atau pemindaian kode QRIS di bawah ini.
        </p>
      </div>

      <div
        className="overflow-hidden rounded-2xl border shadow-sm"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div
          className={`grid ${
            hasBoth ? "divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0" : "grid-cols-1"
          }`}
          style={{ borderColor: "var(--border-subtle)" }}
        >
          {accounts.length > 0 && (
            <div
              className={`flex flex-col justify-between p-6 sm:p-7 ${
                hasBoth ? "lg:col-span-7" : ""
              }`}
            >
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: "rgba(var(--accent-primary-rgb, 16, 185, 129), 0.12)",
                      color: "var(--accent-primary)",
                    }}
                  >
                    <Landmark className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                      Transfer Rekening Bank
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Transfer langsung ke rekening resmi masjid
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {accounts.map((acc) => {
                    const isCopied = copiedId === acc.id;
                    return (
                      <div
                        key={acc.id}
                        className="rounded-xl border p-5 transition hover:border-[var(--accent-primary)]"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className="inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold"
                            style={{
                              backgroundColor:
                                "rgba(var(--accent-primary-rgb, 16, 185, 129), 0.14)",
                              color: "var(--accent-primary)",
                            }}
                          >
                            {acc.bank_name}
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">
                            a.n.{" "}
                            <strong className="font-medium text-[var(--text-primary)]">
                              {acc.account_holder}
                            </strong>
                          </span>
                        </div>

                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                              Nomor Rekening
                            </p>
                            <p className="mt-0.5 font-mono text-2xl font-bold tracking-wider text-[var(--text-primary)] sm:text-[26px]">
                              {acc.account_number}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCopy(acc)}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition hover:opacity-90"
                            style={
                              isCopied
                                ? {
                                    backgroundColor: "var(--accent-primary)",
                                    borderColor: "var(--accent-primary)",
                                    color: "#ffffff",
                                  }
                                : {
                                    backgroundColor: "var(--bg-card)",
                                    borderColor: "var(--border-subtle)",
                                    color: "var(--text-primary)",
                                  }
                            }
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Tersalin!
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Salin Rekening
                              </>
                            )}
                          </button>
                        </div>

                        {acc.note && (
                          <p className="mt-3 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-secondary)]">
                            {acc.note}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div
                className="mt-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs text-[var(--text-secondary)]"
                style={{
                  backgroundColor: "rgba(var(--accent-primary-rgb, 16, 185, 129), 0.05)",
                  borderColor: "rgba(var(--accent-primary-rgb, 16, 185, 129), 0.18)",
                }}
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <span>
                  Seluruh donasi yang masuk dikelola secara transparan oleh pengurus DKM dan dilaporkan secara berkala pada menu <strong>Keuangan</strong>.
                </span>
              </div>
            </div>
          )}

          {qris.length > 0 && (
            <div
              className={`flex flex-col justify-center p-6 sm:p-7 ${
                hasBoth ? "lg:col-span-5" : ""
              }`}
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div className="mb-4 flex items-center gap-2">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: "rgba(var(--accent-gold-rgb, 198, 168, 79), 0.14)",
                    color: "var(--accent-gold)",
                  }}
                >
                  <QrCode className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                    Scan QRIS
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Mendukung seluruh e-wallet &amp; mobile banking
                  </p>
                </div>
              </div>

              <div
                className={`grid gap-4 ${
                  !hasBoth && qris.length > 1
                    ? "sm:grid-cols-2 lg:grid-cols-3"
                    : "grid-cols-1"
                }`}
              >
                {qris.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col items-center rounded-xl border p-4 text-center"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </h4>
                    {item.note && (
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{item.note}</p>
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveQris(item)}
                      className="group mt-3.5 inline-flex items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white p-2.5 shadow-sm transition hover:border-[var(--accent-primary)]"
                      aria-label={`Perbesar gambar ${item.title}`}
                    >
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="max-h-52 w-auto object-contain transition duration-200 group-hover:scale-[1.03]"
                      />
                    </button>

                    <div className="mt-4 grid w-full max-w-[260px] grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveQris(item)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition hover:border-[var(--accent-primary)]"
                        style={{
                          backgroundColor: "var(--bg-card)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <ZoomIn className="h-3.5 w-3.5" />
                        Perbesar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                        style={{
                          backgroundColor: "var(--accent-primary)",
                        }}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Unduh QRIS
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {mounted &&
        activeQris &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setActiveQris(null)}
            role="dialog"
            aria-modal="true"
            aria-label={activeQris.title}
          >
            <div
              className="relative flex w-full max-w-md flex-col rounded-2xl border p-5 shadow-2xl"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-subtle)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {activeQris.title}
                  </h3>
                  {activeQris.note && (
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {activeQris.note}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveQris(null)}
                  className="rounded-lg border p-1.5 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                  style={{ borderColor: "var(--border-subtle)" }}
                  aria-label="Tutup pratinjau QRIS"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-center rounded-xl bg-white p-4">
                <img
                  src={activeQris.image_url}
                  alt={activeQris.title}
                  className="max-h-[65vh] w-full object-contain"
                />
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveQris(null)}
                  className="rounded-xl border px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(activeQris)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                  style={{ backgroundColor: "var(--accent-primary)" }}
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh QRIS
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
