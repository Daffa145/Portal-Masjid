import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, logos] = await Promise.all([getSiteSettings(), getAllSiteLogos()]);

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader mosqueName={settings.mosque_name} logos={logos} />
      <main className="flex-1">{children}</main>
      <PublicFooter settings={settings} logos={logos} />
    </div>
  );
}
