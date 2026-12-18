import type { ToolId } from "./types";

/**
 * Kursor per alat lukis.
 *
 * - Alat gambar & pindah (kuas, penghapus, isi area, tetes warna, pindah)
 *   memakai ikon SVG 32×32 dengan dua lapis goresan (halo gelap + garis putih)
 *   agar terbaca di latar terang maupun gelap. Titik panas (hotspot) berada di
 *   ujung kerja ikon.
 * - Alat bentuk (garis, persegi, elips) memakai crosshair standar supaya
 *   pengguna dapat menempatkan dan menarik ukuran bentuk dengan presisi.
 */

type IconTool = "move" | "brush" | "eraser" | "fill" | "picker";

/** Bentuk ikon dalam ruang 24×24 (sama dengan ikon di toolbar). */
const ICONS: Record<IconTool, string> = {
  brush:
    '<path d="M14.5 4.5l5 5-9 9c-1.2 1.2-4.6 1.9-6.2.3C2.7 17.2 3.4 13.8 4.6 12.6l9.9-8.1z"/><path d="M12 7l5 5"/>',
  eraser:
    '<path d="M20 20H8.5"/><path d="M18.3 8.2l-8.5 8.5a2 2 0 01-2.8 0l-3-3a2 2 0 010-2.8l8.5-8.5a2 2 0 012.8 0l3 3a2 2 0 010 2.8z"/><path d="M9.5 5.4l6 6"/>',
  fill: '<path d="M7 3l10 10-5.6 5.6a2 2 0 01-2.8 0L4 14a2 2 0 010-2.8L9.5 5.5"/><path d="M18.5 14s2 2.2 2 3.5a2 2 0 11-4 0c0-1.3 2-3.5 2-3.5z"/>',
  picker:
    '<path d="M4 20l4.5-1 9.7-9.7a1.8 1.8 0 000-2.5l-1-1a1.8 1.8 0 00-2.5 0L5 15.5 4 20z"/><path d="M13 4.5l6.5 6.5"/>',
  move: '<path d="M12 2.5v19"/><path d="M2.5 12h19"/><path d="M9 5.5L12 2.5l3 3"/><path d="M9 18.5l3 3 3-3"/><path d="M5.5 9l-3 3 3 3"/><path d="M18.5 9l3 3-3 3"/>',
};

/** Titik panas kursor di kanvas 32×32 (setelah transform translate(2 2) scale(1.2)). */
const HOTSPOTS: Record<IconTool, [number, number]> = {
  brush: [8, 25],
  eraser: [9, 22],
  fill: [16, 24],
  picker: [7, 26],
  move: [16, 16],
};

function svgMarkup(tool: IconTool): string {
  const shapes = ICONS[tool];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">` +
    `<g transform="translate(2 2) scale(1.2)" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    `<g stroke="#0b0b12" stroke-width="4.4">${shapes}</g>` +
    `<g stroke="#ffffff" stroke-width="2.2">${shapes}</g>` +
    `</g></svg>`
  );
}

function buildCursor(tool: IconTool): string {
  const [hx, hy] = HOTSPOTS[tool];
  return `url("data:image/svg+xml,${encodeURIComponent(svgMarkup(tool))}") ${hx} ${hy}, crosshair`;
}

/** Nilai CSS `cursor` untuk tiap alat lukis. */
export const TOOL_CURSORS: Record<ToolId, string> = {
  move: buildCursor("move"),
  brush: buildCursor("brush"),
  eraser: buildCursor("eraser"),
  fill: buildCursor("fill"),
  picker: buildCursor("picker"),
  line: "crosshair",
  rect: "crosshair",
  ellipse: "crosshair",
};

/** Nilai CSS `cursor` untuk alat aktif (fallback crosshair). */
export function toolCursor(tool: ToolId): string {
  return TOOL_CURSORS[tool] ?? "crosshair";
}
