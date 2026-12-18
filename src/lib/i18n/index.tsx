"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Locale } from "../types";
import { dictionaries } from "./dicts";
import { DEFAULT_LOCALE, htmlLangFor, isLocale } from "./languages";

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** Terjemahkan kunci. Fallback: locale aktif -> English -> kunci apa adanya. */
  t: (key: string) => string;
};

const STORAGE_KEY = "ccs.locale";

const I18nContext = createContext<I18nContextValue | null>(null);

function detectLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // localStorage bisa diblokir (mode privat); abaikan.
  }
  // Default English; pengguna dapat mengganti lewat dropdown bahasa.
  return DEFAULT_LOCALE;
}

type Props = { children: ReactNode };

export function I18nProvider({ children }: Props) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale);

  useEffect(() => {
    document.documentElement.lang = htmlLangFor(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Abaikan kegagalan penyimpanan.
    }
  }, []);

  const t = useCallback(
    (key: string) => {
      const value = dictionaries[locale][key] ?? dictionaries.en[key];
      if (value === undefined) {
        if (process.env.NODE_ENV !== "production") {
          console.warn(`[i18n] Kunci terjemahan tidak ditemukan: "${key}"`);
        }
        return key;
      }
      return value;
    },
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n harus dipakai di dalam <I18nProvider>.");
  return ctx;
}
