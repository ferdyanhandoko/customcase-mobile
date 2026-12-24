"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { computeCaseSpec } from "@/lib/case-spec";
import { useEditor } from "@/lib/editor-context";
import {
  compositePngBackground,
  designExportSize,
  downloadDataUrl,
  embedPngDpi,
  MAX_EXPORT_DIMENSION,
  renderScaleFits,
  type DesignPresetId,
  type ExportBackground,
  type ExportBackgroundMode,
} from "@/lib/export";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { useTutorial } from "@/lib/tutorial";
import { CameraIcon, ImageIcon } from "./icons";
import { Modal } from "./ui";

type ExportTab = "design" | "render";
type DesignScale = 1 | 2;
type RenderScale = 1 | 2 | 4;

const DESIGN_PRESETS: DesignPresetId[] = ["standard", "print300", "print600"];
const DESIGN_SCALES: DesignScale[] = [1, 2];
const RENDER_SCALES: RenderScale[] = [1, 2, 4];

function formatMm(value: number): string {
  return (Math.round(value * 10) / 10).toFixed(1);
}

/**
 * Export dialog: flat design PNG (scale, transparent/color background, and
 * print-ready presets with physical DPI metadata) plus high-resolution 3D
 * viewport renders.
 */
export function ExportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const { showTip } = useTutorial();
  const { engine, phoneModelId, variant, variantData, phoneModel, viewportSize, exportSnapshot } =
    useEditor();

  const [tab, setTab] = useState<ExportTab>("design");
  const [preset, setPreset] = useState<DesignPresetId>("standard");
  const [designScale, setDesignScale] = useState<DesignScale>(1);
  const [designBgMode, setDesignBgMode] = useState<ExportBackgroundMode>("transparent");
  const [designBgColor, setDesignBgColor] = useState("#ffffff");
  const [renderScale, setRenderScale] = useState<RenderScale>(2);
  const [renderBgMode, setRenderBgMode] = useState<ExportBackgroundMode>("transparent");
  const [renderBgColor, setRenderBgColor] = useState("#ffffff");
  const [busy, setBusy] = useState<"design" | "render" | null>(null);
  const openedRef = useRef(false);

  // Show the export tip only after the modal closes so the spotlight never
  // renders above the open export dialog. Skipped on the initial closed mount.
  useEffect(() => {
    if (open) {
      openedRef.current = true;
      return;
    }
    if (openedRef.current) {
      openedRef.current = false;
      showTip("export");
    }
  }, [open, showTip]);

  const panel = useMemo(
    () => computeCaseSpec(phoneModel, variantData).panel,
    [phoneModel, variantData],
  );

  const designSize = useMemo(
    () => designExportSize(preset, designScale, { width: panel.width, height: panel.height }),
    [preset, designScale, panel.height, panel.width],
  );

  const maxViewportDim = viewportSize ? Math.max(viewportSize.width, viewportSize.height) : 0;
  const effectiveRenderScale =
    viewportSize && maxViewportDim > 0
      ? Math.max(1, Math.min(renderScale, MAX_EXPORT_DIMENSION / maxViewportDim))
      : renderScale;
  const renderSize = viewportSize
    ? {
        width: Math.max(1, Math.round(viewportSize.width * effectiveRenderScale)),
        height: Math.max(1, Math.round(viewportSize.height * effectiveRenderScale)),
      }
    : null;

  function backgroundFor(mode: ExportBackgroundMode, color: string): ExportBackground {
    return mode === "color" ? { mode: "color", color } : { mode: "transparent", color };
  }

  function handlePresetChange(next: DesignPresetId) {
    const previous = preset;
    setPreset(next);
    // Only default print presets to a solid white background when coming from
    // the standard preset; switching between print presets must preserve the
    // user's chosen background mode/color.
    if (previous === "standard" && next !== "standard" && designBgMode === "transparent") {
      setDesignBgMode("color");
      setDesignBgColor("#ffffff");
    }
  }

  async function handleExportDesign() {
    if (busy) return;
    setBusy("design");
    try {
      const background = designBgMode === "color" ? designBgColor : null;
      let dataUrl = engine.exportDataUrl({
        width: designSize.width,
        height: designSize.height,
        background,
      });
      if (!dataUrl) throw new Error("Design export produced no image.");
      if (designSize.dpi) dataUrl = embedPngDpi(dataUrl, designSize.dpi);
      const dpiSuffix = designSize.dpi ? `-${designSize.dpi}dpi` : "";
      downloadDataUrl(
        dataUrl,
        `case-design-${phoneModelId}-${variant}-${designSize.width}x${designSize.height}${dpiSuffix}.png`,
      );
      showToast(t("shell.export.saved"), "success");
      onClose();
    } catch {
      showToast(t("shell.export.failed"), "error");
    } finally {
      setBusy(null);
    }
  }

  async function handleExportRender() {
    if (busy) return;
    if (!viewportSize || !renderSize) {
      showToast(t("shell.export.renderUnavailable"), "error");
      return;
    }
    setBusy("render");
    try {
      const raw = exportSnapshot({ scale: renderScale });
      if (!raw) {
        showToast(t("shell.export.renderUnavailable"), "error");
        return;
      }
      const background = backgroundFor(renderBgMode, renderBgColor);
      const dataUrl =
        background.mode === "color" ? await compositePngBackground(raw, background) : raw;
      downloadDataUrl(dataUrl, `case-render-${renderSize.width}x${renderSize.height}.png`);
      showToast(t("shell.export.saved"), "success");
      onClose();
    } catch {
      showToast(t("shell.export.failed"), "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("shell.export")}
      size="md"
      closeLabel={t("shell.common.close")}
    >
      <div className="space-y-4">
        {/* Output type tabs */}
        <div className="segmented" role="tablist" aria-label={t("shell.export")}>
          {(["design", "render"] as const).map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              data-active={tab === item}
              className="segmented-item"
              onClick={() => setTab(item)}
            >
              {t(item === "design" ? "shell.export.design" : "shell.export.render")}
            </button>
          ))}
        </div>

        {tab === "design" ? (
          <div className="space-y-3.5">
            <p className="text-[11px] leading-relaxed text-ink-faint">
              {t("shell.export.designHint")}
            </p>

            <div>
              <span className="text-label mb-1.5 block">{t("shell.export.preset")}</span>
              <div className="segmented">
                {DESIGN_PRESETS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="segmented-item"
                    data-active={preset === item}
                    aria-pressed={preset === item}
                    onClick={() => handlePresetChange(item)}
                  >
                    {t(`shell.export.preset.${item}`)}
                  </button>
                ))}
              </div>
            </div>

            {preset === "standard" ? (
              <div>
                <span className="text-label mb-1.5 block">{t("shell.export.scale")}</span>
                <div className="segmented">
                  {DESIGN_SCALES.map((value) => (
                    <button
                      key={value}
                      type="button"
                      className="segmented-item"
                      data-active={designScale === value}
                      aria-pressed={designScale === value}
                      onClick={() => setDesignScale(value)}
                    >
                      {value}×
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <span className="text-label mb-1.5 block">{t("shell.export.background")}</span>
              <div className="flex items-center gap-2">
                <div className="segmented flex-1">
                  <button
                    type="button"
                    className="segmented-item"
                    data-active={designBgMode === "transparent"}
                    aria-pressed={designBgMode === "transparent"}
                    onClick={() => setDesignBgMode("transparent")}
                  >
                    {t("shell.export.background.transparent")}
                  </button>
                  <button
                    type="button"
                    className="segmented-item"
                    data-active={designBgMode === "color"}
                    aria-pressed={designBgMode === "color"}
                    onClick={() => setDesignBgMode("color")}
                  >
                    {t("shell.export.background.color")}
                  </button>
                </div>
                {designBgMode === "color" ? (
                  <input
                    type="color"
                    value={designBgColor}
                    onChange={(event) => setDesignBgColor(event.target.value)}
                    aria-label={t("shell.export.background.pick")}
                    title={t("shell.export.background.pick")}
                    className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-line bg-surface p-0.5"
                  />
                ) : null}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface px-3 py-2.5">
              <span className="text-label block">{t("shell.export.output")}</span>
              <p className="mt-1 font-mono text-xs font-semibold text-ink tabular-nums">
                {designSize.width} × {designSize.height} px
              </p>
              {designSize.dpi ? (
                <p className="mt-0.5 text-[11px] text-ink-faint tabular-nums">
                  {formatMm(designSize.panelWidthMm)} × {formatMm(designSize.panelHeightMm)} mm ·{" "}
                  {designSize.dpi} DPI
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleExportDesign}
              disabled={busy !== null}
              aria-busy={busy === "design"}
              className="btn-accent h-9 w-full disabled:pointer-events-none disabled:opacity-60"
            >
              <ImageIcon className="h-4 w-4" />
              {t("shell.export.downloadDesign")}
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            <p className="text-[11px] leading-relaxed text-ink-faint">
              {t("shell.export.renderHint")}
            </p>

            <div>
              <span className="text-label mb-1.5 block">{t("shell.export.resolution")}</span>
              <div className="segmented">
                {RENDER_SCALES.map((value) => {
                  const fits = renderScaleFits(viewportSize, value);
                  return (
                    <button
                      key={value}
                      type="button"
                      className="segmented-item disabled:pointer-events-none disabled:opacity-40"
                      data-active={renderScale === value}
                      aria-pressed={renderScale === value}
                      disabled={!fits}
                      onClick={() => setRenderScale(value)}
                    >
                      {value}×
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="text-label mb-1.5 block">{t("shell.export.background")}</span>
              <div className="flex items-center gap-2">
                <div className="segmented flex-1">
                  <button
                    type="button"
                    className="segmented-item"
                    data-active={renderBgMode === "transparent"}
                    aria-pressed={renderBgMode === "transparent"}
                    onClick={() => setRenderBgMode("transparent")}
                  >
                    {t("shell.export.background.transparent")}
                  </button>
                  <button
                    type="button"
                    className="segmented-item"
                    data-active={renderBgMode === "color"}
                    aria-pressed={renderBgMode === "color"}
                    onClick={() => setRenderBgMode("color")}
                  >
                    {t("shell.export.background.color")}
                  </button>
                </div>
                {renderBgMode === "color" ? (
                  <input
                    type="color"
                    value={renderBgColor}
                    onChange={(event) => setRenderBgColor(event.target.value)}
                    aria-label={t("shell.export.background.pick")}
                    title={t("shell.export.background.pick")}
                    className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-line bg-surface p-0.5"
                  />
                ) : null}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface px-3 py-2.5">
              <span className="text-label block">{t("shell.export.output")}</span>
              <p className="mt-1 font-mono text-xs font-semibold text-ink tabular-nums">
                {renderSize ? `${renderSize.width} × ${renderSize.height} px` : "—"}
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportRender}
              disabled={busy !== null || !viewportSize}
              aria-busy={busy === "render"}
              className="btn-accent h-9 w-full disabled:pointer-events-none disabled:opacity-60"
            >
              <CameraIcon className="h-4 w-4" />
              {t("shell.export.downloadRender")}
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
