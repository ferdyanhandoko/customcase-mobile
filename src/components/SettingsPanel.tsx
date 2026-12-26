"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import packageJson from "../../package.json";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { isLocale, LANGUAGES } from "@/lib/i18n/languages";
import { useSettings } from "@/lib/settings";
import { useTheme } from "@/lib/theme";
import { useToast } from "@/lib/toast";
import { useTutorial } from "@/lib/tutorial";
import type { QualityLevel, ThemeMode } from "@/lib/types";
import { HelpIcon, RotateCcwIcon, TrashIcon } from "./icons";
import { Modal, Toggle } from "./ui";

const APP_VERSION: string = packageJson.version;

/** Red confirmation button while clear-painting is armed. */
const BTN_DANGER_ARMED =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 text-[11px] font-semibold text-rose-500 transition hover:bg-rose-500/20";

function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-label mb-1.5">{title}</h3>
      <div className="rounded-xl border border-line bg-surface px-3 py-1.5">{children}</div>
    </section>
  );
}

function SettingsRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <span className="text-xs text-ink-soft">{label}</span>
      {children}
    </div>
  );
}

/**
 * Modal pengaturan aplikasi: tampilan, viewport, data, dan info aplikasi.
 */
export function SettingsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, locale, setLocale } = useI18n();
  const { mode, setMode } = useTheme();
  const {
    settings,
    setQuality,
    setReduceMotion,
    setAutoRotate,
    setShowEnvironment,
    resetSettings,
  } = useSettings();
  const { clearPaint } = useEditor();
  const { showToast } = useToast();
  const { resetTutorial } = useTutorial();

  const [confirmingClear, setConfirmingClear] = useState(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Bersihkan timer konfirmasi saat komponen dibongkar.
  useEffect(() => {
    return () => {
      if (confirmTimer.current) clearTimeout(confirmTimer.current);
    };
  }, []);

  function handleClose() {
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    setConfirmingClear(false);
    onClose();
  }

  /**
   * Two-step confirm: first click arms, second click executes.
   * Intentionally calls `clearPaint()` only: erases the raster pixels of every
   * paint layer and leaves image/text layers and casing model/variant/color
   * untouched.
   */
  function handleClearDesign() {
    if (!confirmingClear) {
      setConfirmingClear(true);
      if (confirmTimer.current) clearTimeout(confirmTimer.current);
      confirmTimer.current = setTimeout(() => setConfirmingClear(false), 4000);
      return;
    }
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    setConfirmingClear(false);
    clearPaint();
    showToast(t("shell.settings.clearDone"), "success");
  }

  function handleResetSettings() {
    resetSettings();
    showToast(t("shell.settings.resetDone"), "success");
  }

  function handleReplayTutorial() {
    resetTutorial();
    handleClose();
  }

  const THEMES: ThemeMode[] = ["light", "dark", "system"];
  const QUALITIES: QualityLevel[] = ["low", "medium", "high"];

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={t("shell.settings.title")}
      size="md"
      closeLabel={t("shell.common.close")}
    >
      <div className="space-y-5">
        {/* Tampilan */}
        <SettingsSection title={t("shell.settings.section.display")}>
          <SettingsRow label={t("shell.settings.theme")}>
            <div className="segmented w-44 shrink-0">
              {THEMES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="segmented-item"
                  data-active={mode === item}
                  aria-pressed={mode === item}
                  onClick={() => setMode(item)}
                >
                  {t(`shell.theme.${item}`)}
                </button>
              ))}
            </div>
          </SettingsRow>
          <SettingsRow label={t("shell.language")}>
            <select
              value={locale}
              onChange={(event) => {
                if (isLocale(event.target.value)) setLocale(event.target.value);
              }}
              aria-label={t("shell.language")}
              className="h-8 w-48 max-w-full min-w-0 shrink cursor-pointer rounded-lg border border-line bg-panel-strong px-2.5 text-[11px] text-ink transition outline-none focus:border-accent"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </SettingsRow>
          <Toggle
            label={t("shell.settings.reduceMotion")}
            checked={settings.reduceMotion}
            onChange={setReduceMotion}
          />
        </SettingsSection>

        {/* Viewport */}
        <SettingsSection title={t("shell.settings.section.viewport")}>
          <SettingsRow label={t("shell.settings.quality")}>
            <div className="segmented w-52 shrink-0">
              {QUALITIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="segmented-item"
                  data-active={settings.quality === item}
                  aria-pressed={settings.quality === item}
                  onClick={() => setQuality(item)}
                >
                  {t(`shell.settings.quality.${item}`)}
                </button>
              ))}
            </div>
          </SettingsRow>
          <Toggle
            label={t("shell.settings.autoRotate")}
            checked={settings.autoRotate}
            onChange={setAutoRotate}
          />
          <Toggle
            label={t("shell.settings.environment")}
            checked={settings.showEnvironment}
            onChange={setShowEnvironment}
          />
        </SettingsSection>

        {/* Data */}
        <SettingsSection title={t("shell.settings.section.data")}>
          <div className="flex flex-col gap-2 py-1.5 sm:flex-row sm:flex-wrap sm:justify-end">
            <button
              type="button"
              onClick={handleClearDesign}
              className={confirmingClear ? BTN_DANGER_ARMED : "btn-soft"}
              aria-live="polite"
            >
              <TrashIcon className="h-4 w-4" />
              {confirmingClear
                ? t("shell.settings.clearDesignConfirm")
                : t("shell.settings.clearDesign")}
            </button>
            <button type="button" onClick={handleReplayTutorial} className="btn-soft">
              <HelpIcon className="h-4 w-4" />
              {t("shell.settings.replayTutorial")}
            </button>
            <button type="button" onClick={handleResetSettings} className="btn-soft">
              <RotateCcwIcon className="h-4 w-4" />
              {t("shell.settings.reset")}
            </button>
          </div>
        </SettingsSection>

        {/* Tentang */}
        <SettingsSection title={t("shell.settings.section.about")}>
          <div className="py-1.5">
            <p className="text-xs font-semibold text-ink">{t("shell.title")}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-faint">
              {t("shell.settings.aboutText")}
            </p>
            <p className="mt-2 font-mono text-[10px] text-ink-faint">
              {t("shell.settings.version")} {APP_VERSION}
            </p>
          </div>
        </SettingsSection>
      </div>
    </Modal>
  );
}
