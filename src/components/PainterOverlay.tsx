"use client";

import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import type { ViewState } from "@/lib/view-state";
import type { PaintEngine, StrokeOptions } from "@/lib/paint-engine";
import { computeCaseSpec } from "@/lib/case-spec";
import { getShapeMode } from "@/lib/shape-mode";
import {
  BRUSH,
  LAYER_BOUNDS,
  PANEL_SURFACE_OFFSET,
  SCENE_PER_MM,
  TEXT_FONT_SIZE,
} from "@/lib/constants";
import {
  GIZMO_HIT_RADIUS,
  gizmoHandles,
  isPointInLayer,
  layerGizmoGeometry,
  resizeCursorForVector,
  type GizmoHandleKey,
} from "@/lib/layer-transform";
import type { Layer, ToolId } from "@/lib/types";

type Props = {
  engine: PaintEngine;
  panelRef: React.RefObject<THREE.Mesh | null>;
  viewState: ViewState;
};

/** State drag layer (alat "move") yang sedang berlangsung di permukaan casing. */
type TransformDrag = {
  mode: "move" | "scale" | "rotate";
  pointerId: number;
  id: string;
  center: { lx: number; ly: number };
  startPanel: { lx: number; ly: number };
  startAngle: number;
  startDist: number;
  origin: { x: number; y: number; width: number; rotation: number; fontSize?: number };
  last: Partial<Layer>;
};

/** How far (in panel sizes) a stroke is still followed beyond the panel edges. */
const STROKE_OVERSHOOT = 0.5;

/** Alat bentuk yang dibuat dengan menarik dari titik awal ke ukuran yang diinginkan. */
const SHAPE_TOOLS = new Set<ToolId>(["line", "rect", "ellipse"]);
/** Jarak minimum tarikan (piksel kanvas) agar dianggap bentuk, bukan sekadar klik. */
const SHAPE_MIN_DRAG = 6;

function clampValue(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Whether the active paint layer can be edited (visible and unlocked). */
function paintTargetBlocked(active: Layer | null): "hidden" | "locked" | null {
  if (!active) return "hidden";
  if (!active.visible) return "hidden";
  if (active.locked) return "locked";
  return null;
}

/**
 * Ukuran kuas efektif dari tekanan stylus/jari.
 * Pen selalu memakai pressure; touch hanya bila perangkat mengirim nilai
 * valid (bukan 0 maupun konstanta 0.5 bawaan).
 */
function pressureSize(event: PointerEvent, baseSize: number): number {
  const pressure = event.pressure;
  const supported =
    event.pointerType === "pen" ||
    (event.pointerType === "touch" && pressure > 0 && pressure !== 0.5);
  if (!supported) return baseSize;
  return Math.min(BRUSH.max, Math.max(1, baseSize * (0.4 + pressure * 1.6)));
}

/**
 * Menangani seluruh interaksi pada canvas 3D.
 *
 * Listener dipasang langsung pada elemen canvas (bukan lewat event R3F)
 * karena kita perlu kendali penuh atas gesture:
 *   - klik kiri          -> melukis, atau memindah/mengubah ukuran layer
 *                           saat alat "move" aktif
 *   - klik kanan / Shift -> memutar casing
 *   - dua jari (touch)   -> memutar casing
 *   - roda mouse         -> zoom
 *   - satu jari (touch)  -> melukis (bisa dilukis sambil diputar dengan 2 jari)
 */
export function PainterOverlay({ engine, panelRef, viewState }: Props) {
  const editor = useEditor();
  const { t } = useI18n();
  const { showToast } = useToast();
  const { camera, gl } = useThree();

  const notifyPaintBlocked = useCallback(
    (reason: "hidden" | "locked") => {
      showToast(t(reason === "locked" ? "tools.paintLocked" : "tools.paintHidden"), "error");
    },
    [showToast, t],
  );

  const spec = useMemo(
    () => computeCaseSpec(editor.phoneModel, editor.variantData),
    [editor.phoneModel, editor.variantData],
  );

  const raycaster = useRef(new THREE.Raycaster());
  const ndc = useRef(new THREE.Vector2());

  const activePointers = useRef(new Map<number, { x: number; y: number }>());
  const painting = useRef(false);
  /** Tool that started the running stroke; shortcuts may switch tools mid-stroke. */
  const strokeTool = useRef<ToolId>("brush");
  const rotating = useRef(false);
  const transformDrag = useRef<TransformDrag | null>(null);
  const paintStart = useRef<{ x: number; y: number } | null>(null);
  const shapeMoved = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const pinchDistance = useRef(0);

  // Salinan nilai terbaru agar listener DOM tidak menangkap closure basi.
  const settings = useRef({
    tool: editor.tool,
    brushColor: editor.brushColor,
    brushSize: editor.brushSize,
    brushOpacity: editor.brushOpacity,
    rotationLocked: editor.rotationLocked,
    selectLayer: editor.selectLayer,
    layers: editor.layers,
    selectedLayerId: editor.selectedLayerId,
    updateLayer: editor.updateLayer,
    commitLayerChange: editor.commitLayerChange,
    notifyPaintBlocked,
  });

  useEffect(() => {
    settings.current = {
      tool: editor.tool,
      brushColor: editor.brushColor,
      brushSize: editor.brushSize,
      brushOpacity: editor.brushOpacity,
      rotationLocked: editor.rotationLocked,
      selectLayer: editor.selectLayer,
      layers: editor.layers,
      selectedLayerId: editor.selectedLayerId,
      updateLayer: editor.updateLayer,
      commitLayerChange: editor.commitLayerChange,
      notifyPaintBlocked,
    };
    viewState.setLocked(editor.rotationLocked);
  }, [
    editor.tool,
    editor.brushColor,
    editor.brushSize,
    editor.brushOpacity,
    editor.rotationLocked,
    editor.selectLayer,
    editor.layers,
    editor.selectedLayerId,
    editor.updateLayer,
    editor.commitLayerChange,
    notifyPaintBlocked,
    viewState,
  ]);

  // Sinkronkan mode simetri ke mesin lukis.
  useEffect(() => {
    engine.setSymmetry(editor.symmetry);
  }, [engine, editor.symmetry]);

  // Hapus override kursor inline saat berpindah dari alat "move" ke alat lain.
  useEffect(() => {
    if (editor.tool === "move") return;
    const canvas = gl.domElement;
    const frame = requestAnimationFrame(() => {
      canvas.style.cursor = "";
    });
    return () => cancelAnimationFrame(frame);
  }, [editor.tool, gl]);

  // Area cetak & eksklusi kamera mengikuti model HP + varian casing aktif.
  useEffect(() => {
    engine.setPanelSize(spec.panelSizeScene.width, spec.panelSizeScene.height);
    engine.setExclusionRect(spec.exclusionRect);
    engine.setPanelMask(
      spec.cutouts.map((c) => ({
        x: c.x * SCENE_PER_MM,
        y: c.y * SCENE_PER_MM,
        width: c.width * SCENE_PER_MM,
        height: c.height * SCENE_PER_MM,
        radius: c.radius * SCENE_PER_MM,
      })),
    );
  }, [engine, spec]);

  /* ------------------------------ kamera ------------------------------ */

  useFrame((_, delta) => {
    viewState.update(delta);
    const sinPhi = Math.sin(viewState.phi);
    camera.position.set(
      viewState.radius * sinPhi * Math.sin(viewState.theta),
      viewState.radius * Math.cos(viewState.phi),
      viewState.radius * sinPhi * Math.cos(viewState.theta),
    );
    camera.lookAt(0, 0, 0);
  });

  /* --------------------------- event handlers -------------------------- */

  useEffect(() => {
    const canvas = gl.domElement;
    const panelW = spec.panelSizeScene.width;
    const panelH = spec.panelSizeScene.height;
    const panelZ = spec.zPlateBackScene + PANEL_SURFACE_OFFSET;
    const panelPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -panelZ);
    const hitPoint = new THREE.Vector3();
    const projected = new THREE.Vector3();

    const toUV = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      ndc.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.current.setFromCamera(ndc.current, camera);
      const mesh = panelRef.current;
      if (!mesh) return null;

      const hits = raycaster.current.intersectObject(mesh, false);
      if (hits.length === 0) return null;

      const uv = hits[0].uv;
      if (!uv) return null;

      // three.js: v = 0 di bawah. Kanvas: y = 0 di atas.
      return { u: uv.x, v: uv.y };
    };

    /**
     * Titik potong sinar pointer dengan bidang panel cetak (tanpa batas tepi
     * mesh) sehingga layer tetap bisa digeser meski pointer melewati tepi.
     */
    const pointerToPanel = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      ndc.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.current.setFromCamera(ndc.current, camera);
      const hit = raycaster.current.ray.intersectPlane(panelPlane, hitPoint);
      if (!hit) return null;
      return {
        lx: hit.x,
        ly: hit.y,
        u: hit.x / panelW + 0.5,
        v: hit.y / panelH + 0.5,
      };
    };

    /** Proyeksikan titik lokal panel (x, y) ke koordinat layar (piksel CSS). */
    const projectToScreen = (lx: number, ly: number) => {
      const rect = canvas.getBoundingClientRect();
      projected.set(lx, ly, panelZ + 0.0014).project(camera);
      return {
        x: rect.left + (projected.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-projected.y * 0.5 + 0.5) * rect.height,
      };
    };

    /** Handle gizmo terpilih yang berada dalam radius tangkap pointer. */
    const hitHandle = (layer: Layer, clientX: number, clientY: number): GizmoHandleKey | null => {
      const g = layerGizmoGeometry(layer, panelW, panelH);
      const points = gizmoHandles(g);
      const order: GizmoHandleKey[] = ["rotate", "tl", "tr", "bl", "br"];
      let best: GizmoHandleKey | null = null;
      let bestDist = GIZMO_HIT_RADIUS;
      for (const key of order) {
        const p = projectToScreen(points[key].x, points[key].y);
        const dist = Math.hypot(p.x - clientX, p.y - clientY);
        if (dist <= bestDist) {
          bestDist = dist;
          best = key;
        }
      }
      return best;
    };

    /** Area terlarang (lubang kamera presisi) dibaca dari mesin lukis. */
    const blocked = (u: number, v: number) => engine.isExcludedUV(u, v);

    /** UV (v=0 di bawah) -> piksel kanvas (y=0 di atas). */
    const toCanvas = (u: number, v: number) => ({
      x: u * engine.width,
      y: (1 - v) * engine.height,
    });

    /* ------------------- label ukuran bentuk (mm) ------------------- */

    const mmPerPx = spec.panel.width / engine.width;
    const hud = document.createElement("div");
    hud.className = "shape-size-hud";
    hud.setAttribute("aria-hidden", "true");
    hud.style.display = "none";
    document.body.appendChild(hud);

    const hideHud = () => {
      hud.style.display = "none";
    };

    const showHud = (clientX: number, clientY: number, text: string) => {
      hud.textContent = text;
      hud.style.display = "block";
      const padX = 16;
      const padY = 16;
      const maxX = window.innerWidth - hud.offsetWidth - 8;
      const maxY = window.innerHeight - hud.offsetHeight - 8;
      hud.style.left = `${Math.max(8, Math.min(maxX, clientX + padX))}px`;
      hud.style.top = `${Math.max(8, Math.min(maxY, clientY + padY))}px`;
    };

    const formatMm = (mm: number) => (mm < 10 ? mm.toFixed(1) : String(Math.round(mm)));

    /**
     * Titik akhir bentuk dari pointer saat ini, dengan titik awal sebagai
     * jangkar (bukan diletakkan di tengah). Shift mengunci ke bujur sangkar /
     * lingkaran atau kelipatan 45° untuk garis.
     */
    const shapeEndPoint = (
      point: { x: number; y: number },
      start: { x: number; y: number },
      shiftKey: boolean,
      tool: ToolId,
    ) => {
      let dx = point.x - start.x;
      let dy = point.y - start.y;
      if (shiftKey) {
        if (tool === "line") {
          const length = Math.hypot(dx, dy);
          const step = Math.PI / 4;
          const angle = Math.round(Math.atan2(dy, dx) / step) * step;
          dx = Math.cos(angle) * length;
          dy = Math.sin(angle) * length;
        } else {
          const size = Math.max(Math.abs(dx), Math.abs(dy));
          dx = (dx < 0 ? -1 : 1) * size;
          dy = (dy < 0 ? -1 : 1) * size;
        }
      }
      return { x: start.x + dx, y: start.y + dy, dx, dy };
    };

    /**
     * Stroke position for a pointer that may have left the panel. Following it
     * past the edges keeps the path intact, so re-entering elsewhere does not
     * connect the exit and entry points with a line across the case.
     */
    const strokeUV = (clientX: number, clientY: number) => {
      const uv = toUV(clientX, clientY) ?? pointerToPanel(clientX, clientY);
      if (!uv) return null;
      return {
        u: clampValue(uv.u, -STROKE_OVERSHOOT, 1 + STROKE_OVERSHOOT),
        v: clampValue(uv.v, -STROKE_OVERSHOOT, 1 + STROKE_OVERSHOOT),
      };
    };

    /** Opsi goresan untuk event pointer: tool, tekanan, dan bentuk. */
    const strokeOptions = (event: PointerEvent): StrokeOptions => {
      const current = settings.current;
      const tool = strokeTool.current;
      const options: StrokeOptions = {
        color: current.brushColor,
        size: pressureSize(event, current.brushSize),
        opacity: current.brushOpacity,
        erase: tool === "eraser",
      };
      if (tool === "line" || tool === "rect" || tool === "ellipse") {
        options.shape = { kind: tool, mode: getShapeMode() };
      }
      if (tool === "spray" || tool === "smudge" || tool === "blur") {
        options.effect = tool;
      }
      return options;
    };

    /** Mulai drag pindah / skala / putar untuk sebuah layer. */
    const startTransform = (
      event: PointerEvent,
      layer: Layer,
      mode: TransformDrag["mode"],
      pane: { lx: number; ly: number },
      handleKey?: GizmoHandleKey,
    ) => {
      const g = layerGizmoGeometry(layer, panelW, panelH);
      transformDrag.current = {
        mode,
        pointerId: event.pointerId,
        id: layer.id,
        center: { lx: g.cx, ly: g.cy },
        startPanel: { lx: pane.lx, ly: pane.ly },
        startAngle: Math.atan2(pane.ly - g.cy, pane.lx - g.cx),
        startDist: Math.hypot(pane.lx - g.cx, pane.ly - g.cy),
        origin: {
          x: layer.x,
          y: layer.y,
          width: layer.width,
          rotation: layer.rotation,
          fontSize: layer.fontSize,
        },
        last: {},
      };
      if (event.pointerType === "mouse") {
        if (mode === "scale" && handleKey && handleKey !== "rotate") {
          const g = layerGizmoGeometry(layer, panelW, panelH);
          const points = gizmoHandles(g);
          const corner = projectToScreen(points[handleKey].x, points[handleKey].y);
          const center = projectToScreen(g.cx, g.cy);
          canvas.style.cursor = resizeCursorForVector(corner.x - center.x, corner.y - center.y);
        } else {
          canvas.style.cursor = "grabbing";
        }
      }
    };

    /** Kursor hover pada handle layer terpilih (resize / rotate) saat alat move. */
    const updateHoverCursor = (clientX: number, clientY: number) => {
      const current = settings.current;
      if (current.tool !== "move") {
        canvas.style.cursor = "";
        return;
      }
      const selected =
        current.layers.find(
          (item) => item.id === current.selectedLayerId && item.kind !== "paint",
        ) ?? null;
      if (selected && selected.visible && !selected.locked) {
        const handle = hitHandle(selected, clientX, clientY);
        if (handle) {
          if (handle === "rotate") {
            canvas.style.cursor = "grab";
            return;
          }
          const g = layerGizmoGeometry(selected, panelW, panelH);
          const points = gizmoHandles(g);
          const corner = projectToScreen(points[handle].x, points[handle].y);
          const center = projectToScreen(g.cx, g.cy);
          canvas.style.cursor = resizeCursorForVector(corner.x - center.x, corner.y - center.y);
          return;
        }
      }
      canvas.style.cursor = "";
    };

    /** Alat "move": pilih layer, mulai geser, atau tarik handle gizmo. */
    const beginMoveTool = (event: PointerEvent) => {
      const pane = pointerToPanel(event.clientX, event.clientY);
      if (!pane) return;
      const current = settings.current;
      const layers = current.layers;
      const selected =
        layers.find((item) => item.id === current.selectedLayerId && item.kind !== "paint") ?? null;

      // 1) Handle layer terpilih diprioritaskan (sedang tampil di atas).
      if (selected && selected.visible && !selected.locked) {
        const handle = hitHandle(selected, event.clientX, event.clientY);
        if (handle) {
          startTransform(event, selected, handle === "rotate" ? "rotate" : "scale", pane, handle);
          return;
        }
      }

      // 2) Badan layer teratas (urutan terakhir = paling atas).
      let target: Layer | null = null;
      for (let i = layers.length - 1; i >= 0; i -= 1) {
        const layer = layers[i];
        if (!layer.visible || layer.kind === "paint") continue;
        const g = layerGizmoGeometry(layer, panelW, panelH);
        if (isPointInLayer(g, pane.lx, pane.ly)) {
          target = layer;
          break;
        }
      }
      if (!target) {
        current.selectLayer(null);
        return;
      }
      current.selectLayer(target.id);
      if (target.locked) return;
      startTransform(event, target, "move", pane);
    };

    const onPointerDown = (event: PointerEvent) => {
      canvas.setPointerCapture(event.pointerId);
      activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      const multi = activePointers.current.size > 1;
      const activeTool = settings.current.tool;
      if (event.pointerType === "mouse" && activeTool !== "move") {
        // Bersihkan kursor handle dari alat move saat mulai memakai alat lain.
        canvas.style.cursor = "";
      }
      const wantsRotate =
        event.button === 2 ||
        event.button === 1 ||
        multi ||
        // Shift pada alat bentuk dipakai untuk mengunci persegi/lingkaran/45°.
        (event.shiftKey && !SHAPE_TOOLS.has(activeTool));

      if (wantsRotate) {
        // Dua jari / putar kamera: batalkan goresan/bentuk yang belum selesai.
        if (painting.current) {
          painting.current = false;
          paintStart.current = null;
          shapeMoved.current = false;
          engine.cancelStroke();
          hideHud();
        }
        rotating.current = true;
        if (event.pointerType === "mouse") canvas.style.cursor = "grabbing";
        if (activePointers.current.size === 2) {
          const [a, b] = [...activePointers.current.values()];
          pinchDistance.current = Math.hypot(a.x - b.x, a.y - b.y);
          // Anchor the gesture at the two-finger centroid so the first move does
          // not apply the half-separation offset as a camera jump.
          lastPointer.current = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        } else {
          lastPointer.current = { x: event.clientX, y: event.clientY };
        }
        return;
      }

      const current = settings.current;

      if (current.tool === "move") {
        beginMoveTool(event);
        return;
      }

      if (current.tool === "picker") {
        const uv = toUV(event.clientX, event.clientY);
        if (!uv || blocked(uv.u, uv.v)) return;
        const picked = engine.pick(uv.u, uv.v);
        if (picked) editor.setBrushColor(picked);
        return;
      }

      if (current.tool === "fill") {
        const uv = toUV(event.clientX, event.clientY);
        if (!uv || blocked(uv.u, uv.v)) return;
        const blockedReason = paintTargetBlocked(engine.getActivePaintLayer());
        if (blockedReason) {
          current.notifyPaintBlocked(blockedReason);
          return;
        }
        engine.fill(uv.u, uv.v, current.brushColor);
        return;
      }

      const uv = toUV(event.clientX, event.clientY);
      if (!uv || blocked(uv.u, uv.v)) return;
      const blockedReason = paintTargetBlocked(engine.getActivePaintLayer());
      if (blockedReason) {
        current.notifyPaintBlocked(blockedReason);
        return;
      }

      const point = toCanvas(uv.u, uv.v);
      painting.current = true;
      strokeTool.current = current.tool;
      if (SHAPE_TOOLS.has(current.tool)) {
        // Bentuk dimulai dari titik ini; belum digambar sampai pointer menarik.
        paintStart.current = { x: point.x, y: point.y };
        shapeMoved.current = false;
        hideHud();
      }
      engine.beginStroke(point.x, point.y, strokeOptions(event));
    };

    const onPointerMove = (event: PointerEvent) => {
      if (activePointers.current.has(event.pointerId)) {
        activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }

      // Hover mouse tanpa tombol ditekan: tampilkan kursor resize/rotate di handle.
      if (
        event.pointerType === "mouse" &&
        !activePointers.current.has(event.pointerId) &&
        !painting.current &&
        !rotating.current &&
        !transformDrag.current
      ) {
        updateHoverCursor(event.clientX, event.clientY);
      }

      // Dua jari: geser centroid = putar, ubah jarak = zoom.
      if (activePointers.current.size === 2) {
        const [a, b] = [...activePointers.current.values()];
        const centroid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const distance = Math.hypot(a.x - b.x, a.y - b.y);

        if (pinchDistance.current > 0) {
          const ratio = pinchDistance.current / Math.max(1, distance);
          viewState.setRadius(viewState.targetRadius * ratio);
          // Grab-the-case feel: drag left/right and up/down move the case
          // with the cursor, so the camera orbits the opposite way.
          viewState.rotate(
            -(centroid.x - lastPointer.current.x) * 0.008,
            -(centroid.y - lastPointer.current.y) * 0.006,
          );
        }

        pinchDistance.current = distance;
        lastPointer.current = centroid;
        return;
      }

      if (rotating.current) {
        // One remaining finger after a two-finger gesture must not keep orbiting.
        if (activePointers.current.size === 1 && event.pointerType !== "touch") {
          const dx = event.clientX - lastPointer.current.x;
          const dy = event.clientY - lastPointer.current.y;
          // Inverted vs the old camera-follow drag so the case rotates with
          // the pointer (right-click / Shift orbit, same as grabbing it).
          viewState.rotate(-dx * 0.008, -dy * 0.006);
          lastPointer.current = { x: event.clientX, y: event.clientY };
        }
        return;
      }

      // Drag layer (alat "move"): pindah, skala, atau putar.
      const drag = transformDrag.current;
      if (drag) {
        if (event.pointerId !== drag.pointerId) return;
        const pane = pointerToPanel(event.clientX, event.clientY);
        if (!pane) return;
        const current = settings.current;

        if (drag.mode === "move") {
          const x = clampValue(
            drag.origin.x + (pane.lx - drag.startPanel.lx) / panelW,
            LAYER_BOUNDS.minPosition,
            LAYER_BOUNDS.maxPosition,
          );
          const y = clampValue(
            drag.origin.y - (pane.ly - drag.startPanel.ly) / panelH,
            LAYER_BOUNDS.minPosition,
            LAYER_BOUNDS.maxPosition,
          );
          drag.last = { x, y };
          current.updateLayer(drag.id, { x, y });
          return;
        }

        if (drag.mode === "scale") {
          if (drag.startDist < 1e-5) return;
          const factor =
            Math.hypot(pane.lx - drag.center.lx, pane.ly - drag.center.ly) / drag.startDist;
          const width = clampValue(
            drag.origin.width * factor,
            LAYER_BOUNDS.minWidth,
            LAYER_BOUNDS.maxWidth,
          );
          const layer = current.layers.find((item) => item.id === drag.id);
          const patch: Partial<Layer> = { width };
          if (layer?.kind === "text") {
            const baseSize = drag.origin.fontSize ?? layer.fontSize ?? 64;
            patch.fontSize = Math.round(
              clampValue(baseSize * factor, TEXT_FONT_SIZE.min, TEXT_FONT_SIZE.max),
            );
          }
          drag.last = { ...drag.last, ...patch };
          current.updateLayer(drag.id, patch);
          return;
        }

        // Rotasi: sudut pointer terhadap pusat layer (bidang panel, +y ke atas).
        const angle = Math.atan2(pane.ly - drag.center.ly, pane.lx - drag.center.lx);
        const deltaDeg = ((angle - drag.startAngle) * 180) / Math.PI;
        let rotation = drag.origin.rotation - deltaDeg;
        rotation = ((((rotation + 180) % 360) + 360) % 360) - 180;
        const rounded = Math.round(rotation);
        drag.last = { rotation: rounded };
        current.updateLayer(drag.id, { rotation: rounded });
        return;
      }

      if (!painting.current) return;

      const uv = strokeUV(event.clientX, event.clientY);
      if (!uv) return;

      const point = toCanvas(uv.u, uv.v);
      const tool = strokeTool.current;

      if (SHAPE_TOOLS.has(tool)) {
        const start = paintStart.current;
        if (!start) return;
        const end = shapeEndPoint(point, start, event.shiftKey, tool);
        if (!shapeMoved.current) {
          if (Math.hypot(end.dx, end.dy) < SHAPE_MIN_DRAG) return;
          shapeMoved.current = true;
        }
        engine.extendStroke(end.x, end.y, strokeOptions(event));

        if (tool === "line") {
          const lengthMm = Math.hypot(end.dx, end.dy) * mmPerPx;
          const angle = (Math.atan2(end.dy, end.dx) * 180) / Math.PI;
          showHud(event.clientX, event.clientY, `${formatMm(lengthMm)} mm · ${Math.round(angle)}°`);
        } else {
          const wMm = Math.abs(end.dx) * mmPerPx;
          const hMm = Math.abs(end.dy) * mmPerPx;
          showHud(event.clientX, event.clientY, `${formatMm(wMm)} × ${formatMm(hMm)} mm`);
        }
        return;
      }

      engine.extendStroke(point.x, point.y, strokeOptions(event));
    };

    /** Batalkan goresan yang sedang berjalan (tombol Escape). */
    const cancelActiveStroke = () => {
      if (!painting.current) return false;
      painting.current = false;
      paintStart.current = null;
      shapeMoved.current = false;
      engine.cancelStroke();
      hideHud();
      return true;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && cancelActiveStroke()) event.preventDefault();
    };

    const finish = (event: PointerEvent) => {
      activePointers.current.delete(event.pointerId);

      const drag = transformDrag.current;
      if (drag && drag.pointerId === event.pointerId) {
        transformDrag.current = null;
        if (Object.keys(drag.last).length > 0) {
          settings.current.commitLayerChange(drag.id, drag.last);
        }
        if (event.pointerType === "mouse") canvas.style.cursor = "";
      }

      if (painting.current && activePointers.current.size === 0) {
        painting.current = false;
        if (SHAPE_TOOLS.has(strokeTool.current)) {
          // Klik tanpa tarik (atau pointer dibatalkan) tidak menaruh bentuk.
          const place = shapeMoved.current && event.type !== "pointercancel";
          paintStart.current = null;
          shapeMoved.current = false;
          hideHud();
          if (place) engine.endStroke();
          else engine.cancelStroke();
        } else {
          engine.endStroke();
        }
      }
      if (activePointers.current.size === 0) {
        rotating.current = false;
        pinchDistance.current = 0;
        // Kosongkan override inline agar kursor kembali mewarisi ikon alat
        // aktif dari container Canvas (yang ikut berubah saat ganti alat).
        if (event.pointerType === "mouse") {
          canvas.style.cursor = "";
          updateHoverCursor(event.clientX, event.clientY);
        }
      }
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY > 0 ? 1.12 : 1 / 1.12;
      viewState.zoomBy(factor);
    };

    const onContextMenu = (event: MouseEvent) => event.preventDefault();

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", finish);
    canvas.addEventListener("pointercancel", finish);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", finish);
      canvas.removeEventListener("pointercancel", finish);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown);
      hud.remove();
    };
  }, [camera, editor, engine, gl.domElement, panelRef, spec, viewState]);

  return null;
}
