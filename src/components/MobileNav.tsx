"use client";

import { useI18n } from "@/lib/i18n";
import {
  EyeIcon,
  LayersIcon,
  PaletteIcon,
  SmartphoneIcon,
  StarIcon,
} from "./icons";

/** Tab yang tersedia di navigasi bawah mobile. */
export type MobileTabId = "casing" | "color" | "layers" | "sticker" | "view";

const TABS = [
  { id: "casing", labelKey: "shell.nav.casing", Icon: SmartphoneIcon },
  { id: "color", labelKey: "shell.nav.color", Icon: PaletteIcon },
  { id: "layers", labelKey: "shell.nav.layers", Icon: LayersIcon },
  { id: "sticker", labelKey: "shell.nav.sticker", Icon: StarIcon },
  { id: "view", labelKey: "shell.nav.view", Icon: EyeIcon },
] as const;

type MobileNavProps = {
  /** Tab yang sedang membuka sheet; null berarti semua tertutup. */
  active: MobileTabId | null;
  /** Dipanggil saat tab ditekan; kirim id yang sama untuk menutup. */
  onSelect: (tab: MobileTabId | null) => void;
};

/**
 * Bottom bar navigasi mobile (hanya <768px): lima tab yang membuka
 * bottom-sheet berisi panel yang sama dengan kolom desktop.
 */
export function MobileNav({ active, onSelect }: MobileNavProps) {
  const { t } = useI18n();

  return (
    <nav
      aria-label={t("shell.nav.label")}
      className="fixed inset-x-0 bottom-0 z-[70] border-t border-line bg-panel-strong pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-stretch">
        {TABS.map(({ id, labelKey, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(isActive ? null : id)}
              aria-expanded={isActive}
              aria-label={t(labelKey)}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition ${
                isActive ? "text-accent" : "text-ink-faint hover:text-ink"
              }`}
            >
              <Icon className="h-5 w-5" />
              {t(labelKey)}
              <span
                className={`h-0.5 w-4 rounded-full transition ${
                  isActive ? "bg-accent" : "bg-transparent"
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
