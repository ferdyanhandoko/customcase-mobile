import * as THREE from "three";
import { hexToRgb, isHexColor } from "./color";
import { TEXT_FONT_SIZE } from "./constants";
import { createPaintLayer, PAINT_LAYER_ID } from "./paint-layer";
import { measureTextLayer } from "./text-metrics";
import { getProjectVersion, PROJECT_VERSION, type ProjectFile, type ProjectMeta } from "./project";
import type { Layer, ShapeMode, SymmetryMode } from "./types";

/** Bentuk geometris untuk alat line/rect/ellipse. */
export type StrokeShape = {
  kind: "line" | "rect" | "ellipse";
  /** "stroke" = outline se tebal kuas, "fill" = terisi penuh warna. */
  mode: ShapeMode;
};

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
  base: string;
  layers: Layer[];
  /** Whether the base canvas had any non-transparent pixels at snapshot time. */
  hasPaint: boolean;
};

type EngineCallbacks = {
  onRender?: () => void;
  onHistory?: () => void;
  /** Dipanggil saat riwayat memulihkan layer (undo/redo). */
  onLayers?: (layers: Layer[]) => void;
};

/** Batas langkah undo agar pemakaian memori tetap wajar. */
const MAX_HISTORY = 24;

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
 * Mesin lukis untuk permukaan casing.
 *
 * Arsitektur tiga lapis kanvas:
 *  - `base`  : coretan raster (kuas & penghapus) — sumber data fill/picker.
 *  - `flat`  : `base` + seluruh layer gambar/teks (cache, dihitung ulang
 *              hanya saat isi berubah).
 *  - `output`: `flat` + goresan yang sedang berjalan, dipakai sebagai
 *              `CanvasTexture` untuk model 3D.
 *
 * Dengan begitu, pratinjau goresan tidak perlu mengorbankan kualitas
 * (opasitas kuas diterapkan sekali per goresan, bukan per segmen).
 */
export class PaintEngine {
  readonly width: number;
  readonly height: number;

  readonly base: HTMLCanvasElement;
  readonly output: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;

  private readonly flat: HTMLCanvasElement;
  private readonly strokeCanvas: HTMLCanvasElement;
  /** Cache layer di bawah & di atas layer cat agar urutan compositing akurat. */
  private readonly belowPaint: HTMLCanvasElement;
  private readonly abovePaint: HTMLCanvasElement;
  /** Backup dasar cat sebelum goresan penghapus mulai (untuk cancelStroke). */
  private readonly eraseBackup: HTMLCanvasElement;

  private readonly baseCtx: CanvasRenderingContext2D;
  private readonly flatCtx: CanvasRenderingContext2D;
  private readonly strokeCtx: CanvasRenderingContext2D;
  private readonly outCtx: CanvasRenderingContext2D;
  private readonly belowCtx: CanvasRenderingContext2D;
  private readonly aboveCtx: CanvasRenderingContext2D;
  private readonly eraseBackupCtx: CanvasRenderingContext2D;

  private layers: Layer[] = [createPaintLayer()];
  private readonly images = new Map<string, HTMLImageElement>();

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
  /** Conservative flag: true when the paint layer may contain raster content. */
  private paintMarks = false;
  /** Set by `dispose()`; blocks late async image decodes/restores and re-disposal. */
  private disposed = false;

  private strokeActive = false;
  private strokeOpacity = 1;
  private strokeErasing = false;
  /** True while `eraseBackup` holds the base state before an active eraser stroke. */
  private eraseBackupActive = false;
  private lastPoint: { x: number; y: number } | null = null;
  /** Bentuk yang sedang digambar (null = kuas bebas). */
  private strokeShape: StrokeShape | null = null;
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

    this.base = document.createElement("canvas");
    this.flat = document.createElement("canvas");
    this.output = document.createElement("canvas");
    this.strokeCanvas = document.createElement("canvas");
    this.belowPaint = document.createElement("canvas");
    this.abovePaint = document.createElement("canvas");
    this.eraseBackup = document.createElement("canvas");

    for (const canvas of [
      this.base,
      this.flat,
      this.output,
      this.strokeCanvas,
      this.belowPaint,
      this.abovePaint,
      this.eraseBackup,
    ]) {
      canvas.width = width;
      canvas.height = height;
    }

    this.baseCtx = this.getCtx(this.base);
    this.flatCtx = this.getCtx(this.flat);
    this.outCtx = this.getCtx(this.output);
    this.strokeCtx = this.getCtx(this.strokeCanvas);
    this.belowCtx = this.getCtx(this.belowPaint);
    this.aboveCtx = this.getCtx(this.abovePaint);
    this.eraseBackupCtx = this.getCtx(this.eraseBackup);

    this.texture = new THREE.CanvasTexture(this.output);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = true;

    this.history = [this.snapshot()];
    this.composite();
  }

  // ---------------------------------------------------------------- helpers

  private getCtx(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const ctx = canvas.getContext("2d");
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

  private isInMaskShapes(x: number, y: number): boolean {
    const sx = this.width / this.panelWidth;
    const sy = this.height / this.panelHeight;
    for (const s of this.maskShapes) {
      const cx = (s.x / this.panelWidth + 0.5) * this.width;
      const cy = (0.5 - s.y / this.panelHeight) * this.height;
      const hw = (s.width * sx) / 2;
      const hh = (s.height * sy) / 2;
      const r = Math.min(s.radius * sx, hw, hh);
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

  /** Whether the paint layer is currently visible in the layer stack. */
  isPaintLayerVisible(): boolean {
    const paint = this.layers.find((layer) => layer.kind === "paint");
    return paint ? paint.visible : true;
  }

  /** Whether the raster paint base may contain any strokes/fill content. */
  hasPaintContent(): boolean {
    return this.paintMarks;
  }

  setLayers(layers: Layer[]) {
    this.assignLayers(layers);
    this.rebuildFlat();
    this.scheduleComposite();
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
    if (!layer.visible || layer.kind === "paint") return;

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
    for (const layer of this.layers) {
      if (layer.kind === "image" && layer.src) this.ensureImage(layer.src);
    }
    this.evictUnusedImages();
  }

  private rebuildFlat() {
    const { width, height } = this;
    this.belowCtx.clearRect(0, 0, width, height);
    this.aboveCtx.clearRect(0, 0, width, height);
    this.flatCtx.clearRect(0, 0, width, height);

    const paintIndex = this.layers.findIndex((layer) => layer.kind === "paint");
    if (paintIndex === -1) {
      // Pengaman untuk data lama: cat selalu berada di lapisan paling dasar.
      this.flatCtx.drawImage(this.base, 0, 0);
      for (const layer of this.layers) this.drawLayer(this.flatCtx, layer);
      return;
    }

    for (let i = 0; i < paintIndex; i += 1) {
      this.drawLayer(this.belowCtx, this.layers[i]);
    }
    for (let i = paintIndex + 1; i < this.layers.length; i += 1) {
      this.drawLayer(this.aboveCtx, this.layers[i]);
    }

    this.flatCtx.drawImage(this.belowPaint, 0, 0);
    if (this.layers[paintIndex].visible) this.flatCtx.drawImage(this.base, 0, 0);
    this.flatCtx.drawImage(this.abovePaint, 0, 0);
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

    const paintLayer = this.layers.find((layer) => layer.kind === "paint");
    if (paintLayer) {
      ctx.drawImage(this.belowPaint, 0, 0);
      if (paintLayer.visible) {
        ctx.drawImage(this.base, 0, 0);
        if (this.strokeActive && !this.strokeErasing) {
          ctx.globalAlpha = this.strokeOpacity;
          ctx.drawImage(this.strokeCanvas, 0, 0);
          ctx.globalAlpha = 1;
        }
      }
      ctx.drawImage(this.abovePaint, 0, 0);
    } else {
      ctx.drawImage(this.flat, 0, 0);
      if (this.strokeActive && !this.strokeErasing) {
        ctx.globalAlpha = this.strokeOpacity;
        ctx.drawImage(this.strokeCanvas, 0, 0);
        ctx.globalAlpha = 1;
      }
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
    return {
      base: this.base.toDataURL("image/png"),
      layers: cloneLayers(this.layers),
      hasPaint: this.paintMarks,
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
    let image: HTMLImageElement;
    try {
      image = await this.decodeSnapshot(entry.base);
    } catch {
      // Failed decode: keep index/state unchanged so history stays in sync.
      if (token === this.restoreToken) this.pendingIndex = null;
      return false;
    }

    // A newer undo/redo, a commit, or a dispose superseded this restore while
    // the snapshot was decoding; skip stale state and callbacks without moving
    // the index.
    if (this.disposed || token !== this.restoreToken) return false;

    this.index = targetIndex;
    this.pendingIndex = null;
    this.baseCtx.clearRect(0, 0, this.width, this.height);
    this.baseCtx.drawImage(image, 0, 0);
    this.paintMarks = entry.hasPaint;
    this.assignLayers(cloneLayers(entry.layers));
    this.rebuildFlat();
    this.scheduleComposite();
    this.callbacks.onHistory?.();
    this.callbacks.onLayers?.(cloneLayers(this.layers));
    return true;
  }

  async undo() {
    const from = this.pendingIndex ?? this.index;
    if (from <= 0) return false;
    const targetIndex = from - 1;
    this.pendingIndex = targetIndex;
    const token = ++this.restoreToken;
    return this.restore(this.history[targetIndex], token, targetIndex);
  }

  async redo() {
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

  beginStroke(x: number, y: number, options: StrokeOptions) {
    // Defense in depth: the overlay also blocks this and shows a toast.
    if (!this.isPaintLayerVisible()) return;
    this.strokeActive = true;
    this.strokeOpacity = options.opacity;
    this.strokeErasing = options.erase;
    this.eraseBackupActive = false;
    this.strokeShape = options.shape ?? null;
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

    // Alat bentuk dimulai dari titik pointer lalu ukurannya ditarik; jangan
    // menggambar pratinjau berukuran nol (mis. titik pada garis) saat klik.
    if (!this.strokeShape) {
      this.paintDot(ctx, x, y, this.radiusFor(options.size));
    }
    ctx.restore();

    if (options.erase && !this.strokeShape) {
      // Eraser modifies the base immediately; snapshot it first so cancelStroke
      // can restore the exact pre-stroke state.
      this.eraseBackupCtx.clearRect(0, 0, this.width, this.height);
      this.eraseBackupCtx.drawImage(this.base, 0, 0);
      this.eraseBackupActive = true;
      this.eraseDot(x, y, options.size);
    }

    this.lastPoint = { x, y };
    this.rebuildFlat();
    this.composite();
  }

  private eraseDot(x: number, y: number, size: number) {
    const ctx = this.baseCtx;
    ctx.save();
    this.applyClip(ctx);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    this.paintDot(ctx, x, y, this.radiusFor(size));
    ctx.restore();
  }

  extendStroke(x: number, y: number, options: StrokeOptions) {
    if (!this.strokeActive) return;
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

    if (options.erase) {
      const ctx = this.baseCtx;
      ctx.save();
      this.applyClip(ctx);
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = options.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      this.drawSegment(ctx, last, { x, y });
      ctx.restore();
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
    this.strokeActive = false;
    this.eraseBackupActive = false;
    this.lastPoint = null;
    const wasShape = this.strokeShape !== null;
    this.strokeShape = null;
    this.strokeStart = null;

    if (!this.strokeErasing) this.paintMarks = true;

    if (this.strokeErasing) {
      if (wasShape) {
        // Bentuk penghapus: area pratinjau dihapus sekaligus di akhir goresan.
        const ctx = this.baseCtx;
        ctx.save();
        this.applyClip(ctx);
        ctx.globalCompositeOperation = "destination-out";
        ctx.drawImage(this.strokeCanvas, 0, 0);
        ctx.restore();
      }
    } else {
      const ctx = this.baseCtx;
      ctx.save();
      ctx.globalAlpha = this.strokeOpacity;
      ctx.drawImage(this.strokeCanvas, 0, 0);
      ctx.restore();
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
    this.strokeStart = null;
    this.strokeCtx.clearRect(0, 0, this.width, this.height);
    if (restoreBase) {
      this.baseCtx.clearRect(0, 0, this.width, this.height);
      this.baseCtx.drawImage(this.eraseBackup, 0, 0);
    }
    this.rebuildFlat();
    this.composite();
  }

  // ------------------------------------------------------------ fill & pick

  /** Isi area dengan warna. Koordinat UV (0..1, v=0 di bawah). */
  fill(u: number, v: number, color: string, tolerance = 40) {
    if (!this.isPaintLayerVisible()) return false;
    const w = this.width;
    const h = this.height;
    const startX = Math.min(w - 1, Math.max(0, Math.floor(u * w)));
    const startY = Math.min(h - 1, Math.max(0, Math.floor((1 - v) * h)));
    if (this.isExcluded(startX, startY)) return false;

    const imageData = this.baseCtx.getImageData(0, 0, w, h);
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

    this.baseCtx.putImageData(imageData, 0, 0);
    this.paintMarks = true;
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

  /** Membuang semua coretan kuas, layer tetap dipertahankan. */
  clearPaint() {
    this.baseCtx.clearRect(0, 0, this.width, this.height);
    this.paintMarks = false;
    this.rebuildFlat();
    this.composite();
    this.commit();
  }

  // -------------------------------------------------------------- project IO

  /** Detect non-transparent pixels in the base canvas (used after loading a project). */
  private detectPaintMarks(): boolean {
    const data = this.baseCtx.getImageData(0, 0, this.width, this.height).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] !== 0) return true;
    }
    return false;
  }

  /** Serialize the current project (version 3): canvas, ordered layers, and casing meta. */
  serializeProject(meta: ProjectMeta): ProjectFile {
    return {
      version: PROJECT_VERSION,
      base: this.base.toDataURL("image/png"),
      layers: cloneLayers(this.layers),
      meta: { ...meta },
    };
  }

  /**
   * Muat proyek dari data tak dikenal dengan validasi keras.
   * Mengembalikan false (tanpa mengubah kanvas) bila struktur tidak valid.
   * Versi 1, 2, dan 3 didukung; metadata casing versi 3 divalidasi pemanggil.
   */
  async loadFromProject(data: unknown): Promise<boolean> {
    if (typeof data !== "object" || data === null || Array.isArray(data)) return false;
    const version = getProjectVersion(data);
    if (version === null) return false;
    const obj = data as Record<string, unknown>;
    if (typeof obj.base !== "string" || !obj.base.startsWith("data:image/png;base64,")) {
      return false;
    }
    if (!Array.isArray(obj.layers)) return false;

    // Versi 1 belum punya layer cat; sisipkan di dasar agar kompatibel.
    const layers = sanitizeLayers(obj.layers, version >= 2);
    const loaded = await loadImageElement(obj.base);
    if (!loaded || this.disposed) return false;
    // Semua versi memakai dimensi kanvas yang sama; tolak ukuran lain agar
    // mapping UV tetap benar.
    if (loaded.naturalWidth !== this.width || loaded.naturalHeight !== this.height) return false;

    if (this.strokeActive) this.cancelStroke();

    this.baseCtx.clearRect(0, 0, this.width, this.height);
    this.baseCtx.drawImage(loaded, 0, 0);
    this.paintMarks = this.detectPaintMarks();
    this.assignLayers(layers);
    this.rebuildFlat();
    this.composite();
    this.commit();
    this.callbacks.onLayers?.(cloneLayers(this.layers));
    return true;
  }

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
    ctx.drawImage(this.output, 0, 0, width, height);

    // A solid export background must not cover the physical camera cutout.
    if (options.background && this.maskShapes.length > 0) {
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
    for (const canvas of [
      this.base,
      this.flat,
      this.output,
      this.strokeCanvas,
      this.belowPaint,
      this.abovePaint,
      this.eraseBackup,
    ]) {
      canvas.width = 0;
      canvas.height = 0;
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

  // Invariant: the loaded stack has exactly one paint layer, and only that
  // layer owns PAINT_LAYER_ID so the raster base always maps to it. Legacy
  // v1/v2 files may already contain a non-paint layer using this id.
  if (kind === "paint") {
    seenIds.add(PAINT_LAYER_ID);
    return {
      id: PAINT_LAYER_ID,
      kind: "paint",
      name: typeof r.name === "string" && r.name.trim() ? r.name.slice(0, 80) : "Paint",
      visible: safeBoolean(r.visible, true),
      locked: false,
      x: 0.5,
      y: 0.5,
      width: 1,
      rotation: 0,
      opacity: 1,
      flipX: false,
    };
  }

  if (!rawId) return null;
  // Non-paint layers must not claim the reserved paint id; also keep every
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
  let hasPaint = false;
  for (const item of raw.slice(0, MAX_PROJECT_LAYERS)) {
    const layer = sanitizeLayer(item, layers.length, seenIds, allowPaint);
    if (!layer) continue;
    if (layer.kind === "paint") {
      if (hasPaint) continue;
      hasPaint = true;
    }
    layers.push(layer);
  }
  if (!hasPaint) layers.unshift(createPaintLayer());
  return layers;
}
