import { CANVAS } from "./constants";

export type ExportBackgroundMode = "transparent" | "color";

export type ExportBackground = {
  mode: ExportBackgroundMode;
  color: string;
};

export type DesignPresetId = "standard" | "print300" | "print600";

export type DesignExportSize = {
  width: number;
  height: number;
  /** Target print resolution, or null for the standard screen-oriented export. */
  dpi: number | null;
  panelWidthMm: number;
  panelHeightMm: number;
};

/** Hard ceiling for bitmap exports to avoid exhausting canvas/WebGL memory. */
export const MAX_EXPORT_DIMENSION = 4096;

/** Compute the output pixel dimensions for a design export preset. */
export function designExportSize(
  preset: DesignPresetId,
  scale: number,
  panel: { width: number; height: number },
): DesignExportSize {
  const safeScale = scale >= 2 ? 2 : 1;
  if (preset === "standard") {
    return {
      width: CANVAS.width * safeScale,
      height: CANVAS.height * safeScale,
      dpi: null,
      panelWidthMm: panel.width,
      panelHeightMm: panel.height,
    };
  }

  const dpi = preset === "print600" ? 600 : 300;
  const height = Math.max(1, Math.round((panel.height / 25.4) * dpi));
  const width = Math.max(1, Math.round((height * CANVAS.width) / CANVAS.height));
  return {
    width,
    height,
    dpi,
    panelWidthMm: panel.width,
    panelHeightMm: panel.height,
  };
}

/** True when the render viewport can be exported at the requested scale. */
export function renderScaleFits(
  viewport: { width: number; height: number } | null,
  scale: number,
): boolean {
  if (!viewport) return false;
  return Math.max(viewport.width, viewport.height) * scale <= MAX_EXPORT_DIMENSION;
}

/**
 * Compute the pixel dimensions of a 3D viewport snapshot.
 *
 * The requested scale is clamped to 1×–4×. Whenever the scaled capture would
 * exceed MAX_EXPORT_DIMENSION on either axis, the entire capture is scaled
 * down proportionally so neither axis crosses the cap. This also applies when
 * the CSS viewport itself is larger than the cap (for example on very large or
 * heavily zoomed displays). Returns null for a missing or non-finite viewport.
 */
export function renderExportSize(
  viewport: { width: number; height: number } | null,
  scale: number,
): { width: number; height: number } | null {
  if (!viewport) return null;
  const baseWidth = Math.max(1, Math.round(viewport.width));
  const baseHeight = Math.max(1, Math.round(viewport.height));
  if (!Number.isFinite(baseWidth) || !Number.isFinite(baseHeight)) return null;

  const requestedScale = Number.isFinite(scale) ? Math.max(1, Math.min(4, scale)) : 1;
  const maxBase = Math.max(baseWidth, baseHeight);
  const fitScale = Math.min(requestedScale, MAX_EXPORT_DIMENSION / maxBase);
  return {
    width: Math.max(1, Math.min(MAX_EXPORT_DIMENSION, Math.round(baseWidth * fitScale))),
    height: Math.max(1, Math.min(MAX_EXPORT_DIMENSION, Math.round(baseHeight * fitScale))),
  };
}

/** Download a data URL as a file. */
export function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/**
 * Composite a solid background behind a rendered PNG data URL while keeping
 * the render untouched where it is opaque. Returns the original URL when the
 * background is transparent or the image cannot be decoded.
 */
export async function compositePngBackground(
  dataUrl: string,
  background: ExportBackground,
): Promise<string> {
  if (background.mode === "transparent") return dataUrl;
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(background.color.trim())) return dataUrl;

  const image = await loadImage(dataUrl);
  if (!image) return dataUrl;
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (width <= 0 || height <= 0) return dataUrl;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.fillStyle = background.color;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  try {
    return canvas.toDataURL("image/png");
  } catch {
    return dataUrl;
  }
}

/* ------------------------------ PNG DPI metadata --------------------------- */

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const PNG_DATA_URL_PREFIX = "data:image/png;base64,";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function u32Bytes(value: number): number[] {
  return [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
}

function chunkType(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset + 4],
    bytes[offset + 5],
    bytes[offset + 6],
    bytes[offset + 7],
  );
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary);
}

/**
 * Embed PNG `pHYs` physical pixel dimensions (pixels per meter) so print
 * software knows the exact physical size at the requested DPI. Any existing
 * pHYs chunks are replaced. Returns the input unchanged when parsing fails.
 */
export function embedPngDpi(dataUrl: string, dpi: number): string {
  if (typeof window === "undefined") return dataUrl;
  if (!dataUrl.startsWith(PNG_DATA_URL_PREFIX)) return dataUrl;
  if (!Number.isFinite(dpi) || dpi <= 0) return dataUrl;

  let bytes: Uint8Array;
  try {
    const binary = atob(dataUrl.slice(PNG_DATA_URL_PREFIX.length));
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  } catch {
    return dataUrl;
  }
  if (bytes.length < 33) return dataUrl;
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return dataUrl;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ihdrLength = view.getUint32(8, false);
  if (chunkType(bytes, 8) !== "IHDR") return dataUrl;
  const afterIhdr = 8 + 12 + ihdrLength;
  if (afterIhdr > bytes.length) return dataUrl;

  const pixelsPerMeter = Math.max(1, Math.round(dpi / 0.0254));
  const physData = [...u32Bytes(pixelsPerMeter), ...u32Bytes(pixelsPerMeter), 1];
  const physTypeAndData = new Uint8Array(4 + physData.length);
  physTypeAndData.set([0x70, 0x48, 0x59, 0x73], 0); // "pHYs"
  physTypeAndData.set(physData, 4);
  const physChunk = new Uint8Array(12 + physData.length);
  const chunkView = new DataView(physChunk.buffer);
  chunkView.setUint32(0, physData.length, false);
  physChunk.set(physTypeAndData, 4);
  chunkView.setUint32(8 + physData.length, crc32(physTypeAndData), false);

  // Copy every original chunk except pHYs, inserting the new pHYs after IHDR.
  const tailChunks: Uint8Array[] = [];
  let offset = afterIhdr;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset, false);
    const total = 12 + length;
    if (offset + total > bytes.length) return dataUrl;
    if (chunkType(bytes, offset) !== "pHYs") {
      tailChunks.push(bytes.subarray(offset, offset + total));
    }
    offset += total;
  }
  if (offset !== bytes.length) return dataUrl;

  const tailLength = tailChunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(afterIhdr + physChunk.length + tailLength);
  out.set(bytes.subarray(0, afterIhdr), 0);
  out.set(physChunk, afterIhdr);
  let cursor = afterIhdr + physChunk.length;
  for (const chunk of tailChunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }

  try {
    return `${PNG_DATA_URL_PREFIX}${bytesToBase64(out)}`;
  } catch {
    return dataUrl;
  }
}
