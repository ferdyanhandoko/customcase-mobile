import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Custom Case Studio — 3D Phone Case Designer",
  description:
    "Design your own phone case: paint directly on a 3D model, add images and text, choose phone models and case materials, then download the result.",
  applicationName: "Custom Case Studio",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0f" },
    { media: "(prefers-color-scheme: light)", color: "#ececf2" },
  ],
};

/**
 * Terapkan tema tersimpan sebelum React terhidrasi supaya tidak ada kilatan
 * tema yang salah. String konstan — tidak ada input pengguna di sini.
 */
const THEME_BOOTSTRAP = `(() => {
  try {
    const stored = localStorage.getItem("ccs.theme");
    const mode = stored === "light" || stored === "dark" || stored === "system" ? stored : "dark";
    const resolved =
      mode === "system"
        ? window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark"
        : mode;
    document.documentElement.classList.add(resolved);
    document.documentElement.style.colorScheme = resolved;
  } catch {
    document.documentElement.classList.add("dark");
    document.documentElement.style.colorScheme = "dark";
  }
})();`;

/**
 * Apply the HTML `lang` attribute from the saved locale before React hydrates,
 * so the initial server HTML does not stay on "en". Constant string only — the
 * locale map mirrors src/lib/i18n/languages.ts (no user input interpolated).
 */
const LOCALE_BOOTSTRAP = `(() => {
  try {
    const stored = localStorage.getItem("ccs.locale");
    const langs = {
      en: "en",
      id: "id",
      zh: "zh-CN",
      ja: "ja",
      ko: "ko",
      es: "es",
      fr: "fr",
      de: "de",
      pt: "pt",
      ru: "ru",
    };
    if (typeof stored === "string" && Object.prototype.hasOwnProperty.call(langs, stored)) {
      document.documentElement.lang = langs[stored];
    }
  } catch {
    // Keep the default "en" lang.
  }
})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <script dangerouslySetInnerHTML={{ __html: LOCALE_BOOTSTRAP }} />
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
