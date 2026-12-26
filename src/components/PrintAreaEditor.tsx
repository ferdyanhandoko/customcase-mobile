"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { CANVAS, LAYER_BOUNDS, TEXT_FONT_SIZE } from "@/lib/constants";
import { clamp } from "@/lib/id";
import { resizeCursorForCornerRotation } from "@/lib/layer-transform";
import { layerBoxPx } from "@/lib/text-metrics";
import type { Layer } from "@/lib/types";

type Corner = "tl" | "tr" | "bl" | "br";

const CORNER_CLASS: Record<Corner, string> = {
  tl: "-top-1.5 -left-1.5",
  tr: "-top-1.5 -right-1.5",
  bl: "-bottom-1.5 -left-1.5",
  br: "-right-1.5 -bottom-1.5",
};

type DragState = {
  mode: "move" | "scale" | "rotate";
  id: string;
  /** Active pointer that owns this gesture; other pointers must not hijack or end it. */
  pointerId: number;
  startX: number;
  startY: number;
  /** Pointer angle around the layer center at gesture start, in isotropic canvas pixel space (radians). */
  startAngle: number;
  /** Pointer distance from the layer center at gesture start, in isotropic canvas pixels. */
  startDistance: number;
  origin: { x: number; y: number; width: number; rotation: number; fontSize?: number };
  centerX: number;
  centerY: number;
  /** Nilai live terakhir; sumber commit saat pointerup (bebas race prioritas event). */
  last: { x: number; y: number; width: number; rotation: number; fontSize?: number };
};

/**
 * Convert a normalized print-area point (0..1) to isotropic canvas pixels.
 * The print area is 5:12, so horizontal and vertical normalized units differ
 * in physical length; angle and distance math must run in pixel space.
 */
function normToCanvasPx(point: { x: number; y: number }) {
  return { x: point.x * CANVAS.width, y: point.y * CANVAS.height };
}

/** Bandingkan nilai akhir drag dengan nilai awal; klik tanpa perubahan = no-op. */
function dragChanged(drag: DragState): boolean {
  const eps = 1e-6;
  const { origin, last } = drag;
  if (Math.abs(last.x - origin.x) > eps) return true;
  if (Math.abs(last.y - origin.y) > eps) return true;
  if (Math.abs(last.width - origin.width) > eps) return true;
  if (Math.abs(last.rotation - origin.rotation) > eps) return true;
  return (
    origin.fontSize !== undefined &&
    last.fontSize !== undefined &&
    Math.abs(last.fontSize - origin.fontSize) > eps
  );
}

/** Ikon toggle panduan cetak: bingkai putus-putus dengan garis tengah. */
function GuidesIcon({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 8V5.5A1.5 1.5 0 015.5 4H8" />
      <path d="M16 4h2.5A1.5 1.5 0 0120 5.5V8" />
      <path d="M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16" />
      <path d="M8 20H5.5A1.5 1.5 0 014 18.5V16" />
      <path strokeWidth="1.4" strokeDasharray="2 2.5" d="M4.5 12h15" />
    </svg>
  );
}

/**
 * Pratinjau area cetak (kanvas datar) dengan manipulasi langsung:
 *  - geser kotak untuk memindah
 *  - tarik handle sudut untuk mengubah ukuran
 *  - tarik handle atas untuk memutar
 *  - layer terkunci hanya bisa dipilih, tidak bisa digeser
 *
 * Semua koordinat disimpan ternormalisasi (0..1) agar konsisten dengan
 * pemetaan UV di model 3D.
 */
export function PrintAreaEditor() {
  const { t } = useI18n();
  const {
    engine,
    layers,
    selectedLayerId,
    selectLayer,
    updateLayer,
    commitLayerChange,
    showGuides,
    toggleGuides,
  } = useEditor();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const [box, setBox] = useState({ width: 0, height: 0 });

  /* ------------------------- render engine canvas ------------------------ */

  const paintPreview = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const source = engine.getPreviewCanvas();

    if (canvas.width !== CANVAS.width || canvas.height !== CANVAS.height) {
      canvas.width = CANVAS.width;
      canvas.height = CANVAS.height;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0);
  }, [engine]);

  useEffect(() => {
    paintPreview();
    return engine.subscribeRender(paintPreview);
  }, [engine, paintPreview]);

  /* ---------------------------- container size -------------------------- */

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setBox({ width: el.clientWidth, height: el.clientHeight });
    });
    observer.observe(el);
    setBox({ width: el.clientWidth, height: el.clientHeight });
    return () => observer.disconnect();
  }, []);

  /* ------------------------------ gesture ------------------------------- */

  const pointerToNorm = (event: React.PointerEvent) => {
    const rect = (frameRef.current ?? event.currentTarget).getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  };

  /**
   * Meneruskan pointer capture ke elemen frame agar gesture tetap jalan.
   * Layer terkunci tetap bisa dipilih lewat klik, tapi drag tidak dimulai.
   */
  const beginDrag = (
    event: React.PointerEvent,
    layer: Layer,
    mode: DragState["mode"],
    corner?: Corner,
  ) => {
    event.stopPropagation();
    // Ignore secondary pointers while a gesture is in progress so a second
    // finger cannot hijack or commit the active layer drag.
    if (dragRef.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    selectLayer(layer.id);
    if (layer.locked) return;

    event.preventDefault();
    if (frameRef.current) {
      frameRef.current.style.cursor =
        mode === "scale" && corner
          ? resizeCursorForCornerRotation(layer.rotation, corner)
          : "grabbing";
    }
    const point = pointerToNorm(event);
    const centerPx = normToCanvasPx({ x: layer.x, y: layer.y });
    const pointerPx = normToCanvasPx(point);
    const fontSize = layer.kind === "text" ? (layer.fontSize ?? 64) : undefined;
    dragRef.current = {
      mode,
      id: layer.id,
      pointerId: event.pointerId,
      startX: point.x,
      startY: point.y,
      startAngle: Math.atan2(pointerPx.y - centerPx.y, pointerPx.x - centerPx.x),
      startDistance: Math.hypot(pointerPx.x - centerPx.x, pointerPx.y - centerPx.y),
      origin: {
        x: layer.x,
        y: layer.y,
        width: layer.width,
        rotation: layer.rotation,
        fontSize,
      },
      centerX: layer.x,
      centerY: layer.y,
      last: { x: layer.x, y: layer.y, width: layer.width, rotation: layer.rotation },
    };

    const frame = frameRef.current;
    if (frame && !frame.hasPointerCapture(event.pointerId)) {
      try {
        frame.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture may be unavailable; gesture still degrades safely.
      }
    }
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const point = pointerToNorm(event);

    if (drag.mode === "move") {
      const { minPosition, maxPosition } = LAYER_BOUNDS;
      const x = clamp(drag.origin.x + (point.x - drag.startX), minPosition, maxPosition);
      const y = clamp(drag.origin.y + (point.y - drag.startY), minPosition, maxPosition);
      updateLayer(drag.id, { x, y });
      dragRef.current = { ...drag, last: { ...drag.last, x, y } };
      return;
    }

    const centerPx = normToCanvasPx({ x: drag.centerX, y: drag.centerY });
    const pointerPx = normToCanvasPx(point);

    if (drag.mode === "rotate") {
      const angle = Math.atan2(pointerPx.y - centerPx.y, pointerPx.x - centerPx.x);
      const deltaDeg = ((angle - drag.startAngle) * 180) / Math.PI;
      // CSS rotation is clockwise in screen space (y down), matching atan2 growth.
      const rotation = Math.round(
        ((((drag.origin.rotation + deltaDeg + 180) % 360) + 360) % 360) - 180,
      );
      updateLayer(drag.id, { rotation });
      dragRef.current = { ...drag, last: { ...drag.last, rotation } };
      return;
    }

    // scale: bandingkan jarak pointer ke pusat saat ini vs saat mulai (ruang piksel isotropik).
    if (drag.startDistance < 0.0001) return;
    const currentDistance = Math.hypot(pointerPx.x - centerPx.x, pointerPx.y - centerPx.y);
    const factor = currentDistance / drag.startDistance;
    const width = clamp(drag.origin.width * factor, LAYER_BOUNDS.minWidth, LAYER_BOUNDS.maxWidth);
    if (drag.origin.fontSize !== undefined) {
      const fontSize = Math.round(
        Math.min(TEXT_FONT_SIZE.max, Math.max(TEXT_FONT_SIZE.min, drag.origin.fontSize * factor)),
      );
      updateLayer(drag.id, { width, fontSize });
      dragRef.current = { ...drag, last: { ...drag.last, width, fontSize } };
      return;
    }
    updateLayer(drag.id, { width });
    dragRef.current = { ...drag, last: { ...drag.last, width } };
  };

  /** Lepas pointer capture dan pulihkan kursor frame. */
  const endPointer = (event: React.PointerEvent) => {
    const frame = frameRef.current;
    try {
      if (frame?.hasPointerCapture(event.pointerId)) {
        frame.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Pointer sudah dilepas; aman diabaikan.
    }
    if (frame) frame.style.cursor = "";
  };

  const onPointerUp = (event: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;

    endPointer(event);

    // Klik tanpa gerakan tidak boleh membuat entri riwayat no-op.
    if (!dragChanged(drag)) return;

    // Commit dari nilai live terakhir di dragRef — bukan dari state yang
    // mungkin belum ter-flush saat event diskrit pointerup diproses.
    commitLayerChange(drag.id, drag.last);
  };

  const onPointerCancel = (event: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;

    endPointer(event);

    // Gesture dibatalkan: kembalikan layer ke nilai awal tanpa entri riwayat.
    if (!dragChanged(drag)) return;
    const restore: Partial<Layer> = {
      x: drag.origin.x,
      y: drag.origin.y,
      width: drag.origin.width,
      rotation: drag.origin.rotation,
    };
    if (drag.origin.fontSize !== undefined) restore.fontSize = drag.origin.fontSize;
    updateLayer(drag.id, restore);
  };

  /* -------------------------------- view -------------------------------- */

  const ratio = CANVAS.width / CANVAS.height;
  const width = Math.min(box.width, box.height * ratio) || 0;
  const height = width / ratio;
  const guidesLabel = t(showGuides ? "panels.print.guidesOn" : "panels.print.guidesOff");

  return (
    <div className="flex h-full flex-col">
      <div
        ref={wrapRef}
        className="relative flex flex-1 items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_15%,var(--accent-soft),transparent_70%)]"
      >
        {/* Toggle panduan cetak */}
        <button
          type="button"
          onClick={toggleGuides}
          title={guidesLabel}
          aria-label={guidesLabel}
          aria-pressed={showGuides}
          className="icon-btn absolute top-2 right-2 z-30"
        >
          <GuidesIcon className="h-4 w-4" />
        </button>

        <div
          ref={frameRef}
          className="relative overflow-hidden rounded-[18px] shadow-[var(--shadow-panel)] ring-1 ring-line-strong"
          style={{ width, height }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onLostPointerCapture={onPointerCancel}
        >
          {/* Hasil lukisan */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full"
            style={{ imageRendering: "auto" }}
          />

          {/* Checkerboard untuk area transparan (mengikuti tema via var) */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              backgroundImage:
                "linear-gradient(45deg, var(--grid-dot) 25%, transparent 25%), linear-gradient(-45deg, var(--grid-dot) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--grid-dot) 75%), linear-gradient(-45deg, transparent 75%, var(--grid-dot) 75%)",
              backgroundSize: "16px 16px",
              backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
            }}
          />

          {/* Panduan area cetak */}
          {showGuides && (
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute inset-[6%] rounded-[12px] border border-dashed border-line-strong" />
              <div className="absolute top-0 bottom-0 left-1/2 w-px bg-line-strong" />
              <div className="absolute top-1/2 right-0 left-0 h-px bg-line-strong" />
            </div>
          )}

          {/* Kotak layer */}
          {layers.map((layer) => {
            if (layer.kind === "paint" || !layer.visible) return null;
            const pixels = layerBoxPx(layer, CANVAS.width);
            const w = (pixels.width / CANVAS.width) * 100;
            const h = (pixels.height / CANVAS.height) * 100;
            const cx = layer.x * 100;
            const cy = layer.y * 100;
            const active = layer.id === selectedLayerId;
            const displayName =
              layer.name.trim() || t(layer.kind === "text" ? "tools.addText" : "tools.addImage");

            return (
              <div
                key={layer.id}
                className={`absolute ${active ? "z-20" : "z-10"}`}
                style={{
                  left: `${cx}%`,
                  top: `${cy}%`,
                  width: `${w}%`,
                  height: `${h}%`,
                  transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                }}
              >
                {/* Kotak seleksi (klik memilih; drag hanya bila tidak terkunci) */}
                <button
                  type="button"
                  onPointerDown={(event) => beginDrag(event, layer, "move")}
                  className={`absolute inset-0 rounded-md border transition ${
                    layer.locked ? "cursor-default" : "cursor-move touch-none"
                  } ${
                    active
                      ? "border-accent bg-accent-soft"
                      : "border-line-strong hover:border-ink-faint"
                  }`}
                  aria-label={`${t("panels.print.select")} ${displayName}`}
                />

                {/* Handle skala & rotasi (disembunyikan saat layer terkunci) */}
                {active && !layer.locked && (
                  <>
                    {(["tl", "tr", "bl", "br"] as const).map((corner) => (
                      <span
                        key={corner}
                        role="button"
                        tabIndex={-1}
                        aria-label={t("panels.print.scale")}
                        onPointerDown={(event) => beginDrag(event, layer, "scale", corner)}
                        className={`absolute h-3 w-3 touch-none rounded-full border-2 border-bg bg-accent ${CORNER_CLASS[corner]}`}
                        style={{ cursor: resizeCursorForCornerRotation(layer.rotation, corner) }}
                      />
                    ))}

                    <span
                      role="button"
                      tabIndex={-1}
                      aria-label={t("panels.print.rotate")}
                      onPointerDown={(event) => beginDrag(event, layer, "rotate")}
                      className="absolute -top-7 left-1/2 h-3 w-3 -translate-x-1/2 cursor-grab touch-none rounded-full border-2 border-bg bg-ink"
                    />
                    <span className="pointer-events-none absolute -top-6 left-1/2 h-4 w-px -translate-x-1/2 bg-ink-faint" />
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Petunjuk gestur */}
      <p className="mt-2 shrink-0 text-center text-[10px] leading-relaxed text-ink-faint">
        {t("panels.print.hint")}
      </p>
    </div>
  );
}
