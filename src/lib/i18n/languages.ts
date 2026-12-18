import type { Locale } from "../types";

export type LanguageOption = {
  code: Locale;
  /** Nama bahasa dalam bahasa aslinya. */
  label: string;
  /** Nama bahasa dalam bahasa Inggris. */
  english: string;
  /** Nilai atribut lang HTML. */
  htmlLang: string;
};

/** Daftar bahasa yang didukung, default English di urutan pertama. */
export const LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", english: "English", htmlLang: "en" },
  { code: "id", label: "Bahasa Indonesia", english: "Indonesian", htmlLang: "id" },
  { code: "zh", label: "中文（简体）", english: "Chinese (Simplified)", htmlLang: "zh-CN" },
  { code: "ja", label: "日本語", english: "Japanese", htmlLang: "ja" },
  { code: "ko", label: "한국어", english: "Korean", htmlLang: "ko" },
  { code: "es", label: "Español", english: "Spanish", htmlLang: "es" },
  { code: "fr", label: "Français", english: "French", htmlLang: "fr" },
  { code: "de", label: "Deutsch", english: "German", htmlLang: "de" },
  { code: "pt", label: "Português", english: "Portuguese", htmlLang: "pt" },
  { code: "ru", label: "Русский", english: "Russian", htmlLang: "ru" },
];

export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && LANGUAGES.some((item) => item.code === value);
}

export function htmlLangFor(locale: Locale): string {
  return LANGUAGES.find((item) => item.code === locale)?.htmlLang ?? "en";
}

export function languageLabel(locale: Locale): string {
  return LANGUAGES.find((item) => item.code === locale)?.label ?? "English";
}
