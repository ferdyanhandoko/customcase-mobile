"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { BRUSH, VIEW } from "./constants";
import { BRUSH_COLORS, CASE_COLORS, getVariant } from "./case-variants";
import { getPhoneModel } from "./phone-models";
import { DEFAULT_PROJECT_META } from "./project";
import type {
  CaseVariant,
  CaseVariantId,
  Layer,
  LayerKind,
  PhoneModel,
  SymmetryMode,
  ToolId,
} from "./types";
import type { PaintEngine } from "./paint-engine";
import {
  createNewPaintLayer,
  createPaintLayer,
  PAINT_LAYER_ID,
  paintLayerLabel,
} from "./paint-layer";
import { autoTextLayerName } from "./text-metrics";
import type { ViewState } from "./view-state";
import { useI18n } from "./i18n";

/** Options for off-screen 3D viewport snapshots (scale is relative to CSS size). */
export type SnapshotOptions = { scale?: number };

type EditorContextValue = {
  engine: PaintEngine;
  viewState: ViewState;

  variant: CaseVariantId;
  variantData: CaseVariant;
  caseColor: string;

  /** Model HP yang sedang dipakai; menentukan layout modul kamera. */
  phoneModelId: string;
  phoneModel: PhoneModel;

  layers: Layer[];
  selectedLayerId: string | null;
  selectedLayer: Layer | null;

  tool: ToolId;
  brushColor: string;
  brushSize: number;
  brushOpacity: number;
  /** Mode simetri lukisan. */
  symmetry: SymmetryMode;

  /** Warna yang baru saja dipakai (terbaru dulu). */
  recentColors: string[];

  rotationLocked: boolean;
  showGrid: boolean;
  showGuides: boolean;
  zoom: number;

  caseColors: typeof CASE_COLORS;
  brushColors: typeof BRUSH_COLORS;

  setVariant: (id: CaseVariantId) => void;
  setCaseColor: (value: string) => void;
  setPhoneModelId: (id: string) => void;

  setTool: (tool: ToolId) => void;
  /** Set the active brush color; pass `recordRecent: false` for live previews. */
  setBrushColor: (value: string, recordRecent?: boolean) => void;
  setBrushSize: (value: number) => void;
  setBrushOpacity: (value: number) => void;
  setSymmetry: (mode: SymmetryMode) => void;

  toggleRotationLock: () => void;
  setRotationLocked: (value: boolean) => void;
  setZoom: (value: number) => void;
  toggleGrid: () => void;
  toggleGuides: () => void;

  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;

  /** True when the current design differs from the last saved/loaded project. */
  hasUnsavedChanges: boolean;
  markProjectSaved: () => void;

  addImageLayer: (src: string, aspect: number, name?: string) => string;
  addTextLayer: (text?: string) => string;
  /** Add a blank paint layer above the active paint layer and select it. */
  addPaintLayer: () => string;
  updateLayer: (id: string, patch: Partial<Layer>) => void;
  commitLayerChange: (id: string, patch: Partial<Layer>) => void;
  removeLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  selectLayer: (id: string | null) => void;
  moveLayer: (id: string, direction: "up" | "down") => void;
  moveLayerTo: (id: string, toIndex: number) => void;
  bringToFront: (id: string) => void;

  clearPaint: () => void;
  exportImage: () => void;

  /** CSS size of the 3D viewport canvas; used to preview export resolutions. */
  viewportSize: { width: number; height: number } | null;
  setViewportSize: (size: { width: number; height: number } | null) => void;
  /** Daftarkan sumber snapshot 3D (dipanggil Viewport3D sekali siap). */
  registerSnapshot: (fn: ((options?: SnapshotOptions) => string | null) | null) => void;
  /** Ambil PNG render viewport saat ini; null bila viewport belum siap. */
  exportSnapshot: (options?: SnapshotOptions) => string | null;
};

const EditorContext = createContext<EditorContextValue | null>(null);

let counter = 0;
function nextId(kind: LayerKind) {
  counter += 1;
  return `${kind}-${Date.now().toString(36)}-${counter}`;
}

const INITIAL_CASE_COLOR = DEFAULT_PROJECT_META.caseColor;

type Props = {
  engine: PaintEngine;
  viewState: ViewState;
  children: ReactNode;
};

export function EditorProvider({ engine, viewState, children }: Props) {
  const { t } = useI18n();
  const [variant, setVariantState] = useState<CaseVariantId>(DEFAULT_PROJECT_META.variant);
  const [caseColor, setCaseColorState] = useState(INITIAL_CASE_COLOR);
  const [phoneModelId, setPhoneModelIdState] = useState<string>(DEFAULT_PROJECT_META.phoneModelId);
  const [layers, setLayers] = useState<Layer[]>(() => [createPaintLayer()]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(PAINT_LAYER_ID);

  const [tool, setTool] = useState<ToolId>("brush");
  const [brushColor, setBrushColor] = useState("#ff4d8d");
  const [brushSize, setBrushSizeState] = useState<number>(BRUSH.default);
  const [brushOpacity, setBrushOpacityState] = useState(1);
  const [symmetry, setSymmetry] = useState<SymmetryMode>("none");
  const [recentColors, setRecentColors] = useState<string[]>([]);

  const [rotationLocked, setRotationLocked] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [zoom, setZoomState] = useState<number>(VIEW.radius);

  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const snapshotFnRef = useRef<((options?: SnapshotOptions) => string | null) | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number } | null>(null);

  const layersRef = useRef(layers);

  useEffect(() => {
    layersRef.current = layers;
  }, [layers]);

  /* ----------------------------- engine sync ---------------------------- */

  useEffect(() => {
    engine.setCallbacks({
      onHistory: () => {
        setCanUndo(engine.canUndo());
        setCanRedo(engine.canRedo());
        setHasUnsavedChanges(true);
      },
      onLayers: (nextLayers) => {
        layersRef.current = nextLayers;
        setLayers(nextLayers);
        setSelectedLayerId((current) => {
          if (current && nextLayers.some((layer) => layer.id === current)) return current;
          // Undo/redo or load can remove the selected layer; keep a paint
          // layer active so brush/fill always show their target row.
          return engine.getActivePaintLayerId();
        });
      },
    });
  }, [engine]);

  useEffect(() => viewState.onRadiusChange((value) => setZoomState(value)), [viewState]);

  // Keep the engine's paint target on the selected paint layer. Selecting an
  // image/text layer or clicking empty space leaves the last paint layer
  // active so raster tools keep working on the same target.
  useEffect(() => {
    const selected = layers.find((layer) => layer.id === selectedLayerId);
    if (selected?.kind === "paint") engine.setActivePaintLayer(selected.id);
  }, [engine, layers, selectedLayerId]);

  /* ------------------------------ setters ------------------------------- */

  const setBrushSize = useCallback((value: number) => {
    setBrushSizeState(Math.max(BRUSH.min, Math.min(BRUSH.max, Math.round(value))));
  }, []);

  const setBrushOpacity = useCallback((value: number) => {
    setBrushOpacityState(Math.max(0.02, Math.min(1, value)));
  }, []);

  /** Cat warna ke daftar recently used (maksimal 8, tanpa duplikat). */
  const pushRecentColor = useCallback((color: string) => {
    setRecentColors((prev) => {
      const normalized = color.toLowerCase();
      return [normalized, ...prev.filter((item) => item !== normalized)].slice(0, 8);
    });
  }, []);

  const setBrushColorValue = useCallback(
    (value: string, recordRecent = true) => {
      setBrushColor(value);
      if (recordRecent) pushRecentColor(value);
    },
    [pushRecentColor],
  );

  const setZoom = useCallback(
    (value: number) => {
      viewState.setRadius(value);
      setZoomState(viewState.targetRadius);
    },
    [viewState],
  );

  const setRotationLockedValue = useCallback(
    (value: boolean) => {
      setRotationLocked(value);
      viewState.setLocked(value);
    },
    [viewState],
  );

  const toggleRotationLock = useCallback(() => {
    setRotationLocked((prev) => {
      const next = !prev;
      viewState.setLocked(next);
      return next;
    });
  }, [viewState]);

  const toggleGrid = useCallback(() => setShowGrid((prev) => !prev), []);
  const toggleGuides = useCallback(() => setShowGuides((prev) => !prev), []);

  const setVariant = useCallback((id: CaseVariantId) => {
    setVariantState(id);
    setHasUnsavedChanges(true);
  }, []);

  const setCaseColor = useCallback((value: string) => {
    setCaseColorState(value);
    setHasUnsavedChanges(true);
  }, []);

  const setPhoneModelId = useCallback((id: string) => {
    setPhoneModelIdState(id);
    setHasUnsavedChanges(true);
  }, []);

  const markProjectSaved = useCallback(() => setHasUnsavedChanges(false), []);

  /* --------------------------- layer actions ---------------------------- */

  const applyLiveLayers = useCallback(
    (nextLayers: Layer[]) => {
      layersRef.current = nextLayers;
      setLayers(nextLayers);
      engine.syncLayers(nextLayers);
      setHasUnsavedChanges(true);
    },
    [engine],
  );

  const applyCommittedLayers = useCallback(
    (nextLayers: Layer[]) => {
      layersRef.current = nextLayers;
      setLayers(nextLayers);
      engine.commitLayers(nextLayers);
      setHasUnsavedChanges(true);
    },
    [engine],
  );

  const addImageLayer = useCallback(
    (src: string, aspect: number, name?: string) => {
      const id = nextId("image");
      const layer: Layer = {
        id,
        kind: "image",
        name: name ?? t("tools.addImage"),
        visible: true,
        locked: false,
        x: 0.5,
        y: 0.62,
        width: 0.62,
        rotation: 0,
        opacity: 1,
        flipX: false,
        src,
        aspect,
      };
      const next = [...layersRef.current, layer];
      applyCommittedLayers(next);
      setSelectedLayerId(id);
      // Langsung aktifkan alat "move" agar gambar bisa diatur posisi &
      // ukurannya langsung di permukaan casing 3D.
      setTool("move");
      return id;
    },
    [applyCommittedLayers, t],
  );

  const addTextLayer = useCallback(
    (text = t("tools.textPlaceholder")) => {
      const id = nextId("text");
      const layer: Layer = {
        id,
        kind: "text",
        name: autoTextLayerName(text),
        visible: true,
        locked: false,
        x: 0.5,
        y: 0.55,
        width: 0.8,
        rotation: 0,
        opacity: 1,
        flipX: false,
        text,
        fontSize: 96,
        fontFamily: "system-ui, sans-serif",
        fontWeight: 800,
        color: "#ffffff",
        align: "center",
      };
      const next = [...layersRef.current, layer];
      applyCommittedLayers(next);
      setSelectedLayerId(id);
      setTool("move");
      return id;
    },
    [applyCommittedLayers, t],
  );

  const addPaintLayer = useCallback(() => {
    const id = nextId("paint");
    const layer = createNewPaintLayer(id);
    const prev = layersRef.current;
    // Insert above the selected/active paint layer, or on top when none.
    const selectedPaint =
      selectedLayerId && prev.some((item) => item.id === selectedLayerId && item.kind === "paint")
        ? selectedLayerId
        : null;
    const anchorId = selectedPaint ?? engine.getActivePaintLayerId();
    const anchorIndex = anchorId ? prev.findIndex((item) => item.id === anchorId) : -1;
    const insertAt = anchorIndex === -1 ? prev.length : anchorIndex + 1;
    const next = [...prev.slice(0, insertAt), layer, ...prev.slice(insertAt)];
    applyCommittedLayers(next);
    engine.setActivePaintLayer(id);
    setSelectedLayerId(id);
    setTool((current) => (current === "move" ? "brush" : current));
    return id;
  }, [applyCommittedLayers, engine, selectedLayerId]);

  const updateLayer = useCallback(
    (id: string, patch: Partial<Layer>) => {
      const next = layersRef.current.map((layer) =>
        layer.id === id ? { ...layer, ...patch } : layer,
      );
      applyLiveLayers(next);
    },
    [applyLiveLayers],
  );

  const commitLayerChange = useCallback(
    (id: string, patch: Partial<Layer>) => {
      const next = layersRef.current.map((layer) =>
        layer.id === id ? { ...layer, ...patch } : layer,
      );
      applyCommittedLayers(next);
    },
    [applyCommittedLayers],
  );

  const removeLayer = useCallback(
    (id: string) => {
      const target = layersRef.current.find((layer) => layer.id === id);
      if (!target) return;
      if (target.kind === "paint") {
        // Keep at least one paint layer so raster tools always have a target.
        const paintCount = layersRef.current.filter((layer) => layer.kind === "paint").length;
        if (paintCount <= 1) return;
      }
      const next = layersRef.current.filter((layer) => layer.id !== id);
      applyCommittedLayers(next);
      setSelectedLayerId((current) => {
        if (target.kind !== "paint") return current === id ? null : current;
        // Keep a paint layer selected after deleting one so brush tools still
        // show their target layer highlighted.
        if (current !== null && current !== id) return current;
        const paints = next.filter((layer) => layer.kind === "paint");
        return paints.length > 0 ? paints[paints.length - 1].id : null;
      });
    },
    [applyCommittedLayers],
  );

  const duplicateLayer = useCallback(
    (id: string) => {
      const source = layersRef.current.find((layer) => layer.id === id);
      if (!source) return;
      // Blank names fall back to the localized kind label instead of a stray suffix.
      const baseName =
        source.kind === "paint"
          ? paintLayerLabel(source, layersRef.current, t("panels.layers.paint"))
          : source.name.trim() || t(source.kind === "text" ? "tools.addText" : "tools.addImage");
      const copy: Layer = {
        ...source,
        id: nextId(source.kind),
        name: `${baseName} ${t("panels.layers.duplicateSuffix")}`,
        x: Math.min(0.9, source.x + 0.05),
        y: Math.min(0.9, source.y + 0.05),
      };
      if (source.kind === "paint") {
        // Paint layers carry their own raster; copy the pixels into the new id
        // before committing so undo restores both layers and rasters cleanly.
        engine.copyPaintRaster(source.id, copy.id);
      }
      const next = [...layersRef.current, copy];
      applyCommittedLayers(next);
      if (source.kind === "paint") engine.setActivePaintLayer(copy.id);
      setSelectedLayerId(copy.id);
    },
    [applyCommittedLayers, engine, t],
  );

  const moveLayer = useCallback(
    (id: string, direction: "up" | "down") => {
      const prev = layersRef.current;
      const index = prev.findIndex((layer) => layer.id === id);
      if (index === -1) return;
      const target = direction === "up" ? index + 1 : index - 1;
      if (target < 0 || target >= prev.length) return;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      applyCommittedLayers(next);
    },
    [applyCommittedLayers],
  );

  const moveLayerTo = useCallback(
    (id: string, toIndex: number) => {
      const prev = layersRef.current;
      const from = prev.findIndex((layer) => layer.id === id);
      if (from === -1) return;
      const target = Math.max(0, Math.min(prev.length - 1, toIndex));
      if (target === from) return;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(target, 0, item);
      applyCommittedLayers(next);
    },
    [applyCommittedLayers],
  );

  const bringToFront = useCallback(
    (id: string) => {
      const prev = layersRef.current;
      const layer = prev.find((item) => item.id === id);
      if (!layer) return;
      applyCommittedLayers([...prev.filter((item) => item.id !== id), layer]);
    },
    [applyCommittedLayers],
  );

  const selectLayer = useCallback(
    (id: string | null) => {
      if (!id) {
        setSelectedLayerId(null);
        return;
      }
      const layer = layersRef.current.find((item) => item.id === id);
      if (!layer) {
        setSelectedLayerId(null);
        return;
      }
      setSelectedLayerId(id);
      if (layer.kind === "paint") engine.setActivePaintLayer(id);
    },
    [engine],
  );

  const undo = useCallback(() => {
    void engine.undo();
  }, [engine]);

  const redo = useCallback(() => {
    void engine.redo();
  }, [engine]);

  const clearPaint = useCallback(() => {
    engine.clearPaint();
  }, [engine]);

  const exportImage = useCallback(() => {
    const url = engine.exportDataUrl();
    const a = document.createElement("a");
    a.href = url;
    a.download = `case-design-${Date.now()}.png`;
    a.click();
  }, [engine]);

  /* ------------------------------ snapshot ------------------------------ */

  const registerSnapshot = useCallback(
    (fn: ((options?: SnapshotOptions) => string | null) | null) => {
      snapshotFnRef.current = fn;
    },
    [],
  );

  const exportSnapshot = useCallback(
    (options?: SnapshotOptions) => snapshotFnRef.current?.(options) ?? null,
    [],
  );

  const selectedLayer = useMemo(
    () => layers.find((layer) => layer.id === selectedLayerId) ?? null,
    [layers, selectedLayerId],
  );

  const value = useMemo<EditorContextValue>(
    () => ({
      engine,
      viewState,
      variant,
      variantData: getVariant(variant),
      caseColor,
      phoneModelId,
      phoneModel: getPhoneModel(phoneModelId),
      layers,
      selectedLayerId,
      selectedLayer,
      tool,
      brushColor,
      brushSize,
      brushOpacity,
      symmetry,
      recentColors,
      rotationLocked,
      showGrid,
      showGuides,
      zoom,
      caseColors: CASE_COLORS,
      brushColors: BRUSH_COLORS,
      setVariant,
      setCaseColor,
      setPhoneModelId,
      setTool,
      setBrushColor: setBrushColorValue,
      setBrushSize,
      setBrushOpacity,
      setSymmetry,
      toggleRotationLock,
      setRotationLocked: setRotationLockedValue,
      setZoom,
      toggleGrid,
      toggleGuides,
      canUndo,
      canRedo,
      undo,
      redo,
      hasUnsavedChanges,
      markProjectSaved,
      addImageLayer,
      addTextLayer,
      addPaintLayer,
      updateLayer,
      commitLayerChange,
      removeLayer,
      duplicateLayer,
      selectLayer,
      moveLayer,
      moveLayerTo,
      bringToFront,
      clearPaint,
      exportImage,
      viewportSize,
      setViewportSize,
      registerSnapshot,
      exportSnapshot,
    }),
    [
      engine,
      viewState,
      variant,
      caseColor,
      phoneModelId,
      layers,
      selectedLayerId,
      selectedLayer,
      tool,
      brushColor,
      brushSize,
      brushOpacity,
      symmetry,
      recentColors,
      rotationLocked,
      showGrid,
      showGuides,
      zoom,
      canUndo,
      canRedo,
      hasUnsavedChanges,
      markProjectSaved,
      setVariant,
      setCaseColor,
      setPhoneModelId,
      setBrushColorValue,
      setBrushSize,
      setBrushOpacity,
      toggleRotationLock,
      setRotationLockedValue,
      setZoom,
      toggleGrid,
      toggleGuides,
      undo,
      redo,
      addImageLayer,
      addTextLayer,
      addPaintLayer,
      updateLayer,
      commitLayerChange,
      removeLayer,
      duplicateLayer,
      selectLayer,
      moveLayer,
      moveLayerTo,
      bringToFront,
      clearPaint,
      exportImage,
      viewportSize,
      registerSnapshot,
      exportSnapshot,
    ],
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

export function useEditor(): EditorContextValue {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditor harus dipakai di dalam <EditorProvider>.");
  return ctx;
}
