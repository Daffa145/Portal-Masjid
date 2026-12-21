import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";
import { resolveLogoWithFallback } from "@/lib/logos/resolve";
import { buildThemeCssVariables } from "@/lib/theme/colors";
import { getThemeColors } from "@/lib/theme/server";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const [settings, logos] = await Promise.all([getSiteSettings(), getAllSiteLogos()]);
  const favicon = resolveLogoWithFallback(logos, "favicon", "light");
  const appIcon = resolveLogoWithFallback(logos, "app_icon", "light");
  const ogImage = resolveLogoWithFallback(logos, "og_image", "light");

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: settings.mosque_name,
      template: `%s | ${settings.mosque_name}`,
    },
    description: settings.tagline,
    icons: {
      icon: favicon?.public_url ? [{ url: favicon.public_url }] : undefined,
      apple: appIcon?.public_url ? [{ url: appIcon.public_url }] : undefined,
    },
    openGraph: {
      title: settings.mosque_name,
      description: settings.tagline,
      siteName: settings.mosque_name,
      locale: "id_ID",
      type: "website",
      images: ogImage?.public_url
        ? [{ url: ogImage.public_url, width: 1200, height: 630, alt: settings.mosque_name }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: settings.mosque_name,
      description: settings.tagline,
      images: ogImage?.public_url ? [ogImage.public_url] : undefined,
    },
  };
}

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('portal-masjid-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = stored === 'dark' || ((!stored || stored === 'system') && prefersDark);
    if (isDark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const themeColors = await getThemeColors();
  const customThemeCss = buildThemeCssVariables(themeColors);

  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <style id="custom-theme-vars" dangerouslySetInnerHTML={{ __html: customThemeCss }} />
      </head>
      <body className={jakarta.className}>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
