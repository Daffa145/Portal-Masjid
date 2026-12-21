import { BookOpen, Users } from "lucide-react";
import { requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export default async function PublicProfilePage() {
  await requirePublicNavActive("profil");
  const supabase = await createClient();
  const [pageRes, boardRes] = await Promise.all([
    supabase.from("pages").select("title, content").eq("slug", "profil").single(),
    supabase
      .from("board_members")
      .select("id, name, position")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  const page = pageRes.data;
  const board = boardRes.data ?? [];

  return (
    <div>
      {/* Header Banner */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] dark:bg-gradient-to-b dark:from-[#0b1f1a] dark:via-[#0e2922] dark:to-[#0b1412] dark:text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14] dark:opacity-[0.07]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23b47b2b' stroke-width='1'%3E%3Cpath d='M30 0l8.7 21.3L60 30l-21.3 8.7L30 60l-8.7-21.3L0 30l21.3-8.7z'/%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div className="relative mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-16">
          <span className="inline-block rounded-full border border-[var(--accent-gold)]/30 bg-[var(--accent-gold-soft)] px-4 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--accent-gold)]">
            Tentang Masjid
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] dark:text-white sm:text-4xl">
            {page?.title ?? "Profil & Sejarah Masjid"}
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-14 px-4 py-12 sm:px-6 sm:py-16">
        {/* Profil & Sejarah */}
        <section className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xs sm:p-8">
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1 bg-[var(--accent-gold)]"
          />
          <div className="mb-4 flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
              <BookOpen className="h-4 w-4" />
            </span>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">Sejarah &amp; Visi</h2>
          </div>
          <p className="whitespace-pre-line text-base leading-relaxed text-[var(--text-primary)]/90">
            {page?.content ?? ""}
          </p>
        </section>

        {/* Struktur Pengurus */}
        <section className="space-y-6">
          <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                Struktur Pengurus
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Jajaran takmir dan pengurus aktif masjid
              </p>
            </div>
          </div>

          {board.length > 0 ? (
            <div className="space-y-0">
              {/* Level 1: Ketua / Pimpinan Utama */}
              <div className="flex flex-col items-center">
                <div className="flex w-full items-center gap-3.5 rounded-2xl border-2 border-[var(--accent-gold)]/70 bg-[var(--bg-card)] p-4 text-left shadow-sm md:max-w-xs md:flex-col md:p-5 md:text-center">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-base font-bold text-[var(--accent-primary-foreground)] md:mx-auto md:h-12 md:w-12">
                    {board[0].name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-[var(--text-primary)] md:mt-3">
                      {board[0].name}
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-[var(--accent-gold)]">
                      {board[0].position}
                    </div>
                  </div>
                </div>

                {board.length > 1 && (
                  <div aria-hidden="true" className="h-5 w-px bg-[var(--border-strong)] md:h-8" />
                )}
              </div>

              {/* Level 2: Wakil, Sekretaris, Bendahara (urutan 2-4) */}
              {board.length > 1 && (
                <div className="flex flex-col items-center">
                  <div className="relative w-full max-w-4xl">
                    <div
                      aria-hidden="true"
                      className="mx-auto hidden h-px w-2/3 bg-[var(--border-strong)] md:block"
                    />
                    <div className="grid gap-3 pt-0 sm:grid-cols-2 md:grid-cols-3 md:gap-4 md:pt-4">
                      {board.slice(1, 4).map((m) => (
                        <div key={m.id} className="flex flex-col items-center">
                          <div className="flex w-full items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 text-left shadow-xs transition-all hover:border-[var(--accent-primary)]/50 md:block md:p-4 md:text-center">
                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)]/15 text-sm font-bold text-[var(--accent-primary)] md:mx-auto">
                              {m.name.slice(0, 1).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[var(--text-primary)] md:mt-2.5">
                                {m.name}
                              </div>
                              <div className="mt-0.5 text-xs font-medium text-[var(--accent-gold)]">
                                {m.position}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {board.length > 4 && (
                    <div aria-hidden="true" className="h-5 w-px bg-[var(--border-strong)] md:h-8" />
                  )}
                </div>
              )}

              {/* Level 3: Koordinator Bidang (urutan 5 ke atas) */}
              {board.length > 4 && (
                <div className="mx-auto w-full max-w-5xl">
                  <div
                    aria-hidden="true"
                    className="mx-auto mb-4 hidden h-px w-3/4 bg-[var(--border-strong)] md:block"
                  />
                  <div className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
                    {board.slice(4).map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 text-left shadow-xs transition-all hover:border-[var(--accent-gold)]/60 md:block md:p-4 md:text-center"
                      >
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-secondary)] text-xs font-bold text-[var(--accent-primary)] md:mx-auto">
                          {m.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[var(--text-primary)] md:mt-2">
                            {m.name}
                          </div>
                          <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                            {m.position}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-8 text-center text-sm text-[var(--text-muted)]">
              Data pengurus belum ditambahkan.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
