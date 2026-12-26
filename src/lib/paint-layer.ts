import type { Layer } from "./types";

/** Stable id for the built-in raster paint layer (brush strokes, shapes, fill, eraser). */
export const PAINT_LAYER_ID = "paint-layer";

/**
 * Create a paint layer. Each paint layer owns its own raster canvas in the
 * paint engine and can be reordered alongside image and text layers.
 *
 * The built-in layer keeps the historical default name "Paint" for project
 * compatibility; the UI localizes that literal to the active language.
 */
export function createPaintLayer(id: string = PAINT_LAYER_ID, name = "Paint"): Layer {
  return {
    id,
    kind: "paint",
    name,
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

/** Create an extra paint layer with a blank name (UI derives a localized label). */
export function createNewPaintLayer(id: string): Layer {
  return createPaintLayer(id, "");
}

/**
 * Display name for a paint layer. A custom stored name always wins. Blank
 * names fall back to the localized base label; extra blank paint layers get a
 * trailing ordinal ("Painting 2", "Painting 3", ...) based on their position
 * from the bottom of the stack (the bottom-most paint layer keeps the plain
 * label).
 */
export function paintLayerLabel(layer: Layer, layers: Layer[], baseLabel: string): string {
  const trimmed = layer.name.trim();
  // The built-in layer's historical literal "Paint" is treated as unnamed so
  // legacy projects localize it instead of showing English everywhere.
  const legacyDefault = layer.id === PAINT_LAYER_ID && trimmed === "Paint";
  if (trimmed && !legacyDefault) return trimmed;
  const paints = layers.filter((item) => item.kind === "paint");
  if (paints.length <= 1) return baseLabel;
  const paintIndex = paints.findIndex((item) => item.id === layer.id);
  if (paintIndex <= 0) return baseLabel;
  return `${baseLabel} ${paintIndex + 1}`;
}
