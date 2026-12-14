import { SiteLogo } from "@/components/logo/site-logo";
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
        <div className="grid gap-8 md:grid-cols-3">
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
            <ul className="space-y-1.5 text-[var(--text-secondary)]">
              {settings.social_links?.instagram && (
                <li>
                  <a
                    href={settings.social_links.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--accent-primary)]"
                  >
                    Instagram
                  </a>
                </li>
              )}
              {settings.social_links?.youtube && (
                <li>
                  <a
                    href={settings.social_links.youtube}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--accent-primary)]"
                  >
                    YouTube
                  </a>
                </li>
              )}
              {settings.social_links?.facebook && (
                <li>
                  <a
                    href={settings.social_links.facebook}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--accent-primary)]"
                  >
                    Facebook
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
        </div>

        <div className="mt-10 border-t border-[var(--border-subtle)] pt-6 text-center text-xs text-[var(--text-muted)]">
          &copy; {new Date().getFullYear()} {settings.mosque_name}. Seluruh hak cipta dilindungi.
        </div>
      </div>
    </footer>
  );
}
