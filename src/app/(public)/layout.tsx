import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";
import { VisitorTracker } from "@/components/public/visitor-tracker";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const [settings, logos, navRes] = await Promise.all([
    getSiteSettings(),
    getAllSiteLogos(),
    supabase
      .from("site_nav_items")
      .select("key, label, href")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  const navItems = (navRes.data ?? []) as Array<{ key?: string; label: string; href: string }>;

  return (
    <div className="flex min-h-screen flex-col">
      <VisitorTracker />
      <PublicHeader mosqueName={settings.mosque_name} logos={logos} navItems={navItems} />
      <main className="flex-1">{children}</main>
      <PublicFooter settings={settings} logos={logos} />
    </div>
  );
}
