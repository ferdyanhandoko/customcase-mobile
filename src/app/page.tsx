"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { dictionaries } from "@/lib/i18n/dicts";
import { DEFAULT_LOCALE, isLocale, type LanguageOption } from "@/lib/i18n/languages";

const Studio = dynamic(() => import("@/components/Studio").then((mod) => mod.Studio), {
  ssr: false,
  loading: () => <StudioLoader />,
});

/**
 * Loader tampil sebelum provider terpasang, jadi tidak bisa memakai
 * useI18n — bahasa dibaca langsung dari localStorage dengan default English.
 */
function loaderLocale(): LanguageOption["code"] {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  try {
    const stored = window.localStorage.getItem("ccs.locale");
    if (isLocale(stored)) return stored;
  } catch {
    // Abaikan.
  }
  return DEFAULT_LOCALE;
}

const subscribeLocale = () => () => {};

function StudioLoader() {
  // Use the server default for SSR and hydration so the first client render
  // matches the prerendered HTML; once hydrated, read the saved locale from
  // localStorage (useSyncExternalStore avoids a cascading-effect setState).
  const locale = useSyncExternalStore(
    subscribeLocale,
    loaderLocale,
    () => DEFAULT_LOCALE as LanguageOption["code"],
  );

  const t = (key: string) => dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-gradient-to-b from-studio-a to-studio-b">
      <Image
        src="/brand/logo-icon.png"
        alt=""
        width={56}
        height={56}
        priority
        className="h-14 w-14 drop-shadow-[0_4px_14px_rgba(0,0,0,0.28)]"
      />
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
