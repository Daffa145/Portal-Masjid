"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { CheckCircle2, MessageSquareHeart, Send } from "lucide-react";
import { submitFeedbackAction, type FeedbackActionResult } from "@/app/(public)/actions";

export interface PublicFeedbackItem {
  id: string;
  name: string;
  message: string;
  created_at: string;
}

export function FeedbackSection({
  initialItems,
}: {
  initialItems: PublicFeedbackItem[];
}) {
  const [items, setItems] = useState<PublicFeedbackItem[]>(initialItems);
  const [nameValue, setNameValue] = useState("");
  const [messageValue, setMessageValue] = useState("");
  const [state, formAction, isPending] = useActionState<
    FeedbackActionResult | null,
    FormData
  >(submitFeedbackAction, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  useEffect(() => {
    if (state?.ok && state.item) {
      const created = state.item;
      setItems((prev) =>
        prev.some((x) => x.id === created.id) ? prev : [created, ...prev]
      );
      setNameValue("");
      setMessageValue("");
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <section id="kritik-saran" className="scroll-mt-24 space-y-6">
      <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
          <MessageSquareHeart className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Kritik &amp; Saran Jamaah
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            Sampaikan masukan membangun demi pelayanan dan kenyamanan masjid yang lebih baik
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-sm">
        <div className="grid divide-y divide-[var(--border-subtle)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Form Kirim Kritik & Saran */}
          <div className="p-6 sm:p-7 lg:col-span-5">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Tulis Masukan Anda
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Masukan yang dikirim akan langsung tampil sebagai aspirasi jamaah.
            </p>

            <form ref={formRef} action={formAction} className="mt-5 space-y-4">
              {state?.error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]"
                >
                  {state.error}
                </div>
              )}

              {state?.ok && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-[var(--status-success)]/30 bg-[var(--status-success-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-success)]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Terima kasih! Kritik &amp; saran Anda telah ditambahkan.</span>
                </div>
              )}

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="feedback-name"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Nama
                  </label>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {nameValue.length}/50
                  </span>
                </div>
                <input
                  id="feedback-name"
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={50}
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                  placeholder="Nama lengkap atau panggilan"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="feedback-message"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Kritik / Saran
                  </label>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {messageValue.length}/300
                  </span>
                </div>
                <textarea
                  id="feedback-message"
                  name="message"
                  rows={4}
                  required
                  minLength={5}
                  maxLength={300}
                  value={messageValue}
                  onChange={(e) => setMessageValue(e.target.value)}
                  placeholder="Tuliskan kritik atau saran membangun Anda untuk masjid..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-primary-foreground)] shadow-xs transition hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                <span>{isPending ? "Mengirim..." : "Kirim Kritik & Saran"}</span>
              </button>
            </form>
          </div>

          {/* Daftar Masukan yang Langsung Ditampilkan */}
          <div className="flex flex-col p-6 sm:p-7 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Aspirasi &amp; Masukan Terbaru
              </h3>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                {items.length} Masukan
              </span>
            </div>

            {items.length > 0 ? (
              <div className="max-h-[340px] space-y-3 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 transition hover:border-[var(--accent-gold)]/50"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-1 bg-[var(--accent-gold)]"
                    />
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)]/15 text-xs font-bold text-[var(--accent-primary)]">
                          {item.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {item.name}
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {new Date(item.created_at).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.message}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-10 text-center text-sm text-[var(--text-muted)]">
                Belum ada kritik &amp; saran. Jadilah jamaah pertama yang memberikan masukan.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
