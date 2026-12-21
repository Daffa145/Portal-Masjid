import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const publicRoutes = [
    "",
    "/kegiatan",
    "/berita",
    "/jadwal-jumat",
    "/galeri",
    "/laporan-keuangan",
    "/profil",
    "/doa",
  ];

  return publicRoutes.map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: route === "" || route === "/berita" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : 0.8,
  }));
}
