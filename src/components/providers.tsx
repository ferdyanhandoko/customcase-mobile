"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "@/lib/theme";
import { I18nProvider } from "@/lib/i18n";
import { SettingsProvider } from "@/lib/settings";
import { ToastProvider } from "@/lib/toast";

/**
 * Komposisi provider aplikasi. Urutan penting: tema & bahasa paling luar
 * supaya semua panel bisa memakai useTheme/useI18n/useSettings/useToast.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <SettingsProvider>
          <ToastProvider>{children}</ToastProvider>
        </SettingsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
