"use client";

import dynamic from "next/dynamic";
import { dictionaries } from "@/lib/i18n/dicts";

const Studio = dynamic(() => import("@/components/Studio").then((mod) => mod.Studio), {
  ssr: false,
  loading: () => <StudioLoader />,
});

/**
 * Loader tampil sebelum provider terpasang, jadi tidak bisa memakai
 * useI18n — bahasa dideteksi langsung dengan heuristik yang sama
 * dengan I18nProvider.
 */
function loaderLocale(): "id" | "en" {
  if (typeof navigator === "undefined") return "id";
  return navigator.language.toLowerCase().startsWith("id") ? "id" : "en";
}

function StudioLoader() {
  const locale = loaderLocale();
  const t = (key: string) => dictionaries[locale][key] ?? dictionaries.id[key] ?? key;
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-gradient-to-b from-studio-a to-studio-b">
      <div
        className="h-10 w-10 animate-spin rounded-full border-2 border-line-strong border-t-accent"
        aria-hidden="true"
      />
      <p className="text-label">{t("shell.loading")}</p>
    </div>
  );
}

export default function Page() {
  return <Studio />;
}
