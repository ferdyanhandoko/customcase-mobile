"use client";

import { useEffect, useRef, useState } from "react";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { Panel } from "./ui";

/**
 * Panel proyek: simpan seluruh lukisan (cat + layer gambar/teks beserta
 * urutannya) ke file JSON, muat kembali, atau bersihkan coretan.
 */
export function ProjectPanel() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const { engine, clearPaint } = useEditor();

  const [confirmingClear, setConfirmingClear] = useState(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Bersihkan timer konfirmasi saat panel ditutup.
  useEffect(() => {
    const timer = confirmTimer.current;
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  function handleSave() {
    const data = engine.serializeProject();
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `case-project-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t("tools.project.saved"), "success");
  }

  function handleLoadFile(file: File) {
    const reader = new FileReader();
    reader.onload = async () => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(reader.result));
      } catch {
        showToast(t("tools.project.loadFail"), "error");
        return;
      }

      // Pesan error spesifik sebelum validasi penuh di engine.
      const version = (parsed as { version?: unknown } | null)?.version;
      if (typeof parsed !== "object" || parsed === null || (version !== 1 && version !== 2)) {
        showToast(t("tools.project.badVersion"), "error");
        return;
      }

      const ok = await engine.loadFromProject(parsed);
      if (ok) {
        showToast(t("tools.project.loaded"), "success");
      } else {
        showToast(t("tools.project.badFormat"), "error");
      }
    };
    reader.onerror = () => showToast(t("tools.project.loadFail"), "error");
    reader.readAsText(file);
  }

  function handleLoad() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = (event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) return;
      handleLoadFile(file);
    };
    input.click();
  }

  /** Bersihkan lukisan dengan konfirmasi dua langkah (3 detik). */
  function handleClear() {
    if (!confirmingClear) {
      setConfirmingClear(true);
      confirmTimer.current = setTimeout(() => setConfirmingClear(false), 3000);
      return;
    }
    if (confirmTimer.current) {
      clearTimeout(confirmTimer.current);
      confirmTimer.current = null;
    }
    setConfirmingClear(false);
    clearPaint();
    showToast(t("tools.project.cleared"), "success");
  }

  return (
    <Panel title={t("tools.project.title")} className="space-y-2">
      <button type="button" onClick={handleSave} className="btn-soft w-full">
        {t("tools.project.save")}
      </button>
      <button type="button" onClick={handleLoad} className="btn-soft w-full">
        {t("tools.project.load")}
      </button>
      <button
        type="button"
        onClick={handleClear}
        className={`inline-flex h-8 w-full items-center justify-center rounded-lg border px-3 text-[11px] font-medium transition ${
          confirmingClear
            ? "border-rose-500/40 bg-rose-500/15 text-ink"
            : "border-line bg-surface text-ink-soft hover:border-line-strong hover:bg-accent-soft hover:text-ink"
        }`}
      >
        {confirmingClear ? t("tools.project.confirmClear") : t("tools.project.clear")}
      </button>
    </Panel>
  );
}
