/**
 * Konstanta bersama untuk casing 3D dan kanvas cetak.
 *
 * Geometri model memakai satuan milimeter (ukuran HP nyata); scene Three.js
 * memakai skala SCENE_PER_MM sehingga tinggi HP ± 4.2–4.8 unit scene.
 */

/** Unit scene per milimeter (1 unit scene = 35 mm). */
export const SCENE_PER_MM = 1 / 35;

/** Jarak panel cetak di depan permukaan pelat punggung (unit scene). */
export const PANEL_SURFACE_OFFSET = 0.0008;

/** Konversi milimeter → unit scene. */
export function toScene(mm: number): number {
  return mm * SCENE_PER_MM;
}

/**
 * Kanvas artwork (rasio 800:1920 = 5:12). Panel cetak di punggung casing
 * selalu mengikuti rasio ini agar gambar tidak terdistorsi.
 */
export const CANVAS = {
  width: 800,
  height: 1920,
} as const;

/** Rentang jarak kamera orbit (unit scene). */
export const VIEW = {
  radius: 9.4,
  minRadius: 5.2,
  maxRadius: 18,
  minPolar: 0.32,
  maxPolar: Math.PI - 0.32,
  /** faktor zoom per klik tombol / per notch roda. */
  zoomStep: 1.14,
} as const;

/** Ukuran kuas. */
export const BRUSH = {
  min: 2,
  max: 160,
  default: 22,
} as const;

/** Image/text layer bounds (normalized canvas units), shared by the 3D gizmo and the 2D editor. */
export const LAYER_BOUNDS = {
  minPosition: -0.25,
  maxPosition: 1.25,
  minWidth: 0.04,
  maxWidth: 1.6,
} as const;

/** Text layer font size bounds (canvas pixels), shared by scaling, properties, and project loading. */
export const TEXT_FONT_SIZE = {
  min: 10,
  max: 640,
} as const;
