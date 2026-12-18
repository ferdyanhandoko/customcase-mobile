/**
 * Dimensi bersama untuk casing 3D dan kanvas cetak.
 *
 * Semua varian casing memakai area cetak yang sama sehingga satu kanvas
 * (dan satu tekstur) bisa dipakai ulang untuk semua varian.
 */

/** Bodi casing (satuan scene). */
export const CASE_BODY = {
  width: 2.0,
  height: 4.3,
  /** radius chamfer bawaan; menentukan luas bidang datar punggung. */
  radius: 0.16,
} as const;

/**
 * Panel cetak. Sengaja diinset dari bidang datar punggung
 * (2.0 - 2*0.16 = 1.68 x 4.3 - 2*0.16 = 3.98) supaya panel tidak
 * "melayang" di atas area chamfer.
 */
export const PANEL = {
  width: 1.62,
  height: 3.888,
  radius: 0.12,
} as const;

/**
 * Kanvas artwork. Rasio harus sama dengan PANEL (0.4166...),
 * 800 / 1920 = 0.41666...
 */
export const CANVAS = {
  width: 800,
  height: 1920,
} as const;

/** Modul kamera di punggung casing (koordinat lokal panel). */
export const CAMERA_ISLAND = {
  width: 0.9,
  height: 0.9,
  radius: 0.22,
  x: -0.34,
  y: 1.4,
  depth: 0.07,
} as const;

/**
 * Area yang tidak bisa dilukis karena tertutup modul kamera.
 * Dihitung dalam koordinat lokal panel (pusat panel = 0,0).
 */
export const PRINT_EXCLUSION = {
  x0: CAMERA_ISLAND.x - CAMERA_ISLAND.width / 2,
  x1: CAMERA_ISLAND.x + CAMERA_ISLAND.width / 2,
  y0: CAMERA_ISLAND.y - CAMERA_ISLAND.height / 2,
  y1: CAMERA_ISLAND.y + CAMERA_ISLAND.height / 2,
} as const;

/** Rentang jarak kamera orbit. */
export const VIEW = {
  radius: 8.4,
  minRadius: 4.8,
  maxRadius: 15,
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
