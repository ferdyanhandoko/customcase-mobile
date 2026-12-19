"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { LANGUAGES } from "@/lib/i18n/languages";
import { useTheme } from "@/lib/theme";
import { useToast } from "@/lib/toast";
import { useTutorial } from "@/lib/tutorial";
import type { ThemeMode } from "@/lib/types";
import {
  CameraIcon,
  ChevronDownIcon,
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
  const { showTip } = useTutorial();

  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement | null>(null);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement | null>(null);

  const currentLang = LANGUAGES.find((item) => item.code === locale) ?? LANGUAGES[0];

  // Tampilkan tip ekspor sekali saat pengguna pertama kali membuka menu ekspor.
  useEffect(() => {
    if (exportOpen) showTip("export");
  }, [exportOpen, showTip]);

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

  // Tutup dropdown bahasa saat klik di luar atau menekan Esc.
  useEffect(() => {
    if (!langOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!langRef.current?.contains(event.target as Node)) setLangOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setLangOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [langOpen]);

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
            label={rightDrawerOpen ? t("shell.panel.right.close") : t("shell.panel.right.open")}
            onClick={onToggleRightDrawer}
          >
            <LayersIcon className="h-4 w-4" />
          </IconButton>
        </div>
        <Image
          src="/brand/logo-icon.png"
          alt=""
          width={40}
          height={40}
          priority
          className="h-10 w-10 shrink-0 drop-shadow-[0_2px_8px_rgba(0,0,0,0.22)]"
        />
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

        {/* Dropdown bahasa */}
        <div ref={langRef} className="relative">
          <button
            type="button"
            onClick={() => setLangOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={langOpen}
            aria-label={`${t("shell.language")}: ${currentLang.label}`}
            title={t("shell.language")}
            className="btn-soft h-8 gap-1 px-2"
          >
            <span className="text-[11px] font-semibold tracking-wide">{locale.toUpperCase()}</span>
            <ChevronDownIcon
              className={`h-3 w-3 transition-transform ${langOpen ? "rotate-180" : ""}`}
            />
          </button>
          <AnimatePresence>
            {langOpen && (
              <motion.div
                role="menu"
                aria-label={t("shell.language")}
                className="panel-card fixed inset-x-2 top-16 z-50 max-h-[min(70dvh,22rem)] overflow-y-auto p-1 sm:absolute sm:inset-x-auto sm:top-[calc(100%+8px)] sm:right-0 sm:w-56"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.14 }}
              >
                {LANGUAGES.map((lang) => {
                  const active = locale === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      aria-label={lang.label}
                      onClick={() => {
                        setLocale(lang.code);
                        setLangOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                        active
                          ? "bg-accent-soft font-semibold text-ink"
                          : "text-ink-soft hover:bg-accent-soft hover:text-ink"
                      }`}
                    >
                      <span className="min-w-0 truncate">{lang.label}</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="font-mono text-[10px] text-ink-faint uppercase">
                          {lang.code}
                        </span>
                        {active && (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                            className="h-3.5 w-3.5 text-accent"
                          >
                            <path d="M5 12.5l4.5 4.5L19 7" />
                          </svg>
                        )}
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <IconButton label={t(`shell.theme.next.${nextTheme}`)} onClick={() => setMode(nextTheme)}>
          <ThemeGlyph className="h-4 w-4" />
        </IconButton>
        <IconButton label={t("shell.help.open")} onClick={onOpenHelp}>
          <HelpIcon className="h-4 w-4" />
        </IconButton>
        <IconButton label={t("shell.settings.open")} onClick={onOpenSettings}>
          <SettingsIcon className="h-4 w-4" />
        </IconButton>

        {/* Dropdown ekspor */}
        <div ref={exportRef} data-tour="export-control" className="relative ml-0.5">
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
                className="panel-card absolute top-[calc(100%+8px)] right-0 z-50 w-52 overflow-hidden p-1"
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
