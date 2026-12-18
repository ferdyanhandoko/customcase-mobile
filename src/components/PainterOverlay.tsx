"use client";

import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { useEditor } from "@/lib/editor-context";
import type { ViewState } from "@/lib/view-state";
import type { PaintEngine, StrokeOptions } from "@/lib/paint-engine";
import { computeCaseSpec } from "@/lib/case-spec";
import { getShapeMode } from "@/lib/shape-mode";
import { BRUSH, SCENE_PER_MM } from "@/lib/constants";

type Props = {
  engine: PaintEngine;
  panelRef: React.RefObject<THREE.Mesh | null>;
  viewState: ViewState;
};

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
 *   - klik kiri          -> melukis
 *   - klik kanan / Shift -> memutar casing
 *   - dua jari (touch)   -> memutar casing
 *   - roda mouse         -> zoom
 *   - satu jari (touch)  -> melukis (bisa dilukis sambil diputar dengan 2 jari)
 */
export function PainterOverlay({ engine, panelRef, viewState }: Props) {
  const editor = useEditor();
  const { camera, gl } = useThree();

  const raycaster = useRef(new THREE.Raycaster());
  const ndc = useRef(new THREE.Vector2());

  const activePointers = useRef(new Map<number, { x: number; y: number }>());
  const painting = useRef(false);
  const rotating = useRef(false);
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
  });

  useEffect(() => {
    settings.current = {
      tool: editor.tool,
      brushColor: editor.brushColor,
      brushSize: editor.brushSize,
      brushOpacity: editor.brushOpacity,
      rotationLocked: editor.rotationLocked,
      selectLayer: editor.selectLayer,
    };
    viewState.setLocked(editor.rotationLocked);
  }, [
    editor.tool,
    editor.brushColor,
    editor.brushSize,
    editor.brushOpacity,
    editor.rotationLocked,
    editor.selectLayer,
    viewState,
  ]);

  // Sinkronkan mode simetri ke mesin lukis.
  useEffect(() => {
    engine.setSymmetry(editor.symmetry);
  }, [engine, editor.symmetry]);

  // Area cetak & eksklusi kamera mengikuti model HP + varian casing aktif.
  useEffect(() => {
    const spec = computeCaseSpec(editor.phoneModel, editor.variantData);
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
  }, [engine, editor.phoneModel, editor.variantData]);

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

    // Area terlarang (lubang kamera presisi) dibaca dari mesin lukis.
    const blocked = (u: number, v: number) => engine.isExcludedUV(u, v);

    /** UV (v=0 di bawah) -> piksel kanvas (y=0 di atas). */
    const toCanvas = (u: number, v: number) => ({
      x: u * engine.width,
      y: (1 - v) * engine.height,
    });

    /** Opsi goresan untuk event pointer: tool, tekanan, dan bentuk. */
    const strokeOptions = (event: PointerEvent): StrokeOptions => {
      const current = settings.current;
      const options: StrokeOptions = {
        color: current.brushColor,
        size: pressureSize(event, current.brushSize),
        opacity: current.brushOpacity,
        erase: current.tool === "eraser",
      };
      if (
        current.tool === "line" ||
        current.tool === "rect" ||
        current.tool === "ellipse"
      ) {
        options.shape = { kind: current.tool, mode: getShapeMode() };
      }
      return options;
    };

    const onPointerDown = (event: PointerEvent) => {
      canvas.setPointerCapture(event.pointerId);
      activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      const multi = activePointers.current.size > 1;
      const wantsRotate =
        event.button === 2 || event.button === 1 || event.shiftKey || multi;

      if (wantsRotate) {
        // Dua jari: mulai pinch-zoom, jangan melukis.
        painting.current = false;
        rotating.current = true;
        if (event.pointerType === "mouse") canvas.style.cursor = "grabbing";
        lastPointer.current = { x: event.clientX, y: event.clientY };
        if (activePointers.current.size === 2) {
          const [a, b] = [...activePointers.current.values()];
          pinchDistance.current = Math.hypot(a.x - b.x, a.y - b.y);
        }
        return;
      }

      const current = settings.current;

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
        engine.fill(uv.u, uv.v, current.brushColor);
        return;
      }

      const uv = toUV(event.clientX, event.clientY);
      if (!uv || blocked(uv.u, uv.v)) return;

      const point = toCanvas(uv.u, uv.v);
      painting.current = true;
      engine.beginStroke(point.x, point.y, strokeOptions(event));
    };

    const onPointerMove = (event: PointerEvent) => {
      if (activePointers.current.has(event.pointerId)) {
        activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }

      // Dua jari: geser centroid = putar, ubah jarak = zoom.
      if (activePointers.current.size === 2) {
        const [a, b] = [...activePointers.current.values()];
        const centroid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const distance = Math.hypot(a.x - b.x, a.y - b.y);

        if (pinchDistance.current > 0) {
          const ratio = pinchDistance.current / Math.max(1, distance);
          viewState.setRadius(viewState.targetRadius * ratio);
          viewState.rotate(
            (centroid.x - lastPointer.current.x) * 0.008,
            (centroid.y - lastPointer.current.y) * 0.006,
          );
        }

        pinchDistance.current = distance;
        lastPointer.current = centroid;
        return;
      }

      if (rotating.current) {
        if (activePointers.current.size === 1 && event.pointerType === "mouse") {
          const dx = event.clientX - lastPointer.current.x;
          const dy = event.clientY - lastPointer.current.y;
          viewState.rotate(dx * 0.008, dy * 0.006);
          lastPointer.current = { x: event.clientX, y: event.clientY };
        }
        return;
      }

      if (!painting.current) return;

      const uv = toUV(event.clientX, event.clientY);
      if (!uv) return;

      const point = toCanvas(uv.u, uv.v);
      engine.extendStroke(point.x, point.y, strokeOptions(event));
    };

    const finish = (event: PointerEvent) => {
      activePointers.current.delete(event.pointerId);

      if (painting.current && activePointers.current.size === 0) {
        painting.current = false;
        engine.endStroke();
      }
      if (activePointers.current.size === 0) {
        rotating.current = false;
        pinchDistance.current = 0;
        // Kosongkan override inline agar kursor kembali mewarisi ikon alat
        // aktif dari container Canvas (yang ikut berubah saat ganti alat).
        if (event.pointerType === "mouse") canvas.style.cursor = "";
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

    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", finish);
      canvas.removeEventListener("pointercancel", finish);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("contextmenu", onContextMenu);
    };
  }, [camera, editor, engine, gl.domElement, panelRef, viewState]);

  return null;
}
