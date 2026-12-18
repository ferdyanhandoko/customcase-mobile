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

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** Terjemahkan kunci. Fallback: locale aktif -> "id" -> kunci apa adanya. */
  t: (key: string) => string;
};

const STORAGE_KEY = "ccs.locale";

const I18nContext = createContext<I18nContextValue | null>(null);

function detectLocale(): Locale {
  if (typeof window === "undefined") return "id";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "id" || stored === "en") return stored;
  } catch {
    // localStorage bisa diblokir (mode privat); abaikan.
  }
  return navigator.language.toLowerCase().startsWith("id") ? "id" : "en";
}

type Props = { children: ReactNode };

export function I18nProvider({ children }: Props) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale);

  useEffect(() => {
    document.documentElement.lang = locale === "id" ? "id" : "en";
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
      const dict = dictionaries[locale];
      const value = dict[key] ?? dictionaries.id[key];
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
