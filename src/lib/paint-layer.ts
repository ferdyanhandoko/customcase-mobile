import type { Layer } from "./types";

/** Id stabil untuk layer raster/cat (coretan kuas, bentuk, isi area, penghapus). */
export const PAINT_LAYER_ID = "paint-layer";

/**
 * Layer khusus untuk seluruh coretan raster. Layer ini selalu ada dan dapat
 * disusun ulang (naik/turun) bersama layer gambar dan teks.
 */
export function createPaintLayer(): Layer {
  return {
    id: PAINT_LAYER_ID,
    kind: "paint",
    name: "Paint",
    visible: true,
    locked: false,
    x: 0.5,
    y: 0.5,
    width: 1,
    rotation: 0,
    opacity: 1,
    flipX: false,
  };
}
