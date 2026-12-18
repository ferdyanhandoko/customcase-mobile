"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useToast } from "@/lib/toast";
import type { Locale, ThemeMode } from "@/lib/types";
import {
  CameraIcon,
  CaseIcon,
  DownloadIcon,
  HelpIcon,
  ImageIcon,
  LayersIcon,
  MenuIcon,
  MonitorIcon,
  MoonIcon,
  RedoIcon,
  SettingsIcon,
  SunIcon,
  UndoIcon,
} from "./icons";
import { IconButton } from "./ui";

/** Siklus tema: system -> light -> dark -> system. */
const THEME_CYCLE: ThemeMode[] = ["system", "light", "dark"];

type TopBarProps = {
  /** Status drawer kiri tablet (untuk label & ikon toggle). */
  leftDrawerOpen: boolean;
  onToggleLeftDrawer: () => void;
  /** Status drawer kanan tablet (layer & warna). */
  rightDrawerOpen: boolean;
  onToggleRightDrawer: () => void;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
};

/**
 * Header studio: wordmark + aksi global (undo/redo, bahasa, tema,
 * bantuan, pengaturan, ekspor).
 */
export function TopBar({
  leftDrawerOpen,
  onToggleLeftDrawer,
  rightDrawerOpen,
  onToggleRightDrawer,
  onOpenHelp,
  onOpenSettings,
}: TopBarProps) {
  const { t, locale, setLocale } = useI18n();
  const { mode, setMode } = useTheme();
  const { canUndo, canRedo, undo, redo, exportImage, exportSnapshot } = useEditor();
  const { showToast } = useToast();

  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement | null>(null);

  // Tutup dropdown ekspor saat klik di luar atau menekan Esc.
  useEffect(() => {
    if (!exportOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!exportRef.current?.contains(event.target as Node)) setExportOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setExportOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [exportOpen]);

  const nextTheme = THEME_CYCLE[(THEME_CYCLE.indexOf(mode) + 1) % THEME_CYCLE.length];
  const ThemeGlyph = mode === "system" ? MonitorIcon : mode === "light" ? SunIcon : MoonIcon;

  function handleExportDesign() {
    setExportOpen(false);
    exportImage();
    showToast(t("shell.export.saved"), "success");
  }

  function handleExportRender() {
    setExportOpen(false);
    const url = exportSnapshot();
    if (!url) {
      showToast(t("shell.export.renderUnavailable"), "error");
      return;
    }
    const link = document.createElement("a");
    link.href = url;
    link.download = `case-render-${Date.now()}.png`;
    link.click();
    showToast(t("shell.export.saved"), "success");
  }

  const LOCALES: Locale[] = ["id", "en"];

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line px-3 sm:px-4">
      {/* Kiri: wordmark + toggle drawer tablet */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="hidden items-center gap-1 md:flex xl:hidden">
          <IconButton
            label={leftDrawerOpen ? t("shell.menu.close") : t("shell.menu.open")}
            onClick={onToggleLeftDrawer}
          >
            <MenuIcon className="h-4 w-4" />
          </IconButton>
          <IconButton
            label={
              rightDrawerOpen ? t("shell.panel.right.close") : t("shell.panel.right.open")
            }
            onClick={onToggleRightDrawer}
          >
            <LayersIcon className="h-4 w-4" />
          </IconButton>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-on-accent shadow-sm">
          <CaseIcon className="h-5 w-5" />
        </span>
        <span className="hidden min-w-0 leading-tight min-[420px]:block">
          <span className="block truncate text-sm font-semibold tracking-tight text-ink">
            {t("shell.title")}
          </span>
          <span className="hidden truncate text-[11px] text-ink-faint sm:block">
            {t("shell.subtitle")}
          </span>
        </span>
      </div>

      {/* Kanan: aksi global */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <IconButton label={t("shell.undo")} onClick={undo} disabled={!canUndo}>
          <UndoIcon className="h-4 w-4" />
        </IconButton>
        <IconButton label={t("shell.redo")} onClick={redo} disabled={!canRedo}>
          <RedoIcon className="h-4 w-4" />
        </IconButton>

        <div
          className="segmented mx-1"
          role="group"
          aria-label={t("shell.language")}
        >
          {LOCALES.map((item) => (
            <button
              key={item}
              type="button"
              className="segmented-item w-9"
              data-active={locale === item}
              aria-pressed={locale === item}
              onClick={() => setLocale(item)}
            >
              {item.toUpperCase()}
            </button>
          ))}
        </div>

        <IconButton
          label={t(`shell.theme.next.${nextTheme}`)}
          onClick={() => setMode(nextTheme)}
        >
          <ThemeGlyph className="h-4 w-4" />
        </IconButton>
        <IconButton label={t("shell.help.open")} onClick={onOpenHelp}>
          <HelpIcon className="h-4 w-4" />
        </IconButton>
        <IconButton label={t("shell.settings.open")} onClick={onOpenSettings}>
          <SettingsIcon className="h-4 w-4" />
        </IconButton>

        {/* Dropdown ekspor */}
        <div ref={exportRef} className="relative ml-0.5">
          <button
            type="button"
            onClick={() => setExportOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={exportOpen}
            className="btn-accent h-8 px-2.5 sm:px-3.5"
          >
            <DownloadIcon className="h-4 w-4" />
            <span className="hidden sm:inline">{t("shell.export")}</span>
          </button>
          <AnimatePresence>
            {exportOpen && (
              <motion.div
                role="menu"
                className="panel-card absolute right-0 top-[calc(100%+8px)] z-50 w-52 overflow-hidden p-1"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.14 }}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportDesign}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-ink-soft transition hover:bg-accent-soft hover:text-ink"
                >
                  <ImageIcon className="h-4 w-4 shrink-0 text-accent" />
                  {t("shell.export.design")}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportRender}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-ink-soft transition hover:bg-accent-soft hover:text-ink"
                >
                  <CameraIcon className="h-4 w-4 shrink-0 text-accent" />
                  {t("shell.export.render")}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
