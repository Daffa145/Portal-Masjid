import type { MetadataRoute } from "next";
import { resolveLogoWithFallback } from "@/lib/logos/resolve";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const [settings, logos] = await Promise.all([getSiteSettings(), getAllSiteLogos()]);
  const appIcon = resolveLogoWithFallback(logos, "app_icon", "light");
  const favicon = resolveLogoWithFallback(logos, "favicon", "light");
  const iconUrl = appIcon?.public_url || favicon?.public_url;

  return {
    name: settings.mosque_name,
    short_name: settings.mosque_name.slice(0, 24),
    description: settings.tagline,
    start_url: "/",
    display: "standalone",
    background_color: "#0b1412",
    theme_color: "#065f46",
    lang: "id",
    icons: iconUrl
      ? [
          {
            src: iconUrl,
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: iconUrl,
            sizes: "512x512",
            type: "image/png",
          },
        ]
      : undefined,
  };
}
