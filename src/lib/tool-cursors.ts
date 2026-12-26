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

type IconTool = "move" | "brush" | "eraser" | "fill" | "picker" | "spray" | "smudge" | "blur";

/** Bentuk ikon dalam ruang 24×24 (sama dengan ikon di toolbar). */
const ICONS: Record<IconTool, string> = {
  brush:
    '<path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>',
  eraser:
    '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  fill: '<path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 2 5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z"/>',
  picker:
    '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
  move: '<path d="M12 2v20"/><path d="m15 19-3 3-3-3"/><path d="m19 9 3 3-3 3"/><path d="M2 12h20"/><path d="m5 9-3 3 3 3"/><path d="m9 5 3-3 3 3"/>',
  spray:
    '<path d="M3 3h.01"/><path d="M7 5h.01"/><path d="M11 7h.01"/><path d="M3 7h.01"/><path d="M7 9h.01"/><path d="M3 11h.01"/><path d="M15 5h4v4h-4z"/><path d="m19 9 2 2v10a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1V11l2-2"/><path d="m13 14 8-2"/><path d="m13 19 8-2"/>',
  smudge:
    '<path d="M10.5 4.2a1.8 1.8 0 0 1 3.6 0V11"/><path d="M14.1 8.6V7a1.8 1.8 0 0 1 3.6 0v5.4a6.2 6.2 0 0 1-6.2 6.2h-1.1a5 5 0 0 1-3.8-1.8l-2.7-2.9a1.7 1.7 0 0 1 2.5-2.3l3.8 3.6Z"/>',
  blur: '<path d="M12 3.2c3 3.6 5.5 6.2 5.5 9.4a5.5 5.5 0 0 1-11 0c0-3.2 2.5-5.8 5.5-9.4Z"/><path d="M10 13.4a2.6 2.6 0 0 0 2.6 2.6"/>',
};

/** Titik panas kursor di kanvas 32×32 (setelah transform translate(2 2) scale(1.2)). */
const HOTSPOTS: Record<IconTool, [number, number]> = {
  brush: [8, 25],
  eraser: [9, 22],
  fill: [16, 24],
  picker: [7, 26],
  move: [16, 16],
  spray: [8, 8],
  smudge: [18, 11],
  blur: [16, 7],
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
  spray: buildCursor("spray"),
  smudge: buildCursor("smudge"),
  blur: buildCursor("blur"),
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
