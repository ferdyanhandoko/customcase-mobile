"use client";

import { useEditor } from "@/lib/editor-context";
import { useSettings } from "@/lib/settings";
import { useI18n } from "@/lib/i18n";
import { VIEW } from "@/lib/constants";
import { clamp } from "@/lib/id";
import { IconButton, Toggle } from "./ui";
import { RotateCcwIcon, ZoomInIcon } from "./icons";

/**
 * Kontrol tampilan viewport: zoom (slider + tombol), reset kamera,
 * putar otomatis, kunci rotasi, dan grid lantai.
 * Dipakai di kolom kanan desktop, drawer tablet, dan sheet mobile.
 */
export function ViewControls() {
  const { t } = useI18n();
  const { viewState, zoom, setZoom, rotationLocked, toggleRotationLock, showGrid, toggleGrid } =
    useEditor();
  const { settings, setAutoRotate } = useSettings();

  // Tampilkan zoom sebagai persentase: radius minimum = 100%.
  const zoomPercent = Math.round(
    clamp(((VIEW.maxRadius - zoom) / (VIEW.maxRadius - VIEW.minRadius)) * 100, 0, 100),
  );

  return (
    <div className="space-y-3">
      {/* Zoom */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-label">{t("scene.controls.zoom")}</span>
          <span className="font-mono text-[11px] text-ink-faint tabular-nums">{zoomPercent}%</span>
        </div>
        <div className="flex items-center gap-2">
          <IconButton
            label={t("scene.controls.zoomOut")}
            onClick={() => setZoom(zoom * VIEW.zoomStep)}
          >
            {/* Ikon zoom-out belum ada di icons.tsx (turun dari ZoomInIcon). */}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="h-4 w-4"
            >
              <circle cx="11" cy="11" r="7.5" />
              <path d="M21 21l-4.4-4.4" />
              <path d="M8 11h6" />
            </svg>
          </IconButton>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={zoomPercent}
            onChange={(event) => {
              const percent = clamp(Number(event.target.value), 0, 100);
              setZoom(VIEW.maxRadius - (percent / 100) * (VIEW.maxRadius - VIEW.minRadius));
            }}
            className="range-accent flex-1"
            aria-label={t("scene.controls.zoom")}
          />
          <IconButton
            label={t("scene.controls.zoomIn")}
            onClick={() => setZoom(zoom / VIEW.zoomStep)}
          >
            <ZoomInIcon className="h-4 w-4" />
          </IconButton>
        </div>
      </div>

      {/* Reset kamera ke sudut pandang awal; radius listener mengikuti targetRadius. */}
      <button
        type="button"
        onClick={() => viewState.reset()}
        className="btn-soft w-full"
        aria-label={t("scene.controls.reset")}
      >
        <RotateCcwIcon className="h-3.5 w-3.5" />
        {t("scene.controls.reset")}
      </button>

      {/* Saklar tampilan */}
      <div className="space-y-0.5">
        <Toggle
          label={t("scene.controls.autorotate")}
          checked={settings.autoRotate}
          onChange={setAutoRotate}
        />
        <Toggle
          label={t("scene.controls.lock")}
          checked={rotationLocked}
          onChange={toggleRotationLock}
        />
        <Toggle label={t("scene.controls.grid")} checked={showGrid} onChange={toggleGrid} />
      </div>
    </div>
  );
}
