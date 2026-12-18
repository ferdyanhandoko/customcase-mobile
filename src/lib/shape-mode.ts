/**
 * Store eksternal kecil untuk mode alat bentuk ("stroke" = outline, "fill" = isi).
 *
 * Mode ini milik PaintToolbar (UI), tetapi dibutuhkan PainterOverlay saat
 * menerjemahkan pointer event menjadi `StrokeOptions`. Karena keduanya tidak
 * boleh bergantung lewat editor-context (kontrak context dibekukan), mode
 * disimpan di sini di luar React dan dibagikan lewat pola subscribe/get/set.
 */
import type { ShapeMode } from "./types";

let current: ShapeMode = "stroke";

const listeners = new Set<(mode: ShapeMode) => void>();

/** Mode bentuk aktif saat ini. Aman dipanggil dari listener DOM. */
export function getShapeMode(): ShapeMode {
  return current;
}

/** Ganti mode bentuk dan beri tahu semua pelanggan. */
export function setShapeMode(mode: ShapeMode) {
  if (mode === current) return;
  current = mode;
  for (const listener of listeners) listener(mode);
}

/** Berlangganan perubahan mode; kembalikan fungsi berhenti berlangganan. */
export function subscribeShapeMode(listener: (mode: ShapeMode) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
