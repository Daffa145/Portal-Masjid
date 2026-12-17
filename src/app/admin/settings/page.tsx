import { adminPath, loginPath } from "@/lib/paths";
import Link from "next/link";
import { redirect } from "next/navigation";
import AdminAnnouncementsPage from "@/app/admin/announcements/page";
import AdminEventsPage from "@/app/admin/events/page";
import AdminGalleryPage from "@/app/admin/gallery/page";
import AdminPostsPage from "@/app/admin/posts/page";
import AdminProfileAndBoardPage from "@/app/admin/profile/page";
import { LogoSlotCard } from "@/components/admin/logo-slot-card";
import { SiteSettingsForm } from "@/components/admin/site-settings-form";
import { ThemeColorsForm } from "@/components/admin/theme-colors-form";
import { getThemeColorHistory, getThemeColors } from "@/lib/theme/server";
import { PERMISSIONS, getUserPermissions } from "@/lib/auth/permissions";
import { LOGO_SLOTS } from "@/lib/logos/registry";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

interface TabDef {
  key: string;
  label: string;
  allowed: boolean;
}

export default async function AdminSiteSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(loginPath());

  const permissions = await getUserPermissions(user.id);
  const canManageSettings = permissions.has(PERMISSIONS.SETTINGS_MANAGE);
  const canManageLogos = permissions.has(PERMISSIONS.LOGOS_MANAGE);
  const canManageTheme = permissions.has(PERMISSIONS.THEME_MANAGE);
  const canPosts = permissions.has(PERMISSIONS.POSTS_CREATE);
  const canAnnouncements = permissions.has(PERMISSIONS.ANNOUNCEMENTS_MANAGE);
  const canEvents = permissions.has(PERMISSIONS.EVENTS_MANAGE);
  const canGallery = permissions.has(PERMISSIONS.GALLERY_MANAGE);

  const tabs: TabDef[] = [
    { key: "identitas", label: "Identitas & Logo", allowed: canManageSettings || canManageLogos },
    { key: "berita", label: "Berita & Artikel", allowed: canPosts },
    { key: "pengumuman", label: "Pengumuman", allowed: canAnnouncements },
    { key: "kegiatan", label: "Kegiatan & Kajian", allowed: canEvents },
    { key: "galeri", label: "Galeri", allowed: canGallery },
    { key: "profil", label: "Profil & Pengurus", allowed: canManageSettings },
    { key: "tema", label: "Tema & Warna", allowed: canManageTheme },
  ].filter((t) => t.allowed);

  if (tabs.length === 0) {
    redirect(adminPath());
  }

  const { tab } = await searchParams;
  const activeTab = tabs.some((t) => t.key === tab) ? tab! : tabs[0].key;

  const [settings, logos] =
    activeTab === "identitas"
      ? await Promise.all([getSiteSettings(), getAllSiteLogos()])
      : [null, []];

  const [themeColors, themeHistory] =
    activeTab === "tema"
      ? await Promise.all([getThemeColors(), getThemeColorHistory()])
      : [null, []];

  const mainSlot = LOGO_SLOTS.find((s) => s.key === "header") ?? LOGO_SLOTS[0];
  const heroBgSlot = LOGO_SLOTS.find((s) => s.key === "hero_bg");
  const existingLogo = logos.find((l) => l.slot_key === mainSlot.key && l.variant === "light");
  const existingHeroBg = heroBgSlot
    ? logos.find((l) => l.slot_key === heroBgSlot.key && l.variant === "default")
    : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Pengaturan Situs</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Kelola identitas masjid, logo, serta seluruh konten halaman landing page.
        </p>
      </div>

      {/* Tab Navigasi */}
      <nav
        aria-label="Tab Pengaturan Situs"
        className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3"
      >
        {tabs.map((t) => {
          const isActive = t.key === activeTab;
          return (
            <Link
              key={t.key}
              href={adminPath(`/settings?tab=${t.key}`)}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                  : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

      {/* Konten Tab Aktif */}
      {activeTab === "identitas" && settings && (
        canManageSettings ? (
          <SiteSettingsForm
            initial={settings}
            logoCard={
              canManageLogos ? (
                <div className="space-y-6">
                  <LogoSlotCard slot={mainSlot} variant="light" existing={existingLogo} />
                  {heroBgSlot && (
                    <LogoSlotCard slot={heroBgSlot} variant="default" existing={existingHeroBg} />
                  )}
                </div>
              ) : undefined
            }
          />
        ) : (
          canManageLogos && (
            <div className="max-w-lg">
              <LogoSlotCard slot={mainSlot} variant="light" existing={existingLogo} />
            </div>
          )
        )
      )}

      {activeTab === "berita" && <AdminPostsPage searchParams={searchParams} embedded />}
      {activeTab === "pengumuman" && (
        <AdminAnnouncementsPage searchParams={searchParams} embedded />
      )}
      {activeTab === "kegiatan" && <AdminEventsPage searchParams={searchParams} embedded />}
      {activeTab === "galeri" && <AdminGalleryPage searchParams={searchParams} embedded />}
      {activeTab === "profil" && <AdminProfileAndBoardPage searchParams={searchParams} embedded />}
      {activeTab === "tema" && themeColors && (
        <ThemeColorsForm initial={themeColors} history={themeHistory} />
      )}
    </div>
  );
}
