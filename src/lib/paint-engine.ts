import * as THREE from "three";
import { hexToRgb, isHexColor } from "./color";
import { TEXT_FONT_SIZE } from "./constants";
import { createPaintLayer, PAINT_LAYER_ID } from "./paint-layer";
import { measureTextLayer } from "./text-metrics";
import { getProjectVersion, PROJECT_VERSION, type ProjectFile, type ProjectMeta } from "./project";
import type { Layer, ShapeMode, SymmetryMode } from "./types";

export { PAINT_LAYER_ID };

/** Bentuk geometris untuk alat line/rect/ellipse. */
export type StrokeShape = {
  kind: "line" | "rect" | "ellipse";
  /** "stroke" = outline se tebal kuas, "fill" = terisi penuh warna. */
  mode: ShapeMode;
};

export type StrokeEffect = "spray" | "smudge" | "blur";

export type StrokeOptions = {
  /** warna hex, dipakai saat `erase` false. */
  color: string;
  /** diameter kuas dalam piksel kanvas. */
  size: number;
  /** 0..1 */
  opacity: number;
  erase: boolean;
  /** Opsional: gambar bentuk geometris alih-alih goresan kuas bebas. */
  shape?: StrokeShape;
  /** Opsional: efek khusus (titik semprotan, usap, atau buramkan). */
  effect?: StrokeEffect;
};

export type DesignExportOptions = {
  /** Output scale relative to the 800×1920 artwork canvas (1 or 2). */
  scale?: number;
  /** Explicit output dimensions (used by print-ready presets). */
  width?: number;
  height?: number;
  /** Solid background color; null/undefined keeps transparency. */
  background?: string | null;
};

type HistoryEntry = {
  /** PNG data URL per paint layer id (raster state of that layer). */
  paints: Record<string, string>;
  layers: Layer[];
  /** Conservative per-layer flag: true when that layer may contain raster marks. */
  marks: Record<string, boolean>;
};

type EngineCallbacks = {
  onRender?: () => void;
  onHistory?: () => void;
  /** Dipanggil saat riwayat memulihkan layer (undo/redo). */
  onLayers?: (layers: Layer[]) => void;
};

/** Raster data owned by a single paint layer. */
type PaintRaster = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** Cached PNG data URL; cleared whenever the pixels change. */
  cachedPng?: string;
};

/** Batas langkah undo agar pemakaian memori tetap wajar. */
const MAX_HISTORY = 24;

/**
 * Edge length of the scratch patches used by blur/smudge. Must hold the largest
 * brush plus the blur margin: 2 * (80 + 3 * 80 * BLUR_SIGMA_RATIO) < 256.
 */
const EFFECT_PATCH_SIZE = 256;
/** Gaussian sigma of one blur dab, relative to the brush radius. */
const BLUR_SIGMA_RATIO = 0.16;
/**
 * Strength of one smudge dab at 100% opacity. Below 1 the dragged paint lags
 * behind the pointer by the missing share of the distance, so the trail runs
 * out; at exactly 1 the tool would stamp the same copy forever.
 */
const SMUDGE_CARRY = 0.85;
/** Pixels skipped around the camera cutout, where clipping left soft edges. */
const CUTOUT_EDGE_GUARD = 1.5;

/** Square scratch region in canvas pixels, centred on a blur/smudge dab. */
type PatchRegion = { x: number; y: number; side: number };

/**
 * Clone the layer list with fresh layer objects so callers/history cannot
 * mutate each other's objects. Every `Layer` field is a primitive or an
 * immutable string (including large `src` data URLs), so shallow-cloning each
 * layer avoids deep-copying multi-MB strings in history snapshots. If a nested
 * object/array field is ever added to `Layer`, update this helper to deep-clone
 * it.
 */
function cloneLayers(layers: Layer[]): Layer[] {
  return layers.map((layer) => ({ ...layer }));
}

/**
 * Paint engine for the case surface.
 *
 * Architecture:
 *  - one raster canvas per paint layer (each `kind: "paint"` layer owns its
 *    own alpha-preserving pixels in `paintRasters`);
 *  - `flat`: cached composite of every layer in stack order;
 *  - `output`: `flat` with the in-progress stroke inserted at its target paint
 *    layer position, bound to the 3D model as a `CanvasTexture`.
 */
export class PaintEngine {
  readonly width: number;
  readonly height: number;

  readonly output: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;

  private readonly flat: HTMLCanvasElement;
  private readonly strokeCanvas: HTMLCanvasElement;
  /** Scratch canvas that merges a live stroke into its target paint layer at full alpha. */
  private readonly strokeLayer: HTMLCanvasElement;
  /** Cache layer di bawah & di atas layer cat aktif selama goresan berjalan. */
  private readonly belowPaint: HTMLCanvasElement;
  private readonly abovePaint: HTMLCanvasElement;
  /** Backup dasar cat sebelum goresan langsung (penghapus/blur/smudge) untuk cancelStroke. */
  private readonly eraseBackup: HTMLCanvasElement;
  /**
   * Small scratch canvases for blur/smudge. Smudge carries paint in `patchA`
   * (and `patchB` for the mirrored side); blur captures into `patchA` and
   * filters into `patchB`. `patchC` is a CPU-side buffer for pixel access.
   */
  private readonly patchA: HTMLCanvasElement;
  private readonly patchB: HTMLCanvasElement;
  private readonly patchC: HTMLCanvasElement;
  /** Feathered round brush mask shared by blur/smudge dabs, keyed by its settings. */
  private readonly brushMask: HTMLCanvasElement;
  private brushMaskKey = "";
  /** Whether the smudge patches (main, mirrored) currently hold paint to drag. */
  private smudgeLoaded: [boolean, boolean] = [false, false];

  private readonly flatCtx: CanvasRenderingContext2D;
  private readonly strokeCtx: CanvasRenderingContext2D;
  private readonly strokeLayerCtx: CanvasRenderingContext2D;
  private readonly outCtx: CanvasRenderingContext2D;
  private readonly belowCtx: CanvasRenderingContext2D;
  private readonly aboveCtx: CanvasRenderingContext2D;
  private readonly eraseBackupCtx: CanvasRenderingContext2D;
  private readonly patchACtx: CanvasRenderingContext2D;
  private readonly patchBCtx: CanvasRenderingContext2D;
  private readonly patchCCtx: CanvasRenderingContext2D;
  private readonly brushMaskCtx: CanvasRenderingContext2D;

  private layers: Layer[] = [createPaintLayer()];
  private readonly images = new Map<string, HTMLImageElement>();
  /** Raster canvas per paint layer id; every paint layer in `layers` owns one. */
  private readonly paintRasters = new Map<string, PaintRaster>();
  /** Paint layer id targeted by brush/eraser/fill (null = default paint layer). */
  private activePaintId: string | null = null;
  /** Paint layer targeted by the stroke in progress (kept stable during a stroke). */
  private strokePaintId: string | null = null;

  private history: HistoryEntry[] = [];
  private index = 0;
  /**
   * Monotonic token for in-flight undo/redo restores. Only the restore whose
   * token still matches may apply state or fire callbacks, so rapid undo/redo
   * requests always settle on the latest requested history index. New commits
   * also bump the token so a late restore cannot overwrite newer work.
   */
  private restoreToken = 0;
  /**
   * Target history index of the latest requested (possibly still decoding)
   * undo/redo, so rapid repeated requests keep stepping through history even
   * though `index` only moves once a restore succeeds.
   */
  private pendingIndex: number | null = null;
  /** Conservative set: ids of paint layers that may contain raster content. */
  private paintMarks = new Set<string>();
  /** Set by `dispose()`; blocks late async image decodes/restores and re-disposal. */
  private disposed = false;

  private strokeActive = false;
  private strokeOpacity = 1;
  private strokeErasing = false;
  /** True once the active stroke was extended past its starting point. */
  private strokeMoved = false;
  /** True while `eraseBackup` holds the base state before an active eraser stroke. */
  private eraseBackupActive = false;
  private lastPoint: { x: number; y: number } | null = null;
  /** Bentuk yang sedang digambar (null = kuas bebas). */
  private strokeShape: StrokeShape | null = null;
  /** Efek khusus goresan aktif (spray/smudge/blur) atau null untuk kuas biasa. */
  private strokeEffect: StrokeEffect | null = null;
  /** Titik awal bentuk; pratinjau selalu digambar ulang dari titik ini. */
  private strokeStart: { x: number; y: number } | null = null;

  /** Mode simetri aktif (di-set dari UI lewat `setSymmetry`). */
  symmetry: SymmetryMode = "none";

  /**
   * Area eksklusi (lubang kamera) dalam koordinat panel-lokal (unit scene).
   * Di-set ulang oleh PainterOverlay mengikuti model HP & varian aktif.
   */
  private exclusion: { x0: number; x1: number; y0: number; y1: number } = {
    x0: 0,
    x1: 0,
    y0: 0,
    y1: 0,
  };

  /** Ukuran fisik panel cetak aktif (unit scene) untuk konversi ke piksel. */
  private panelWidth = 1;
  private panelHeight = 1;

  /**
   * Bentuk lubang kamera (panel-lokal, unit scene) yang dipotong transparan
   * dari kanvas output sehingga panel cetak 3D berlubang tepat di kamera.
   */
  private maskShapes: { x: number; y: number; width: number; height: number; radius: number }[] =
    [];

  private frame = 0;
  private callbacks: EngineCallbacks = {};
  private readonly renderListeners = new Set<() => void>();

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;

    this.flat = document.createElement("canvas");
    this.output = document.createElement("canvas");
    this.strokeCanvas = document.createElement("canvas");
    this.strokeLayer = document.createElement("canvas");
    this.belowPaint = document.createElement("canvas");
    this.abovePaint = document.createElement("canvas");
    this.eraseBackup = document.createElement("canvas");

    for (const canvas of [
      this.flat,
      this.output,
      this.strokeCanvas,
      this.strokeLayer,
      this.belowPaint,
      this.abovePaint,
      this.eraseBackup,
    ]) {
      canvas.width = width;
      canvas.height = height;
    }

    this.patchA = document.createElement("canvas");
    this.patchB = document.createElement("canvas");
    this.patchC = document.createElement("canvas");
    this.brushMask = document.createElement("canvas");
    for (const patch of [this.patchA, this.patchB, this.patchC, this.brushMask]) {
      patch.width = EFFECT_PATCH_SIZE;
      patch.height = EFFECT_PATCH_SIZE;
    }

    this.flatCtx = this.getCtx(this.flat);
    this.outCtx = this.getCtx(this.output);
    this.strokeCtx = this.getCtx(this.strokeCanvas);
    this.strokeLayerCtx = this.getCtx(this.strokeLayer);
    this.belowCtx = this.getCtx(this.belowPaint);
    this.aboveCtx = this.getCtx(this.abovePaint);
    this.eraseBackupCtx = this.getCtx(this.eraseBackup);
    this.patchACtx = this.getCtx(this.patchA);
    this.patchBCtx = this.getCtx(this.patchB);
    this.patchCCtx = this.getCtx(this.patchC, { willReadFrequently: true });
    this.brushMaskCtx = this.getCtx(this.brushMask);

    for (const layer of this.layers) {
      if (layer.kind === "paint") this.ensurePaintRaster(layer.id);
    }

    this.texture = new THREE.CanvasTexture(this.output);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = true;

    this.history = [this.snapshot()];
    this.composite();
  }

  // ---------------------------------------------------------------- helpers

  private getCtx(
    canvas: HTMLCanvasElement,
    settings?: CanvasRenderingContext2DSettings,
  ): CanvasRenderingContext2D {
    const ctx = canvas.getContext("2d", settings);
    if (!ctx) throw new Error("Canvas 2D context tidak tersedia di browser ini.");
    return ctx;
  }

  setCallbacks(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
  }

  /** Berlangganan perubahan kanvas (untuk pratinjau 2D tanpa re-render React). */
  subscribeRender(listener: () => void) {
    this.renderListeners.add(listener);
    return () => {
      this.renderListeners.delete(listener);
    };
  }

  setAnisotropy(value: number) {
    this.texture.anisotropy = value;
    this.texture.needsUpdate = true;
  }

  /** Atur bentuk lubang kamera yang dipotong transparan dari hasil output. */
  setPanelMask(shapes: { x: number; y: number; width: number; height: number; radius: number }[]) {
    this.maskShapes = shapes;
    this.scheduleComposite();
  }

  /** Atur ukuran fisik panel cetak aktif (unit scene). */
  setPanelSize(width: number, height: number) {
    this.panelWidth = Math.max(1e-4, width);
    this.panelHeight = Math.max(1e-4, height);
    this.scheduleComposite();
  }

  getPanelSize() {
    return { width: this.panelWidth, height: this.panelHeight };
  }

  /** Ganti area eksklusi (koordinat panel-lokal, unit scene). */
  setExclusionRect(rect: { x0: number; x1: number; y0: number; y1: number }) {
    const safe = (value: unknown) =>
      typeof value === "number" && Number.isFinite(value) ? value : 0;
    const x0 = safe(rect.x0);
    const x1 = safe(rect.x1);
    const y0 = safe(rect.y0);
    const y1 = safe(rect.y1);
    this.exclusion = {
      x0: Math.min(x0, x1),
      x1: Math.max(x0, x1),
      y0: Math.min(y0, y1),
      y1: Math.max(y0, y1),
    };
  }

  /** Area eksklusi aktif dalam koordinat panel-lokal. */
  getExclusionRect() {
    return { ...this.exclusion };
  }

  /** Ganti mode simetri lukisan ("none" | "mirror-x"). */
  setSymmetry(mode: SymmetryMode) {
    this.symmetry = mode;
  }

  /** Batas area yang tidak bisa dilukis (modul kamera) dalam piksel kanvas. */
  private exclusionRect() {
    const x0 = (this.exclusion.x0 / this.panelWidth + 0.5) * this.width;
    const x1 = (this.exclusion.x1 / this.panelWidth + 0.5) * this.width;
    const y0 = (0.5 - this.exclusion.y1 / this.panelHeight) * this.height;
    const y1 = (0.5 - this.exclusion.y0 / this.panelHeight) * this.height;
    return { x0, x1, y0, y1 };
  }

  /** Menerapkan clip: seluruh kanvas kecuali lubang kamera (bentuk cutout presisi). */
  private applyClip(ctx: CanvasRenderingContext2D) {
    ctx.beginPath();
    ctx.rect(0, 0, this.width, this.height);
    if (this.maskShapes.length > 0) {
      const sx = this.width / this.panelWidth;
      const sy = this.height / this.panelHeight;
      for (const s of this.maskShapes) {
        const cx = (s.x / this.panelWidth + 0.5) * this.width;
        const cy = (0.5 - s.y / this.panelHeight) * this.height;
        const w = s.width * sx;
        const h = s.height * sy;
        const r = Math.min(s.radius * sx, w / 2, h / 2);
        roundedRectCanvasPath(ctx, cx - w / 2, cy - h / 2, w, h, r);
      }
    } else {
      const r = this.exclusionRect();
      if (r.x1 > r.x0 && r.y1 > r.y0) ctx.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
    }
    ctx.clip("evenodd");
  }

  /** Whether a canvas pixel lies inside the camera cutout, optionally grown by `grow` px. */
  private isInMaskShapes(x: number, y: number, grow = 0): boolean {
    const sx = this.width / this.panelWidth;
    const sy = this.height / this.panelHeight;
    for (const s of this.maskShapes) {
      const cx = (s.x / this.panelWidth + 0.5) * this.width;
      const cy = (0.5 - s.y / this.panelHeight) * this.height;
      const hw = (s.width * sx) / 2 + grow;
      const hh = (s.height * sy) / 2 + grow;
      const r = Math.min(s.radius * sx + grow, hw, hh);
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      if (dx > hw || dy > hh) continue;
      if (dx <= hw - r || dy <= hh - r) return true;
      const qx = dx - (hw - r);
      const qy = dy - (hh - r);
      if (qx * qx + qy * qy <= r * r) return true;
    }
    return false;
  }

  private isExcluded(x: number, y: number): boolean {
    if (this.maskShapes.length > 0) return this.isInMaskShapes(x, y);
    const r = this.exclusionRect();
    return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  }

  /** Cek apakah titik UV (v = 0 di bawah) berada di area kamera. */
  isExcludedUV(u: number, v: number): boolean {
    const x = Math.min(this.width - 1, Math.max(0, Math.floor(u * this.width)));
    const y = Math.min(this.height - 1, Math.max(0, Math.floor((1 - v) * this.height)));
    return this.isExcluded(x, y);
  }

  // ---------------------------------------------------------------- layers

  getLayers(): Layer[] {
    return this.layers;
  }

  /** Set the active paint layer targeted by brush/eraser/fill/clear. */
  setActivePaintLayer(id: string | null) {
    this.activePaintId =
      id && this.layers.some((layer) => layer.kind === "paint" && layer.id === id) ? id : null;
  }

  /**
   * Resolve the active paint layer: the explicitly selected paint layer when
   * it still exists, otherwise the topmost paint layer in the stack.
   */
  getActivePaintLayer(): Layer | null {
    if (this.activePaintId) {
      const active = this.layers.find(
        (layer) => layer.kind === "paint" && layer.id === this.activePaintId,
      );
      if (active) return active;
    }
    const paints = this.layers.filter((layer) => layer.kind === "paint");
    return paints.length > 0 ? paints[paints.length - 1] : null;
  }

  getActivePaintLayerId(): string | null {
    return this.getActivePaintLayer()?.id ?? null;
  }

  /** Whether the active paint layer is currently visible in the layer stack. */
  isPaintLayerVisible(): boolean {
    const paint = this.getActivePaintLayer();
    return paint ? paint.visible : false;
  }

  /** Whether the active paint layer is locked against editing. */
  isPaintLayerLocked(): boolean {
    const paint = this.getActivePaintLayer();
    return paint ? paint.locked : false;
  }

  /** Whether any paint layer may contain strokes/fill content. */
  hasPaintContent(): boolean {
    return this.layers.some((layer) => layer.kind === "paint" && this.paintMarks.has(layer.id));
  }

  setLayers(layers: Layer[]) {
    this.assignLayers(layers);
    this.rebuildFlat();
    this.scheduleComposite();
  }

  private ensurePaintRaster(id: string): PaintRaster {
    const existing = this.paintRasters.get(id);
    if (existing) return existing;
    const canvas = document.createElement("canvas");
    canvas.width = this.width;
    canvas.height = this.height;
    const raster: PaintRaster = { canvas, ctx: this.getCtx(canvas) };
    this.paintRasters.set(id, raster);
    return raster;
  }

  /** Clear a raster's cached PNG after any pixel mutation. */
  private invalidatePaintRaster(id: string | null) {
    if (!id) return;
    const raster = this.paintRasters.get(id);
    if (raster) raster.cachedPng = undefined;
  }

  private rasterPng(id: string): string {
    const raster = this.ensurePaintRaster(id);
    if (raster.cachedPng === undefined) {
      raster.cachedPng = raster.canvas.toDataURL("image/png");
    }
    return raster.cachedPng;
  }

  /**
   * Copy one paint layer's pixels into another paint layer id (used when
   * duplicating a paint layer). The target raster is created when missing.
   */
  copyPaintRaster(sourceId: string, targetId: string) {
    const source = this.paintRasters.get(sourceId);
    const target = this.ensurePaintRaster(targetId);
    target.ctx.clearRect(0, 0, this.width, this.height);
    if (source) target.ctx.drawImage(source.canvas, 0, 0);
    target.cachedPng = undefined;
    if (source && this.paintMarks.has(sourceId)) this.paintMarks.add(targetId);
    else this.paintMarks.delete(targetId);
  }

  /**
   * Drop raster canvases whose paint layer is no longer in the current stack.
   * Undo/redo snapshots keep the PNG data for every paint layer, so a removed
   * layer can recreate its canvas from history when restored.
   */
  private evictUnusedPaintRasters() {
    if (this.paintRasters.size === 0) return;
    const referenced = new Set<string>();
    for (const layer of this.layers) {
      if (layer.kind === "paint") referenced.add(layer.id);
    }
    for (const id of [...this.paintRasters.keys()]) {
      if (!referenced.has(id)) this.paintRasters.delete(id);
    }
  }

  private ensureImage(src: string) {
    const existing = this.images.get(src);
    if (existing) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      // Ignore decodes that finish after dispose or after this entry was
      // evicted (a re-added layer owns a fresh Image element instead).
      if (this.disposed || this.images.get(src) !== img) return;
      this.rebuildFlat();
      this.scheduleComposite();
    };
    img.onerror = () => {
      if (this.images.get(src) === img) this.images.delete(src);
    };
    img.src = src;
    this.images.set(src, img);
  }

  /**
   * Drop decoded images no longer referenced by the current layers or by any
   * undo/redo snapshot. History is capped at MAX_HISTORY, so evicting after
   * every layer assignment/commit keeps the cache bounded while undo/redo can
   * still restore every image it references.
   */
  private evictUnusedImages() {
    if (this.images.size === 0) return;
    const referenced = new Set<string>();
    const collect = (layers: Layer[]) => {
      for (const layer of layers) {
        if (layer.kind === "image" && layer.src) referenced.add(layer.src);
      }
    };
    collect(this.layers);
    for (const entry of this.history) collect(entry.layers);
    for (const src of this.images.keys()) {
      if (!referenced.has(src)) this.images.delete(src);
    }
  }

  private drawLayer(ctx: CanvasRenderingContext2D, layer: Layer) {
    if (!layer.visible) return;

    if (layer.kind === "paint") {
      const raster = this.ensurePaintRaster(layer.id);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
      ctx.drawImage(raster.canvas, 0, 0);
      ctx.restore();
      return;
    }

    const boxWidth = layer.width * this.width;
    const cx = layer.x * this.width;
    const cy = layer.y * this.height;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
    ctx.translate(cx, cy);
    ctx.rotate((layer.rotation * Math.PI) / 180);
    if (layer.flipX) ctx.scale(-1, 1);

    if (layer.kind === "image" && layer.src) {
      const img = this.images.get(layer.src);
      if (img && img.complete && img.naturalWidth > 0) {
        const aspect =
          layer.aspect && layer.aspect > 0 ? layer.aspect : img.naturalHeight / img.naturalWidth;
        const h = boxWidth * aspect;
        ctx.drawImage(img, -boxWidth / 2, -h / 2, boxWidth, h);
      }
    } else if (layer.kind === "text") {
      const size = layer.fontSize ?? 64;
      const weight = layer.fontWeight ?? 800;
      const family = layer.fontFamily ?? "system-ui, sans-serif";
      ctx.font = `${weight} ${size}px ${family}`;
      ctx.fillStyle = layer.color ?? "#ffffff";
      ctx.textAlign = layer.align ?? "center";
      ctx.textBaseline = "middle";

      const metrics = measureTextLayer(layer);
      const maxWidth = boxWidth;
      const renderedWidth = Math.max(1, Math.min(metrics.width, maxWidth));
      const anchorX =
        layer.align === "left"
          ? -renderedWidth / 2
          : layer.align === "right"
            ? renderedWidth / 2
            : 0;

      metrics.lines.forEach((line, i) => {
        const y = -metrics.height / 2 + metrics.lineHeight * (i + 0.5);
        ctx.fillText(line, anchorX, y, maxWidth);
      });
    }

    ctx.restore();
  }

  /** Pastikan layer cat selalu ada; layer eksternal tanpa layer cat diberi satu di dasar. */
  private normalizeLayers(layers: Layer[]): Layer[] {
    return layers.some((layer) => layer.kind === "paint")
      ? layers
      : [createPaintLayer(), ...layers];
  }

  private assignLayers(layers: Layer[]) {
    this.layers = this.normalizeLayers(layers);
    const paintIds = new Set<string>();
    for (const layer of this.layers) {
      if (layer.kind === "paint") {
        paintIds.add(layer.id);
        this.ensurePaintRaster(layer.id);
      } else if (layer.kind === "image" && layer.src) {
        this.ensureImage(layer.src);
      }
    }
    // Marks only describe layers still in the stack; snapshots restore their
    // own marks map on undo/redo.
    for (const id of [...this.paintMarks]) {
      if (!paintIds.has(id)) this.paintMarks.delete(id);
    }
    if (this.activePaintId && !paintIds.has(this.activePaintId)) this.activePaintId = null;
    this.evictUnusedImages();
    this.evictUnusedPaintRasters();
  }

  private rebuildFlat() {
    const { width, height } = this;
    this.belowCtx.clearRect(0, 0, width, height);
    this.aboveCtx.clearRect(0, 0, width, height);
    this.flatCtx.clearRect(0, 0, width, height);

    for (const layer of this.layers) this.drawLayer(this.flatCtx, layer);

    // While a brush/shape stroke is in progress, cache the stack below and
    // above its target paint layer so the live stroke can be inserted at the
    // exact layer position on every composite.
    if (this.strokeActive && this.strokePaintId) {
      const targetIndex = this.layers.findIndex(
        (layer) => layer.kind === "paint" && layer.id === this.strokePaintId,
      );
      if (targetIndex !== -1) {
        for (let i = 0; i < targetIndex; i += 1) {
          this.drawLayer(this.belowCtx, this.layers[i]);
        }
        for (let i = targetIndex + 1; i < this.layers.length; i += 1) {
          this.drawLayer(this.aboveCtx, this.layers[i]);
        }
      }
    }
  }

  // ------------------------------------------------------------- compositing

  private scheduleComposite() {
    if (this.disposed || this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.composite();
    });
  }

  private composite() {
    const ctx = this.outCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    const strokeTarget =
      this.strokeActive && !this.isDirectStroke() && this.strokePaintId
        ? (this.layers.find((layer) => layer.kind === "paint" && layer.id === this.strokePaintId) ??
          null)
        : null;

    if (strokeTarget) {
      ctx.drawImage(this.belowPaint, 0, 0);
      if (strokeTarget.visible) {
        // Merge the live stroke into the target layer at full alpha, then draw
        // that layer at its opacity so the preview matches the committed result.
        const raster = this.ensurePaintRaster(strokeTarget.id);
        const layerAlpha = Math.max(0, Math.min(1, strokeTarget.opacity));
        this.strokeLayerCtx.clearRect(0, 0, this.width, this.height);
        this.strokeLayerCtx.drawImage(raster.canvas, 0, 0);
        this.strokeLayerCtx.save();
        this.strokeLayerCtx.globalAlpha = this.strokeOpacity;
        this.strokeLayerCtx.drawImage(this.strokeCanvas, 0, 0);
        this.strokeLayerCtx.restore();
        ctx.save();
        ctx.globalAlpha = layerAlpha;
        ctx.drawImage(this.strokeLayer, 0, 0);
        ctx.restore();
      }
      ctx.drawImage(this.abovePaint, 0, 0);
    } else {
      ctx.drawImage(this.flat, 0, 0);
    }

    // Potong area kamera secara transparan dari panel cetak.
    if (this.maskShapes.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "#000";
      ctx.beginPath();
      const sx = this.width / this.panelWidth;
      const sy = this.height / this.panelHeight;
      for (const s of this.maskShapes) {
        const cx = (s.x / this.panelWidth + 0.5) * this.width;
        const cy = (0.5 - s.y / this.panelHeight) * this.height;
        const w = s.width * sx;
        const h = s.height * sy;
        const r = Math.min(s.radius * sx, w / 2, h / 2);
        roundedRectCanvasPath(ctx, cx - w / 2, cy - h / 2, w, h, r);
      }
      ctx.fill("nonzero");
      ctx.restore();
    }

    this.texture.needsUpdate = true;
    this.callbacks.onRender?.();
    this.renderListeners.forEach((listener) => listener());
  }

  // ---------------------------------------------------------------- history

  private snapshot(): HistoryEntry {
    const paints: Record<string, string> = {};
    const marks: Record<string, boolean> = {};
    for (const layer of this.layers) {
      if (layer.kind !== "paint") continue;
      paints[layer.id] = this.rasterPng(layer.id);
      marks[layer.id] = this.paintMarks.has(layer.id);
    }
    return {
      paints,
      layers: cloneLayers(this.layers),
      marks,
    };
  }

  /** Simpan kondisi saat ini ke riwayat (dipanggil setelah aksi selesai). */
  commit() {
    // A new commit supersedes any in-flight undo/redo restore; bump the token
    // so a late snapshot decode is skipped instead of overwriting newer state.
    this.restoreToken += 1;
    this.pendingIndex = null;
    this.history = this.history.slice(0, this.index + 1);
    this.history.push(this.snapshot());
    if (this.history.length > MAX_HISTORY) this.history.shift();
    this.index = this.history.length - 1;
    // The new snapshot may have dropped redo entries or shifted the oldest
    // entry out; release images only those discarded snapshots referenced.
    this.evictUnusedImages();
    this.callbacks.onHistory?.();
  }

  canUndo() {
    return this.index > 0;
  }

  canRedo() {
    return this.index < this.history.length - 1;
  }

  private decodeSnapshot(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Gagal memuat riwayat."));
      image.src = src;
    });
  }

  /**
   * Invariant: the history index advances only after the target snapshot has
   * decoded successfully. If decoding fails, index, canvas state, and layers
   * stay untouched so the history never desyncs from the applied snapshot.
   */
  private async restore(entry: HistoryEntry, token: number, targetIndex: number) {
    // Only decode paint rasters whose cached PNG differs from the snapshot;
    // unchanged layers already hold the exact pixels.
    const ids = Object.keys(entry.paints).filter((id) => {
      const raster = this.paintRasters.get(id);
      return !raster || raster.cachedPng !== entry.paints[id];
    });
    let decoded: [string, HTMLImageElement][];
    try {
      const images = await Promise.all(ids.map((id) => this.decodeSnapshot(entry.paints[id])));
      decoded = ids.map((id, index) => [id, images[index]]);
    } catch {
      // Failed decode: keep index/state unchanged so history stays in sync.
      if (token === this.restoreToken) this.pendingIndex = null;
      return false;
    }

    // A newer undo/redo, a commit, or a dispose superseded this restore while
    // the snapshot was decoding; skip stale state and callbacks without moving
    // the index.
    if (this.disposed || token !== this.restoreToken) return false;

    // A stroke started while the snapshot was decoding would keep painting on
    // (and could later restore a backup of) pixels that are replaced below.
    if (this.strokeActive) this.cancelStroke();

    this.index = targetIndex;
    this.pendingIndex = null;
    for (const [id, image] of decoded) {
      const raster = this.ensurePaintRaster(id);
      raster.ctx.clearRect(0, 0, this.width, this.height);
      raster.ctx.drawImage(image, 0, 0);
      raster.cachedPng = entry.paints[id];
    }
    this.paintMarks = new Set(Object.keys(entry.marks).filter((id) => entry.marks[id]));
    this.assignLayers(cloneLayers(entry.layers));
    this.rebuildFlat();
    this.scheduleComposite();
    this.callbacks.onHistory?.();
    this.callbacks.onLayers?.(cloneLayers(this.layers));
    return true;
  }

  async undo() {
    // The running stroke is not in history yet; undoing underneath it would
    // desync the raster from the snapshots.
    if (this.strokeActive) return false;
    const from = this.pendingIndex ?? this.index;
    if (from <= 0) return false;
    const targetIndex = from - 1;
    this.pendingIndex = targetIndex;
    const token = ++this.restoreToken;
    return this.restore(this.history[targetIndex], token, targetIndex);
  }

  async redo() {
    if (this.strokeActive) return false;
    const from = this.pendingIndex ?? this.index;
    if (from >= this.history.length - 1) return false;
    const targetIndex = from + 1;
    this.pendingIndex = targetIndex;
    const token = ++this.restoreToken;
    return this.restore(this.history[targetIndex], token, targetIndex);
  }

  // ---------------------------------------------------------------- painting

  /** Radius kuas dalam piksel kanvas. */
  private radiusFor(size: number) {
    return Math.max(1, size / 2);
  }

  /** Segmen garis lurus; digambar dua kali (cermin) bila simetri aktif. */
  private drawSegment(
    ctx: CanvasRenderingContext2D,
    from: { x: number; y: number },
    to: { x: number; y: number },
  ) {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    if (this.symmetry === "mirror-x") {
      ctx.beginPath();
      ctx.moveTo(this.width - from.x, from.y);
      ctx.lineTo(this.width - to.x, to.y);
      ctx.stroke();
    }
  }

  /** Titik penuh bulat (ujung goresan); versi cermin ikut digambar bila aktif. */
  private paintDot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (this.symmetry === "mirror-x") {
      ctx.beginPath();
      ctx.arc(this.width - x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Bentuk geometris (plus cermin bila simetri aktif). */
  private paintShape(
    ctx: CanvasRenderingContext2D,
    start: { x: number; y: number },
    end: { x: number; y: number },
    shape: StrokeShape,
  ) {
    this.drawShape(ctx, start, end, shape, false);
    if (this.symmetry === "mirror-x") this.drawShape(ctx, start, end, shape, true);
  }

  private drawShape(
    ctx: CanvasRenderingContext2D,
    start: { x: number; y: number },
    end: { x: number; y: number },
    shape: StrokeShape,
    mirrored: boolean,
  ) {
    // mirror-x: x' = width - x.
    const sx = mirrored ? this.width - start.x : start.x;
    const ex = mirrored ? this.width - end.x : end.x;
    const sy = start.y;
    const ey = end.y;

    if (shape.kind === "line") {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      return;
    }

    const x0 = Math.min(sx, ex);
    const x1 = Math.max(sx, ex);
    const y0 = Math.min(sy, ey);
    const y1 = Math.max(sy, ey);

    ctx.beginPath();
    if (shape.kind === "rect") {
      ctx.rect(x0, y0, x1 - x0, y1 - y0);
    } else {
      ctx.ellipse((sx + ex) / 2, (sy + ey) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0, 0, Math.PI * 2);
    }
    if (shape.mode === "fill") ctx.fill();
    else ctx.stroke();
  }

  /** Paint layer targeted by this stroke; resolved once at stroke start. */
  private strokeRaster(): PaintRaster | null {
    return this.strokePaintId ? this.ensurePaintRaster(this.strokePaintId) : null;
  }

  /** True when the active stroke edits the raster directly instead of the preview canvas. */
  private isDirectStroke(): boolean {
    return this.strokeErasing || this.strokeEffect === "smudge" || this.strokeEffect === "blur";
  }

  /** Scatter airbrush dots around a point; mirrors horizontally when symmetry is on. */
  private sprayAt(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    spacingBoost = 1,
  ) {
    // Dot count scales with the brush area so a large spray is visibly denser
    // than a small one, while tiny brushes still leave a visible spatter.
    const area = Math.max(4, Math.floor(radius * radius * 0.16 * spacingBoost));
    const count = Math.max(4, Math.min(140, area));
    const dotRadius = Math.max(0.55, radius * 0.055);
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      // Bias toward the centre with a soft falloff so edges look feathered.
      const dist = radius * Math.pow(Math.random(), 0.65) * 0.95;
      const px = x + Math.cos(angle) * dist;
      const py = y + Math.sin(angle) * dist;
      const r = dotRadius * (0.45 + Math.random() * 0.9);
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      if (this.symmetry === "mirror-x") {
        ctx.beginPath();
        ctx.arc(this.width - px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** Spray along a segment so fast pointer moves do not leave gaps. */
  private spraySegment(
    ctx: CanvasRenderingContext2D,
    from: { x: number; y: number },
    to: { x: number; y: number },
    radius: number,
  ) {
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const step = Math.max(1.5, radius * 0.35);
    const steps = Math.max(1, Math.ceil(dist / step));
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      this.sprayAt(
        ctx,
        from.x + (to.x - from.x) * t,
        from.y + (to.y - from.y) * t,
        radius,
        1 / steps,
      );
    }
  }

  /** Region of `radius` + `margin` around a dab, or null when the dab misses the canvas. */
  private patchRegion(x: number, y: number, radius: number, margin: number): PatchRegion | null {
    const half = Math.min(EFFECT_PATCH_SIZE / 2, Math.ceil(radius + margin));
    // Whole pixels keep repeated captures from resampling (and thus blurring).
    const region = { x: Math.round(x) - half, y: Math.round(y) - half, side: half * 2 };
    const misses =
      x + radius <= 0 || y + radius <= 0 || x - radius >= this.width || y - radius >= this.height;
    return misses ? null : region;
  }

  /**
   * Copy a region of the raster into a scratch patch, extending paint past its
   * borders. Returns false when the region holds no paintable pixel at all.
   */
  private capturePatch(
    ctx: CanvasRenderingContext2D,
    raster: PaintRaster,
    region: PatchRegion,
  ): boolean {
    const x0 = Math.max(0, region.x);
    const y0 = Math.max(0, region.y);
    const w = Math.min(this.width, region.x + region.side) - x0;
    const h = Math.min(this.height, region.y + region.side) - y0;
    ctx.clearRect(0, 0, EFFECT_PATCH_SIZE, EFFECT_PATCH_SIZE);
    if (w <= 0 || h <= 0) return false;
    ctx.drawImage(raster.canvas, x0, y0, w, h, x0 - region.x, y0 - region.y, w, h);
    return this.extendPatch(ctx, region);
  }

  /**
   * Fill patch pixels that have no paintable surface (outside the canvas or in
   * the camera cutout) with the nearest paintable pixel. Without this, blur and
   * smudge would pull transparency in and fade paint next to those borders.
   */
  private extendPatch(ctx: CanvasRenderingContext2D, region: PatchRegion): boolean {
    const { x: x0, y: y0, side } = region;
    const insideCanvas = x0 >= 0 && y0 >= 0 && x0 + side <= this.width && y0 + side <= this.height;
    const nearCutout = this.maskShapes.some((s) => {
      const cx = (s.x / this.panelWidth + 0.5) * this.width;
      const cy = (0.5 - s.y / this.panelHeight) * this.height;
      const hw = (s.width / this.panelWidth / 2) * this.width + CUTOUT_EDGE_GUARD;
      const hh = (s.height / this.panelHeight / 2) * this.height + CUTOUT_EDGE_GUARD;
      return cx + hw > x0 && cx - hw < x0 + side && cy + hh > y0 && cy - hh < y0 + side;
    });
    if (insideCanvas && !nearCutout) return true;

    const scratch = this.patchCCtx;
    scratch.clearRect(0, 0, EFFECT_PATCH_SIZE, EFFECT_PATCH_SIZE);
    scratch.drawImage(ctx.canvas, 0, 0);
    const image = scratch.getImageData(0, 0, side, side);
    const pixels = new Uint32Array(image.data.buffer);

    // Index of the nearest paintable pixel, propagated in two sweeps.
    const nearest = new Int32Array(side * side).fill(-1);
    let paintable = false;
    for (let y = 0; y < side; y += 1) {
      for (let x = 0; x < side; x += 1) {
        const px = x0 + x;
        const py = y0 + y;
        if (px < 0 || py < 0 || px >= this.width || py >= this.height) continue;
        if (nearCutout && this.isInMaskShapes(px + 0.5, py + 0.5, CUTOUT_EDGE_GUARD)) continue;
        nearest[y * side + x] = y * side + x;
        paintable = true;
      }
    }
    if (!paintable) return false;
    const distance = (source: number, x: number, y: number) =>
      Math.hypot((source % side) - x, Math.floor(source / side) - y);
    const adopt = (x: number, y: number, nx: number, ny: number) => {
      if (nx < 0 || ny < 0 || nx >= side || ny >= side) return;
      const candidate = nearest[ny * side + nx];
      if (candidate === -1) return;
      const at = y * side + x;
      const current = nearest[at];
      if (current === -1 || distance(candidate, x, y) < distance(current, x, y)) {
        nearest[at] = candidate;
      }
    };
    for (let y = 0; y < side; y += 1) {
      for (let x = 0; x < side; x += 1) {
        if (nearest[y * side + x] === y * side + x) continue;
        adopt(x, y, x - 1, y);
        adopt(x, y, x, y - 1);
      }
      for (let x = side - 1; x >= 0; x -= 1) {
        if (nearest[y * side + x] !== y * side + x) adopt(x, y, x + 1, y);
      }
    }
    for (let y = side - 1; y >= 0; y -= 1) {
      for (let x = side - 1; x >= 0; x -= 1) {
        if (nearest[y * side + x] === y * side + x) continue;
        adopt(x, y, x + 1, y);
        adopt(x, y, x, y + 1);
      }
      for (let x = 0; x < side; x += 1) {
        if (nearest[y * side + x] !== y * side + x) adopt(x, y, x - 1, y);
      }
    }
    for (let i = 0; i < nearest.length; i += 1) {
      if (nearest[i] !== i && nearest[i] !== -1) pixels[i] = pixels[nearest[i]];
    }

    scratch.putImageData(image, 0, 0);
    ctx.clearRect(0, 0, EFFECT_PATCH_SIZE, EFFECT_PATCH_SIZE);
    ctx.drawImage(this.patchC, 0, 0);
    return true;
  }

  /** Render the feathered round brush mask for a dab, centred in its canvas. */
  private updateBrushMask(radius: number, alpha: number) {
    const strength = Math.max(0, Math.min(1, alpha));
    const key = `${radius}/${strength}`;
    if (key === this.brushMaskKey) return;
    this.brushMaskKey = key;
    const ctx = this.brushMaskCtx;
    const center = EFFECT_PATCH_SIZE / 2;
    const gradient = ctx.createRadialGradient(center, center, 0, center, center, radius);
    gradient.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
    gradient.addColorStop(0.55, `rgba(0, 0, 0, ${strength})`);
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.clearRect(0, 0, EFFECT_PATCH_SIZE, EFFECT_PATCH_SIZE);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, EFFECT_PATCH_SIZE, EFFECT_PATCH_SIZE);
  }

  /**
   * Blend a patch into the raster through a feathered round brush. This is a
   * true mix (old * (1 - k) + patch * k), so transparency in the patch thins
   * paint out; plain source-over could only ever add paint.
   *
   * Both halves use the same 8-bit mask as `k`, so their rounding cancels out
   * and solid areas stay solid no matter how often they are brushed over.
   */
  private stampPatch(
    raster: PaintRaster,
    patch: CanvasRenderingContext2D,
    region: PatchRegion,
    radius: number,
    alpha: number,
  ) {
    const { x, y, side } = region;
    const maskOffset = (side - EFFECT_PATCH_SIZE) / 2;
    this.updateBrushMask(radius, alpha);

    patch.save();
    patch.globalCompositeOperation = "destination-in";
    patch.drawImage(this.brushMask, maskOffset, maskOffset);
    patch.restore();

    const ctx = raster.ctx;
    ctx.save();
    this.applyClip(ctx);
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(this.brushMask, x + maskOffset, y + maskOffset);
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(patch.canvas, 0, 0, side, side, x, y, side, side);
    ctx.restore();
  }

  /** Visit evenly spaced dab centres along a segment, excluding its start. */
  private forEachDab(
    from: { x: number; y: number },
    to: { x: number; y: number },
    step: number,
    visit: (x: number, y: number) => void,
  ) {
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / step));
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      visit(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
    }
  }

  /** Smudge dabs at (x, y): the main one plus its mirror when symmetry is on. */
  private smudgeSides(x: number, y: number) {
    const sides = [{ slot: 0 as 0 | 1, patch: this.patchACtx, x, y }];
    if (this.symmetry === "mirror-x") {
      sides.push({ slot: 1, patch: this.patchBCtx, x: this.width - x, y });
    }
    return sides;
  }

  /** Pick up the paint under the pointer so the next smudge dabs can drag it. */
  private loadSmudge(raster: PaintRaster, x: number, y: number, radius: number) {
    for (const side of this.smudgeSides(x, y)) {
      const region = this.patchRegion(side.x, side.y, radius, 1);
      this.smudgeLoaded[side.slot] =
        region !== null && this.capturePatch(side.patch, raster, region);
    }
  }

  /** Smudge: pull the pixels under the pointer along the stroke. */
  private smudgeSegment(
    from: { x: number; y: number },
    to: { x: number; y: number },
    radius: number,
    alpha: number,
  ) {
    const raster = this.strokeRaster();
    if (!raster) return;
    // Dabs sit close together because each one shifts the paint by its spacing.
    this.forEachDab(from, to, Math.max(1.5, radius * 0.12), (x, y) => {
      for (const side of this.smudgeSides(x, y)) {
        const region = this.patchRegion(side.x, side.y, radius, 1);
        if (region && this.smudgeLoaded[side.slot]) {
          this.stampPatch(raster, side.patch, region, radius, alpha * SMUDGE_CARRY);
        }
      }
      // Leaving the paintable area drops the carried paint; re-entering picks up anew.
      this.loadSmudge(raster, x, y, radius);
    });
    this.invalidatePaintRaster(this.strokePaintId);
    this.rebuildFlat();
  }

  /** Gaussian-blur `patchA` into `patchB`. */
  private blurPatch(side: number, sigma: number) {
    const ctx = this.patchBCtx;
    ctx.clearRect(0, 0, EFFECT_PATCH_SIZE, EFFECT_PATCH_SIZE);
    if (typeof ctx.filter === "string") {
      ctx.save();
      ctx.filter = `blur(${sigma.toFixed(2)}px)`;
      ctx.drawImage(this.patchA, 0, 0);
      ctx.restore();
      return;
    }
    // Safari has no canvas filters: resample through a tiny copy instead.
    const small = Math.max(2, Math.round(side / (sigma * 1.6)));
    const scratch = this.patchCCtx;
    scratch.clearRect(0, 0, EFFECT_PATCH_SIZE, EFFECT_PATCH_SIZE);
    scratch.imageSmoothingQuality = "high";
    scratch.drawImage(this.patchA, 0, 0, side, side, 0, 0, small, small);
    ctx.drawImage(this.patchC, 0, 0, small, small, 0, 0, side, side);
  }

  /** Blur: soften the pixels under the pointer with a blurred patch. */
  private blurSegment(
    from: { x: number; y: number },
    to: { x: number; y: number },
    radius: number,
    alpha: number,
  ) {
    const raster = this.strokeRaster();
    if (!raster) return;
    const sigma = Math.max(1, radius * BLUR_SIGMA_RATIO);
    this.forEachDab(from, to, Math.max(1.5, radius * 0.5), (x, y) => {
      const centers = this.symmetry === "mirror-x" ? [x, this.width - x] : [x];
      for (const cx of centers) {
        const region = this.patchRegion(cx, y, radius, sigma * 3);
        if (!region) continue;
        if (!this.capturePatch(this.patchACtx, raster, region)) continue;
        this.blurPatch(region.side, sigma);
        this.stampPatch(raster, this.patchBCtx, region, radius, alpha);
      }
    });
    this.invalidatePaintRaster(this.strokePaintId);
    this.rebuildFlat();
  }

  beginStroke(x: number, y: number, options: StrokeOptions) {
    // Defense in depth: the overlay also blocks this and shows a toast.
    const target = this.getActivePaintLayer();
    if (!target || !target.visible || target.locked) return;
    this.strokePaintId = target.id;
    this.strokeActive = true;
    this.strokeOpacity = options.opacity;
    this.strokeErasing = options.erase;
    this.strokeMoved = false;
    this.eraseBackupActive = false;
    this.strokeShape = options.shape ?? null;
    this.strokeEffect = options.effect ?? null;
    this.strokeStart = { x, y };

    const ctx = this.strokeCtx;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.save();
    this.applyClip(ctx);
    ctx.strokeStyle = options.color;
    ctx.fillStyle = options.color;
    ctx.lineWidth = options.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const radius = this.radiusFor(options.size);

    if (this.strokeEffect === "spray") {
      this.sprayAt(ctx, x, y, radius);
    } else if (!this.strokeShape && !this.strokeEffect) {
      // Alat bentuk dimulai dari titik pointer lalu ukurannya ditarik; jangan
      // menggambar pratinjau berukuran nol (mis. titik pada garis) saat klik.
      this.paintDot(ctx, x, y, radius);
    }
    ctx.restore();

    if (this.isDirectStroke() && !this.strokeShape) {
      // Eraser/blur/smudge modify the raster immediately; snapshot it first so
      // cancelStroke can restore the exact pre-stroke state.
      const raster = this.strokeRaster();
      if (raster) {
        this.eraseBackupCtx.clearRect(0, 0, this.width, this.height);
        this.eraseBackupCtx.drawImage(raster.canvas, 0, 0);
        this.eraseBackupActive = true;
        if (this.strokeEffect === "smudge") {
          this.loadSmudge(raster, x, y, radius);
        } else if (this.strokeEffect === "blur") {
          this.blurSegment({ x, y }, { x, y }, radius, options.opacity);
        } else {
          this.eraseDot(x, y, options.size);
        }
      }
    }

    this.lastPoint = { x, y };
    this.rebuildFlat();
    this.composite();
  }

  private eraseDot(x: number, y: number, size: number) {
    const raster = this.strokeRaster();
    if (!raster) return;
    const ctx = raster.ctx;
    ctx.save();
    this.applyClip(ctx);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    this.paintDot(ctx, x, y, this.radiusFor(size));
    ctx.restore();
    this.invalidatePaintRaster(this.strokePaintId);
  }

  extendStroke(x: number, y: number, options: StrokeOptions) {
    if (!this.strokeActive) return;
    this.strokeMoved = true;
    const last = this.lastPoint ?? { x, y };

    if (this.strokeShape && this.strokeStart) {
      // Bentuk: pratinjau digambar ulang penuh dari titik awal ke posisi kini.
      const ctx = this.strokeCtx;
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.save();
      this.applyClip(ctx);
      ctx.strokeStyle = options.color;
      ctx.fillStyle = options.color;
      ctx.lineWidth = options.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      this.paintShape(ctx, this.strokeStart, { x, y }, this.strokeShape);
      ctx.restore();

      this.lastPoint = { x, y };
      this.composite();
      return;
    }

    if (this.strokeEffect === "smudge" || this.strokeEffect === "blur") {
      const radius = this.radiusFor(options.size);
      if (this.strokeEffect === "smudge") {
        this.smudgeSegment(last, { x, y }, radius, options.opacity);
      } else {
        this.blurSegment(last, { x, y }, radius, options.opacity);
      }
      this.lastPoint = { x, y };
      this.composite();
      return;
    }

    if (this.strokeEffect === "spray") {
      const ctx = this.strokeCtx;
      ctx.save();
      this.applyClip(ctx);
      ctx.fillStyle = options.color;
      this.spraySegment(ctx, last, { x, y }, this.radiusFor(options.size));
      ctx.restore();
      this.lastPoint = { x, y };
      this.composite();
      return;
    }

    if (options.erase) {
      const raster = this.strokeRaster();
      if (!raster) return;
      const ctx = raster.ctx;
      ctx.save();
      this.applyClip(ctx);
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = options.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      this.drawSegment(ctx, last, { x, y });
      ctx.restore();
      this.invalidatePaintRaster(this.strokePaintId);
      this.rebuildFlat();
    } else {
      const ctx = this.strokeCtx;
      ctx.save();
      this.applyClip(ctx);
      ctx.strokeStyle = options.color;
      ctx.lineWidth = options.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      this.drawSegment(ctx, last, { x, y });
      ctx.restore();
    }

    this.lastPoint = { x, y };
    this.composite();
  }

  endStroke() {
    if (!this.strokeActive) return;
    if (this.strokeEffect === "smudge" && !this.strokeMoved) {
      // Smudge only moves paint when dragged; a click must not add history.
      this.cancelStroke();
      return;
    }
    this.strokeActive = false;
    this.eraseBackupActive = false;
    this.lastPoint = null;
    const wasShape = this.strokeShape !== null;
    const directEffect =
      this.strokeErasing || this.strokeEffect === "smudge" || this.strokeEffect === "blur";
    this.strokeShape = null;
    this.strokeEffect = null;
    this.strokeStart = null;
    const targetId = this.strokePaintId;
    const raster = this.strokeRaster();
    this.strokePaintId = null;

    // Eraser, smudge and blur cannot add paint to an empty layer.
    if (!directEffect && targetId) this.paintMarks.add(targetId);
    this.invalidatePaintRaster(targetId);

    if (raster) {
      if (directEffect) {
        if (wasShape && this.strokeErasing) {
          // Bentuk penghapus: area pratinjau dihapus sekaligus di akhir goresan.
          const ctx = raster.ctx;
          ctx.save();
          this.applyClip(ctx);
          ctx.globalCompositeOperation = "destination-out";
          ctx.drawImage(this.strokeCanvas, 0, 0);
          ctx.restore();
        }
      } else {
        const ctx = raster.ctx;
        ctx.save();
        ctx.globalAlpha = this.strokeOpacity;
        ctx.drawImage(this.strokeCanvas, 0, 0);
        ctx.restore();
      }
    }

    this.strokeCtx.clearRect(0, 0, this.width, this.height);
    this.rebuildFlat();
    this.composite();
    this.commit();
  }

  cancelStroke() {
    if (!this.strokeActive) return;
    const restoreBase = this.eraseBackupActive;
    this.strokeActive = false;
    this.eraseBackupActive = false;
    this.lastPoint = null;
    this.strokeShape = null;
    this.strokeEffect = null;
    this.strokeStart = null;
    const targetId = this.strokePaintId;
    this.strokePaintId = null;
    this.strokeCtx.clearRect(0, 0, this.width, this.height);
    if (restoreBase && targetId) {
      const raster = this.ensurePaintRaster(targetId);
      raster.ctx.clearRect(0, 0, this.width, this.height);
      raster.ctx.drawImage(this.eraseBackup, 0, 0);
      this.invalidatePaintRaster(targetId);
    }
    this.rebuildFlat();
    this.composite();
  }

  // ------------------------------------------------------------ fill & pick

  /** Isi area dengan warna. Koordinat UV (0..1, v=0 di bawah). */
  fill(u: number, v: number, color: string, tolerance = 40) {
    const targetLayer = this.getActivePaintLayer();
    if (!targetLayer || !targetLayer.visible || targetLayer.locked) return false;
    const targetRaster = this.ensurePaintRaster(targetLayer.id);
    const w = this.width;
    const h = this.height;
    const startX = Math.min(w - 1, Math.max(0, Math.floor(u * w)));
    const startY = Math.min(h - 1, Math.max(0, Math.floor((1 - v) * h)));
    if (this.isExcluded(startX, startY)) return false;

    const imageData = targetRaster.ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const startIndex = (startY * w + startX) * 4;
    const target = [
      data[startIndex],
      data[startIndex + 1],
      data[startIndex + 2],
      data[startIndex + 3],
    ];
    const fillColor = hexToRgb(color);

    const matches = (index: number) => {
      const p = index * 4;
      return (
        Math.abs(data[p] - target[0]) <= tolerance &&
        Math.abs(data[p + 1] - target[1]) <= tolerance &&
        Math.abs(data[p + 2] - target[2]) <= tolerance &&
        Math.abs(data[p + 3] - target[3]) <= tolerance
      );
    };

    const noop =
      Math.abs(fillColor.r - target[0]) <= 2 &&
      Math.abs(fillColor.g - target[1]) <= 2 &&
      Math.abs(fillColor.b - target[2]) <= 2 &&
      target[3] === 255;
    if (noop) return false;

    const paint = (index: number) => {
      const p = index * 4;
      data[p] = fillColor.r;
      data[p + 1] = fillColor.g;
      data[p + 2] = fillColor.b;
      data[p + 3] = 255;
    };

    // Each pixel may be painted at most once. A fill color that is within the
    // tolerance of the target color still satisfies `matches()` after painting,
    // so without this mask adjacent rows would be re-pushed indefinitely.
    // 0 = unvisited, 1 = painted, 2 = excluded (skipped).
    const visited = new Uint8Array(w * h);
    const stack: number[] = [startX, startY];
    let changed = false;

    while (stack.length > 0) {
      const seedY = stack.pop() as number;
      const seedX = stack.pop() as number;
      if (seedY < 0 || seedY >= h || seedX < 0 || seedX >= w) continue;
      const rowBase = seedY * w;
      const seedIndex = rowBase + seedX;
      if (visited[seedIndex] !== 0 || !matches(seedIndex)) continue;

      // Expand the seed to the full contiguous matching span on this row.
      let left = seedX;
      while (left > 0) {
        const prev = rowBase + left - 1;
        if (visited[prev] !== 0 || !matches(prev)) break;
        left -= 1;
      }
      let right = seedX;
      while (right < w - 1) {
        const next = rowBase + right + 1;
        if (visited[next] !== 0 || !matches(next)) break;
        right += 1;
      }

      for (let i = left; i <= right; i += 1) {
        const index = rowBase + i;
        if (visited[index] !== 0) continue;
        if (this.isExcluded(i, seedY)) {
          visited[index] = 2;
          continue;
        }
        visited[index] = 1;
        paint(index);
        changed = true;
      }

      // Push one seed per contiguous matching run on the rows above and below,
      // only where this span actually painted a pixel. This keeps the fill
      // O(area) instead of re-queuing every pixel of the span.
      for (let ny = seedY - 1; ny <= seedY + 1; ny += 2) {
        if (ny < 0 || ny >= h) continue;
        const neighborBase = ny * w;
        let inRun = false;
        for (let i = left; i <= right; i += 1) {
          const neighbor = neighborBase + i;
          const canSeed =
            visited[rowBase + i] === 1 && visited[neighbor] === 0 && matches(neighbor);
          if (!canSeed) {
            inRun = false;
            continue;
          }
          if (!inRun) {
            stack.push(i, ny);
            inRun = true;
          }
        }
      }
    }

    if (!changed) return false;

    targetRaster.ctx.putImageData(imageData, 0, 0);
    this.invalidatePaintRaster(targetLayer.id);
    this.paintMarks.add(targetLayer.id);
    this.rebuildFlat();
    this.composite();
    this.commit();
    return true;
  }

  /** Ambil warna tampilan pada titik UV. */
  pick(u: number, v: number): string | null {
    const x = Math.min(this.width - 1, Math.max(0, Math.floor(u * this.width)));
    const y = Math.min(this.height - 1, Math.max(0, Math.floor((1 - v) * this.height)));
    const data = this.flatCtx.getImageData(x, y, 1, 1).data;
    if (data[3] === 0) return null;
    const to = (n: number) => n.toString(16).padStart(2, "0");
    return `#${to(data[0])}${to(data[1])}${to(data[2])}`;
  }

  // -------------------------------------------------------------- utilities

  /**
   * Menyinkronkan layer dari UI ke mesin tanpa menambah entri riwayat.
   * Dipakai saat pengguna sedang menggeser/mengubah slider supaya
   * pratinjau langsung terlihat tetapi riwayat tidak banjir.
   */
  syncLayers(layers: Layer[]) {
    this.assignLayers(layers);
    this.rebuildFlat();
    this.scheduleComposite();
  }

  /** Menyimpan kondisi layer ke riwayat (dipanggil sekali saat aksi selesai). */
  commitLayers(layers: Layer[]) {
    this.syncLayers(layers);
    this.commit();
  }

  /**
   * Clear raster paint. With no paint layer selected (the legacy "Clear
   * Painting" action) every paint layer's raster is cleared; pass an id to
   * clear just one layer.
   */
  clearPaint(layerId?: string) {
    const clearId = (id: string) => {
      const raster = this.ensurePaintRaster(id);
      raster.ctx.clearRect(0, 0, this.width, this.height);
      this.invalidatePaintRaster(id);
      this.paintMarks.delete(id);
    };
    if (layerId) {
      if (!this.layers.some((layer) => layer.kind === "paint" && layer.id === layerId)) return;
      clearId(layerId);
    } else {
      for (const layer of this.layers) {
        if (layer.kind === "paint") clearId(layer.id);
      }
    }
    this.rebuildFlat();
    this.composite();
    this.commit();
  }

  // -------------------------------------------------------------- project IO

  /** Detect non-transparent pixels in a raster canvas (used after loading a project). */
  private static hasRasterPixels(ctx: CanvasRenderingContext2D, width: number, height: number) {
    const data = ctx.getImageData(0, 0, width, height).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] !== 0) return true;
    }
    return false;
  }

  /** Serialize the current project: ordered layers, per-layer paint rasters, and casing meta. */
  serializeProject(meta: ProjectMeta): ProjectFile {
    const paints: Record<string, string> = {};
    for (const layer of this.layers) {
      if (layer.kind === "paint") paints[layer.id] = this.rasterPng(layer.id);
    }
    // Keep `base` as the primary paint layer's PNG so older readers still see
    // a valid v3 project with a single paint layer.
    const primaryId =
      this.layers.find((layer) => layer.kind === "paint" && layer.id === PAINT_LAYER_ID)?.id ??
      this.layers.find((layer) => layer.kind === "paint")?.id;
    return {
      version: PROJECT_VERSION,
      base: primaryId ? paints[primaryId] : "",
      layers: cloneLayers(this.layers),
      paints,
      meta: { ...meta },
    };
  }

  /**
   * Load a project from untrusted data with strict validation. Returns false
   * (leaving the canvas and layers unchanged) for invalid structure. Versions
   * 1, 2, 3 and 4 are supported; casing metadata (`meta`) is validated by the
   * caller for versions 3 and 4.
   *
   * With `resetHistory` the loaded state becomes the oldest undo step, so undo
   * cannot go back to whatever was on the canvas before (used for drafts).
   */
  async loadFromProject(
    data: unknown,
    { resetHistory = false }: { resetHistory?: boolean } = {},
  ): Promise<boolean> {
    if (typeof data !== "object" || data === null || Array.isArray(data)) return false;
    const version = getProjectVersion(data);
    if (version === null) return false;
    const obj = data as Record<string, unknown>;
    if (typeof obj.base !== "string" || !obj.base.startsWith("data:image/png;base64,")) {
      return false;
    }
    if (!Array.isArray(obj.layers)) return false;

    // Versi 1 belum punya layer cat; sisipkan di dasar agar kompatibel.
    const rawLayers = sanitizeLayers(obj.layers, version >= 2);
    // Legacy v1-v3 projects only ever had one paint layer. Keep the first one,
    // drop any extra paint entries, and normalize its id to the reserved
    // default so `base` maps to it exactly as before. Version 4 supports
    // multiple paint layers with their own ids.
    let layers = rawLayers;
    if (version < 4) {
      let kept = false;
      layers = [];
      for (const layer of rawLayers) {
        if (layer.kind !== "paint") {
          layers.push(layer);
          continue;
        }
        if (kept) continue;
        kept = true;
        layers.push({ ...layer, id: PAINT_LAYER_ID });
      }
      if (!kept) layers.unshift(createPaintLayer());
    }
    const loaded = await loadImageElement(obj.base);
    if (!loaded || this.disposed) return false;
    // Semua versi memakai dimensi kanvas yang sama; tolak ukuran lain agar
    // mapping UV tetap benar.
    if (loaded.naturalWidth !== this.width || loaded.naturalHeight !== this.height) return false;

    // Optional per-paint-layer PNG map (multi-paint-layer projects). Any
    // paint layer without an entry falls back to `base` only for the primary
    // layer; extra paint layers without an entry start empty.
    const rawPaints = obj.paints;
    const layerById = new Map(layers.filter((l) => l.kind === "paint").map((l) => [l.id, l]));
    const decodedPaints = new Map<string, HTMLImageElement>();
    const paintSources = new Map<string, string>();
    if (typeof rawPaints === "object" && rawPaints !== null && !Array.isArray(rawPaints)) {
      const record = rawPaints as Record<string, unknown>;
      for (const id of Object.keys(record)) {
        if (!layerById.has(id)) continue;
        const src = record[id];
        if (typeof src !== "string" || !src.startsWith("data:image/png;base64,")) continue;
        paintSources.set(id, src);
      }
    }
    // Legacy v1-v3 projects store a single paint raster in `base`; map it to
    // the primary paint layer. Version 4+ projects store one PNG per paint
    // layer id in `paints`, so any other paint layer without an entry starts
    // empty instead of inheriting `base`.
    const primaryPaint =
      layers.find((l) => l.kind === "paint" && l.id === PAINT_LAYER_ID) ??
      layers.find((l) => l.kind === "paint");
    if (primaryPaint && !paintSources.has(primaryPaint.id)) {
      paintSources.set(primaryPaint.id, obj.base);
    }
    for (const [id, src] of paintSources) {
      const image = src === obj.base ? loaded : await loadImageElement(src);
      if (!image || image.naturalWidth !== this.width || image.naturalHeight !== this.height) {
        if (this.disposed) return false;
        continue;
      }
      decodedPaints.set(id, image);
    }
    if (this.disposed) return false;

    if (this.strokeActive) this.cancelStroke();

    const nextMarks = new Set<string>();
    for (const layer of layerById.values()) {
      const raster = this.ensurePaintRaster(layer.id);
      raster.ctx.clearRect(0, 0, this.width, this.height);
      const image = decodedPaints.get(layer.id);
      if (image) raster.ctx.drawImage(image, 0, 0);
      raster.cachedPng = image ? paintSources.get(layer.id) : undefined;
      if (PaintEngine.hasRasterPixels(raster.ctx, this.width, this.height)) {
        nextMarks.add(layer.id);
      }
    }
    this.paintMarks = nextMarks;
    this.assignLayers(layers);
    this.rebuildFlat();
    this.composite();
    if (resetHistory) {
      this.history = [];
      this.index = -1;
    }
    this.commit();
    this.callbacks.onLayers?.(cloneLayers(this.layers));
    return true;
  }

  /**
   * Flattened design as a PNG data URL. Layers are drawn again at the output
   * size instead of enlarging the preview, so text and images stay sharp in
   * 2x and print exports; only paint rasters are limited to canvas resolution.
   */
  exportDataUrl(options: DesignExportOptions = {}): string {
    const scale = options.scale && options.scale > 0 ? options.scale : 1;
    const width = Math.max(1, Math.round(options.width ?? this.width * scale));
    const height = Math.max(1, Math.round(options.height ?? this.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    if (options.background) {
      ctx.fillStyle = options.background;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.save();
    ctx.scale(width / this.width, height / this.height);
    for (const layer of this.layers) this.drawLayer(ctx, layer);
    ctx.restore();

    // Neither the artwork nor a solid background may cover the camera cutout.
    if (this.maskShapes.length > 0) {
      const sx = width / this.panelWidth;
      const sy = height / this.panelHeight;
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "#000";
      ctx.beginPath();
      for (const s of this.maskShapes) {
        const cx = (s.x / this.panelWidth + 0.5) * width;
        const cy = (0.5 - s.y / this.panelHeight) * height;
        const w = s.width * sx;
        const h = s.height * sy;
        const r = Math.min(s.radius * sx, w / 2, h / 2);
        roundedRectCanvasPath(ctx, cx - w / 2, cy - h / 2, w, h, r);
      }
      ctx.fill("nonzero");
      ctx.restore();
    }

    try {
      return canvas.toDataURL("image/png");
    } catch {
      return "";
    }
  }

  /** Pratinjau kanvas datar (untuk panel editor cetak). */
  getPreviewCanvas(): HTMLCanvasElement {
    return this.output;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    // Invalidate in-flight undo/redo restores and project loads so late
    // decodes cannot touch released canvases or fire callbacks.
    this.restoreToken += 1;
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
    // Release React closures held by callbacks and render subscriptions.
    this.renderListeners.clear();
    this.callbacks = {};
    // Drop pending image decode handlers so no callback runs after dispose,
    // then release the cached decoded bitmaps and history snapshots.
    for (const img of this.images.values()) {
      img.onload = null;
      img.onerror = null;
    }
    this.images.clear();
    this.history = [];
    this.index = 0;
    this.texture.dispose();
    // Zeroing the canvases releases their backing bitmaps immediately.
    for (const raster of this.paintRasters.values()) {
      raster.canvas.width = 0;
      raster.canvas.height = 0;
    }
    this.paintRasters.clear();
    for (const canvas of [
      this.flat,
      this.output,
      this.strokeCanvas,
      this.strokeLayer,
      this.belowPaint,
      this.abovePaint,
      this.eraseBackup,
    ]) {
      canvas.width = 0;
      canvas.height = 0;
    }
    for (const patch of [this.patchA, this.patchB, this.patchC, this.brushMask]) {
      patch.width = 0;
      patch.height = 0;
    }
  }
}

/* ----------------------------------------------------------- project helpers */

/** Tambahkan path rounded-rect ke context 2D (tanpa memulai/menutup path luar). */
function roundedRectCanvasPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

/** Batas jumlah layer yang diterima dari file proyek. */
const MAX_PROJECT_LAYERS = 100;

/** Muat data URL gambar; resolve null bila gagal. */
function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** Angka terverifikasi dalam rentang, atau fallback bila bukan angka. */
function safeNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/** Boolean terverifikasi, atau fallback. */
function safeBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/**
 * Sanitasi satu layer dari file proyek. Field tak dikenal dibuang, angka
 * di-clamp ke rentang wajar, `src` hanya boleh data URL gambar; layer yang
 * bentuknya tidak valid dikembalikan null (dibuang).
 */
function sanitizeLayer(
  raw: unknown,
  index: number,
  seenIds: Set<string>,
  allowPaint: boolean,
): Layer | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;

  const kind =
    r.kind === "image" || r.kind === "text" || (allowPaint && r.kind === "paint") ? r.kind : null;
  if (!kind) return null;

  const rawId = typeof r.id === "string" ? r.id.trim().slice(0, 80) : "";

  if (kind === "paint") {
    // Multiple paint layers are supported. The reserved default id stays
    // stable for the built-in paint layer; any extra paint layer keeps its own
    // sanitized unique id so its raster maps to the right entry.
    let id = rawId || PAINT_LAYER_ID;
    if (seenIds.has(id)) {
      let suffix = index;
      id = `${(rawId || PAINT_LAYER_ID).slice(0, 72)}-${suffix}`;
      while (seenIds.has(id)) {
        suffix += 1;
        id = `${(rawId || PAINT_LAYER_ID).slice(0, 72)}-${suffix}`;
      }
    }
    seenIds.add(id);
    return {
      id,
      kind: "paint",
      // Keep a blank stored name empty on extra layers so the UI localizes and
      // numbers them; the legacy default keeps its historical "Paint" literal.
      name:
        typeof r.name === "string" && r.name.trim()
          ? r.name.slice(0, 80)
          : id === PAINT_LAYER_ID
            ? "Paint"
            : "",
      visible: safeBoolean(r.visible, true),
      locked: safeBoolean(r.locked, false),
      x: 0.5,
      y: 0.5,
      width: 1,
      rotation: 0,
      opacity: safeNumber(r.opacity, 0, 1, 1),
      flipX: false,
    };
  }

  if (!rawId) return null;
  // Non-paint layers must not claim a reserved paint id; also keep every
  // other id unique so React keys, selection, and history target one layer.
  let id = rawId;
  if (rawId === PAINT_LAYER_ID || seenIds.has(rawId)) {
    let suffix = index;
    id = `${rawId.slice(0, 72)}-${suffix}`;
    while (seenIds.has(id)) {
      suffix += 1;
      id = `${rawId.slice(0, 72)}-${suffix}`;
    }
  }
  seenIds.add(id);

  // Keep a blank stored name empty: the UI derives a localized label from the
  // layer kind, so the engine never embeds a specific language.
  const name = typeof r.name === "string" && r.name.trim() ? r.name.slice(0, 80) : "";

  const layer: Layer = {
    id,
    kind,
    name,
    visible: safeBoolean(r.visible, true),
    locked: safeBoolean(r.locked, false),
    x: safeNumber(r.x, -2, 3, 0.5),
    y: safeNumber(r.y, -2, 3, 0.5),
    width: safeNumber(r.width, 0.01, 4, 0.6),
    rotation: safeNumber(r.rotation, -3600, 3600, 0),
    opacity: safeNumber(r.opacity, 0, 1, 1),
    flipX: safeBoolean(r.flipX, false),
  };

  if (kind === "image") {
    // Hanya data URL gambar yang diterima (bukan URL eksternal).
    if (typeof r.src !== "string" || !/^data:image\//.test(r.src)) return null;
    layer.src = r.src;
    layer.aspect = safeNumber(r.aspect, 0.05, 20, 1);
    return layer;
  }

  // Layer teks: fontFamily disaring ketat karena disisipkan ke ctx.font.
  const family =
    typeof r.fontFamily === "string" ? r.fontFamily.replace(/[^A-Za-z0-9 ,_-]/g, "").trim() : "";
  layer.text = typeof r.text === "string" ? r.text.slice(0, 500) : "";
  layer.fontSize = Math.round(safeNumber(r.fontSize, TEXT_FONT_SIZE.min, TEXT_FONT_SIZE.max, 64));
  layer.fontFamily = family || "system-ui, sans-serif";
  layer.fontWeight = Math.round(safeNumber(r.fontWeight, 100, 900, 800));
  layer.color = typeof r.color === "string" && isHexColor(r.color) ? r.color : "#ffffff";
  layer.align =
    r.align === "left" || r.align === "right" || r.align === "center" ? r.align : "center";
  return layer;
}

/** Sanitasi seluruh daftar layer proyek (batasi jumlah, buang yang invalid). */
function sanitizeLayers(raw: unknown[], allowPaint: boolean): Layer[] {
  const seenIds = new Set<string>();
  const layers: Layer[] = [];
  let paintCount = 0;
  for (const item of raw.slice(0, MAX_PROJECT_LAYERS)) {
    const layer = sanitizeLayer(item, layers.length, seenIds, allowPaint);
    if (!layer) continue;
    if (layer.kind === "paint") paintCount += 1;
    layers.push(layer);
  }
  // Legacy v1 files (and any stack without a paint layer) get a default paint
  // layer at the bottom.
  if (paintCount === 0) layers.unshift(createPaintLayer());
  return layers;
}
