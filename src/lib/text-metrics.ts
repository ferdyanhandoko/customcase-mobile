import type { Layer } from "./types";

let measuringContext: CanvasRenderingContext2D | null = null;

function getContext(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!measuringContext) {
    const canvas = document.createElement("canvas");
    canvas.width = 8;
    canvas.height = 8;
    measuringContext = canvas.getContext("2d");
  }
  return measuringContext;
}

export type TextMetrics2D = {
  width: number;
  height: number;
  lines: string[];
  lineHeight: number;
};

/**
 * Mengukur kotak teks dalam piksel kanvas.
 *
 * Dipakai bersama oleh mesin lukis (saat menggambar ke canvas) dan editor
 * (saat menampilkan kotak seleksi) supaya posisi & ukuran selalu identik.
 */
export function measureTextLayer(layer: Layer): TextMetrics2D {
  const size = layer.fontSize ?? 64;
  const weight = layer.fontWeight ?? 800;
  const family = layer.fontFamily ?? "system-ui, sans-serif";
  const lines = (layer.text ?? "").split("\n");
  const lineHeight = size * 1.16;

  const ctx = getContext();
  let widest = 0;
  if (ctx) {
    ctx.font = `${weight} ${size}px ${family}`;
    for (const line of lines) {
      widest = Math.max(widest, ctx.measureText(line).width);
    }
  } else {
    // Perkiraan kasar saat SSR; tidak dipakai untuk render akhir.
    widest = size * 0.6 * Math.max(1, ...lines.map((line) => line.length));
  }

  return {
    width: Math.max(1, widest),
    height: Math.max(1, lineHeight * lines.length),
    lines,
    lineHeight,
  };
}

/** Longest automatic layer name derived from text content. */
const AUTO_TEXT_NAME_LENGTH = 18;

/** Automatic name of a text layer; empty for blank text so the UI shows its localized label. */
export function autoTextLayerName(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, AUTO_TEXT_NAME_LENGTH);
}

/** Lebar kotak layer dalam piksel kanvas (gambar maupun teks). */
export function layerBoxPx(layer: Layer, canvasWidth: number): { width: number; height: number } {
  if (layer.kind === "image") {
    const width = layer.width * canvasWidth;
    const aspect = layer.aspect && layer.aspect > 0 ? layer.aspect : 1;
    return { width, height: width * aspect };
  }
  const metrics = measureTextLayer(layer);
  const maxWidth = Math.max(1, layer.width * canvasWidth);
  return { width: Math.max(1, Math.min(metrics.width, maxWidth)), height: metrics.height };
}
