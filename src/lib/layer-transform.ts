import { CANVAS } from "./constants";
import { layerBoxPx } from "./text-metrics";
import type { Layer } from "./types";

/**
 * Matematika bersama untuk manipulasi layer langsung di permukaan casing 3D.
 * Dipakai oleh PainterOverlay (hit-test & drag) dan TransformGizmo (gambar
 * bingkai + handle) agar keduanya selalu identik.
 */

/** Panjang garis penghubung handle rotasi di atas kotak layer (unit scene). */
export const GIZMO_ROTATE_STEM = 0.36;

/** Radius tangkap handle di layar (piksel CSS). */
export const GIZMO_HIT_RADIUS = 16;

/** Geometri kotak layer dalam koordinat lokal panel (unit scene, +y ke atas). */
export type LayerGizmoGeometry = {
  /** Pusat kotak di panel. */
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  /** Rotasi 3D (radian, berlawanan jarum jam di bidang panel). */
  rot: number;
};

export type GizmoHandleKey = "tl" | "tr" | "bl" | "br" | "rotate";

/**
 * Konversi layer (koordinat kanvas ternormalisasi) ke geometri panel 3D.
 * Kanvas dan panel selalu berasio sama (5:12) sehingga pemetaan proporsional.
 */
export function layerGizmoGeometry(
  layer: Layer,
  panelW: number,
  panelH: number,
): LayerGizmoGeometry {
  const box = layerBoxPx(layer, CANVAS.width);
  return {
    cx: (layer.x - 0.5) * panelW,
    cy: (0.5 - layer.y) * panelH,
    halfW: ((box.width / CANVAS.width) * panelW) / 2,
    halfH: ((box.height / CANVAS.height) * panelH) / 2,
    // Rotasi kanvas searah jarum jam (y ke bawah) = rotasi 3D negatif (y ke atas).
    rot: (-layer.rotation * Math.PI) / 180,
  };
}

/** Titik di ruang lokal layer (x kanan, y atas) → koordinat lokal panel. */
export function layerLocalToPanel(
  g: LayerGizmoGeometry,
  lx: number,
  ly: number,
): { x: number; y: number } {
  const cos = Math.cos(g.rot);
  const sin = Math.sin(g.rot);
  return {
    x: g.cx + lx * cos - ly * sin,
    y: g.cy + lx * sin + ly * cos,
  };
}

/** Titik lokal panel (x, y) → koordinat di ruang lokal layer (x kanan, y atas). */
export function panelToLayerLocal(
  g: LayerGizmoGeometry,
  px: number,
  py: number,
): { x: number; y: number } {
  const dx = px - g.cx;
  const dy = py - g.cy;
  const cos = Math.cos(g.rot);
  const sin = Math.sin(g.rot);
  return {
    x: dx * cos + dy * sin,
    y: -dx * sin + dy * cos,
  };
}

/** Posisi lima handle (4 sudut + rotasi) dalam koordinat lokal panel. */
export function gizmoHandles(
  g: LayerGizmoGeometry,
): Record<GizmoHandleKey, { x: number; y: number }> {
  return {
    tl: layerLocalToPanel(g, -g.halfW, g.halfH),
    tr: layerLocalToPanel(g, g.halfW, g.halfH),
    bl: layerLocalToPanel(g, -g.halfW, -g.halfH),
    br: layerLocalToPanel(g, g.halfW, -g.halfH),
    rotate: layerLocalToPanel(g, 0, g.halfH + GIZMO_ROTATE_STEM),
  };
}

/** Apakah titik lokal panel berada di dalam kotak layer. */
export function isPointInLayer(g: LayerGizmoGeometry, px: number, py: number): boolean {
  const local = panelToLayerLocal(g, px, py);
  return Math.abs(local.x) <= g.halfW && Math.abs(local.y) <= g.halfH;
}
