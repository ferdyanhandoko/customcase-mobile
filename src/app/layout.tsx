import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: "Custom Case Studio — Desain Casing HP 3D",
  description:
    "Rancang casing HP-mu sendiri: lukis langsung di model 3D, tambahkan gambar dan teks, pilih model HP dan bahan casing, lalu unduh hasilnya.",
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
