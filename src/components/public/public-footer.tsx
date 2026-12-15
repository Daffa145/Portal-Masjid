import { SiteLogo } from "@/components/logo/site-logo";
import { LocationMap } from "@/components/public/location-map";
import { SiteLogoRecord } from "@/lib/logos/resolve";
import { SiteSettingsData } from "@/lib/logos/server";

interface PublicFooterProps {
  settings: SiteSettingsData;
  logos: SiteLogoRecord[];
}

export function PublicFooter({ settings, logos }: PublicFooterProps) {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <SiteLogo slot="footer" logos={logos} mosqueName={settings.mosque_name} />
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {settings.tagline}
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <h3 className="font-semibold text-[var(--text-primary)]">Alamat &amp; Kontak</h3>
            <p className="text-[var(--text-secondary)]">{settings.address}</p>
            {settings.phone && (
              <p className="text-[var(--text-secondary)]">Telp: {settings.phone}</p>
            )}
            {settings.whatsapp && (
              <p className="text-[var(--text-secondary)]">WhatsApp: {settings.whatsapp}</p>
            )}
            {settings.email && (
              <p className="text-[var(--text-secondary)]">Email: {settings.email}</p>
            )}
          </div>

          <div className="space-y-2 text-sm">
            <h3 className="font-semibold text-[var(--text-primary)]">Tautan Sosial</h3>
            <ul className="space-y-2 text-[var(--text-secondary)]">
              {settings.social_links?.instagram && (
                <li>
                  <a
                    href={settings.social_links.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 hover:text-[var(--accent-primary)]"
                  >
                    <svg className="h-4 w-4 text-[var(--accent-gold)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                    <span>Instagram</span>
                  </a>
                </li>
              )}
              {settings.social_links?.youtube && (
                <li>
                  <a
                    href={settings.social_links.youtube}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 hover:text-[var(--accent-primary)]"
                  >
                    <svg className="h-4 w-4 text-[var(--accent-gold)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                      <path d="m10 15 5-3-5-3v6Z" />
                    </svg>
                    <span>YouTube</span>
                  </a>
                </li>
              )}
              {settings.social_links?.facebook && (
                <li>
                  <a
                    href={settings.social_links.facebook}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 hover:text-[var(--accent-primary)]"
                  >
                    <svg className="h-4 w-4 text-[var(--accent-gold)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                    </svg>
                    <span>Facebook</span>
                  </a>
                </li>
              )}
              {!settings.social_links?.instagram &&
                !settings.social_links?.youtube &&
                !settings.social_links?.facebook && (
                  <li className="text-[var(--text-muted)]">Belum ada tautan sosial</li>
                )}
            </ul>
          </div>

          <div className="space-y-2 text-sm">
            <h3 className="font-semibold text-[var(--text-primary)]">Lokasi Masjid</h3>
            {typeof settings.latitude === "number" && typeof settings.longitude === "number" ? (
              <LocationMap
                latitude={settings.latitude}
                longitude={settings.longitude}
                mosqueName={settings.mosque_name}
              />
            ) : (
              <p className="text-[var(--text-muted)]">Koordinat lokasi belum diatur.</p>
            )}
          </div>
        </div>

        <div className="mt-10 border-t border-[var(--border-subtle)] pt-6 text-center text-xs text-[var(--text-muted)]">
          &copy; {new Date().getFullYear()} {settings.mosque_name}. Seluruh hak cipta dilindungi.
        </div>
      </div>
    </footer>
  );
}
