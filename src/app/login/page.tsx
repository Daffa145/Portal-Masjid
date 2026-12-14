import type { Metadata } from "next";
import { SiteLogo } from "@/components/logo/site-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { LoginForm } from "@/components/auth/login-form";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";

export const metadata: Metadata = {
  title: "Masuk Portal Pengurus",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  const [settings, logos] = await Promise.all([getSiteSettings(), getAllSiteLogos()]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-secondary)] px-4 py-12">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 shadow-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <SiteLogo slot="login" logos={logos} mosqueName={settings.mosque_name} />
          <h1 className="mt-5 text-xl font-bold text-[var(--text-primary)]">
            Portal Pengurus Masjid
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Masuk dengan akun pengurus yang terdaftar
          </p>
        </div>

        <LoginForm />
      </div>
    </div>
  );
}
