"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "@/lib/theme";
import { I18nProvider } from "@/lib/i18n";
import { SettingsProvider } from "@/lib/settings";
import { ToastProvider } from "@/lib/toast";
import { TutorialProvider } from "@/lib/tutorial";

/**
 * Komposisi provider aplikasi. Urutan penting: tema & bahasa paling luar
 * supaya semua panel bisa memakai useTheme/useI18n/useSettings/useToast/useTutorial.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <SettingsProvider>
          <ToastProvider>
            <TutorialProvider>{children}</TutorialProvider>
          </ToastProvider>
        </SettingsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
