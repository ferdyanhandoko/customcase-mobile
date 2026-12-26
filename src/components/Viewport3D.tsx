"use client";

import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Grid, Lightformer } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import { CasingModel } from "./CasingModel";
import { PainterOverlay } from "./PainterOverlay";
import { TransformGizmo } from "./TransformGizmo";
import { useEditor } from "@/lib/editor-context";
import { useSettings } from "@/lib/settings";
import { useTheme } from "@/lib/theme";
import { createAmbientFill } from "@/lib/ambient-fill";
import { computeCaseSpec } from "@/lib/case-spec";
import { VIEW } from "@/lib/constants";
import { renderExportSize } from "@/lib/export";
import { toolCursor } from "@/lib/tool-cursors";
import type { QualityLevel } from "@/lib/types";

/** Konfigurasi render per tingkat kualitas. */
const QUALITY_PRESETS: Record<
  QualityLevel,
  { dpr: [number, number]; shadows: boolean; shadowMapSize: number }
> = {
  low: { dpr: [0.75, 1], shadows: false, shadowMapSize: 512 },
  medium: { dpr: [1, 1.5], shadows: true, shadowMapSize: 1024 },
  high: { dpr: [1, 2], shadows: true, shadowMapSize: 2048 },
};

/** Kecepatan putar otomatis (rad per detik). */
const AUTO_ROTATE_SPEED = 0.18;

/**
 * Upper bound for the auto-rotate frame delta (seconds). While a background tab
 * is hidden, requestAnimationFrame pauses; when it resumes, R3F's clock reports
 * the whole hidden duration as one delta, which would make the orbit jump by
 * many radians. Capping keeps normal 60fps rotation unchanged while limiting
 * catch-up to one small step.
 */
const AUTO_ROTATE_MAX_DELTA = 0.1;

/** Warna lingkungan studio per tema. */
const ENVIRONMENT = {
  dark: { floor: "#101014", cell: "#23232e", section: "#3a3a48" },
  light: { floor: "#e6e7ee", cell: "#c3c5d2", section: "#9a9db0" },
} as const;

/**
 * Registers the 3D snapshot source with the editor. The drawing buffer is
 * rendered at the requested scale relative to the CSS viewport size, then the
 * previous renderer size/DPR is restored exactly. The editing gizmo is hidden
 * only while capturing so it never appears in exported renders. Cleanup
 * unregisters the callback so a dead canvas is never used.
 */
function SnapshotBridge() {
  const { gl, scene, camera, size } = useThree();
  const { registerSnapshot, setViewportSize } = useEditor();

  useEffect(() => {
    setViewportSize({
      width: Math.max(1, Math.round(size.width)),
      height: Math.max(1, Math.round(size.height)),
    });
  }, [setViewportSize, size.width, size.height]);

  useEffect(() => () => setViewportSize(null), [setViewportSize]);

  useEffect(() => {
    registerSnapshot((options) => {
      const overlay = scene.getObjectByName("editor-gizmo");
      const wasVisible = overlay?.visible ?? false;
      const prevPixelRatio = gl.getPixelRatio();
      const prevSize = gl.getSize(new THREE.Vector2());

      const target = renderExportSize(
        { width: size.width, height: size.height },
        options?.scale ?? 1,
      );
      if (!target) return null;
      const targetWidth = target.width;
      const targetHeight = target.height;

      let url: string | null = null;
      try {
        if (overlay) overlay.visible = false;
        gl.setPixelRatio(1);
        gl.setSize(targetWidth, targetHeight, false);
        gl.render(scene, camera);
        url = gl.domElement.toDataURL("image/png");
      } catch {
        url = null;
      } finally {
        if (overlay) overlay.visible = wasVisible;
        gl.setPixelRatio(prevPixelRatio);
        gl.setSize(prevSize.x, prevSize.y, false);
        gl.render(scene, camera);
      }
      return url;
    });
    return () => registerSnapshot(null);
  }, [gl, scene, camera, registerSnapshot, size.width, size.height]);

  return null;
}

/**
 * Kamera orbit: memajukan target rotasi pelan saat putar otomatis aktif.
 * Rotasi dihentikan bila rotasi dikunci atau pointer sedang ditekan di
 * atas canvas (pengguna sedang melukis/memutar manual).
 */
function CameraRig() {
  const { gl } = useThree();
  const { viewState, rotationLocked } = useEditor();
  const { settings } = useSettings();

  const pressed = useRef(false);
  // Salinan nilai terbaru agar callback useFrame tidak menangkap closure basi.
  const latest = useRef({ autoRotate: settings.autoRotate, locked: rotationLocked });

  useEffect(() => {
    latest.current = { autoRotate: settings.autoRotate, locked: rotationLocked };
  }, [settings.autoRotate, rotationLocked]);

  useEffect(() => {
    const canvas = gl.domElement;
    const onDown = () => {
      pressed.current = true;
    };
    const onUp = () => {
      pressed.current = false;
    };
    // pointerup didengarkan di window agar lepas di luar canvas tetap terdeteksi.
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const { autoRotate, locked } = latest.current;
    if (!autoRotate || locked || pressed.current) return;
    // Clamp the frame delta so resuming from a paused/background tab does not
    // apply the entire paused duration as one large rotation step.
    const dt = Math.min(delta, AUTO_ROTATE_MAX_DELTA);
    viewState.rotate(dt * AUTO_ROTATE_SPEED, 0);
  });

  return null;
}

/** Diffuse-only fill light; see `createAmbientFill` for why this is not an ambientLight. */
function AmbientFill({ intensity }: { intensity: number }) {
  const fill = useMemo(() => createAmbientFill(), []);
  // Free only the GPU copy so the light keeps working if the effect runs again.
  useEffect(() => () => fill.texture?.dispose(), [fill]);
  return <primitive object={fill} intensity={intensity} />;
}

/** Lantai studio + grid tipis (dipakai bila lingkungan ditampilkan). */
function StudioFloor({
  dark,
  showGrid,
  floorY,
}: {
  dark: boolean;
  showGrid: boolean;
  floorY: number;
}) {
  const colors = dark ? ENVIRONMENT.dark : ENVIRONMENT.light;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY, 0]} receiveShadow>
        <circleGeometry args={[16, 48]} />
        <meshStandardMaterial color={colors.floor} roughness={0.95} metalness={0} />
      </mesh>
      {showGrid && (
        <Grid
          position={[0, floorY + 0.002, 0]}
          args={[28, 28]}
          cellSize={0.6}
          cellThickness={0.5}
          cellColor={colors.cell}
          sectionSize={3}
          sectionThickness={1}
          sectionColor={colors.section}
          fadeDistance={26}
          fadeStrength={1.2}
          infiniteGrid
        />
      )}
    </group>
  );
}

/**
 * Panggung 3D: casing yang bisa dilukis sambil diputar.
 *
 * Latar dibuat transparan supaya gradien CSS di belakangnya terlihat,
 * sehingga terasa seperti studio produk. Kualitas render (dpr, bayangan),
 * lingkungan, dan pencahayaan mengikuti settings + tema aktif.
 */
export function Viewport3D() {
  const { engine, viewState, variantData, caseColor, showGrid, phoneModel, tool } = useEditor();
  const { settings } = useSettings();
  const { resolved } = useTheme();
  const panelRef = useRef<THREE.Mesh | null>(null);

  const quality = QUALITY_PRESETS[settings.quality];
  const dark = resolved === "dark";
  const floorY = computeCaseSpec(phoneModel, variantData).floorY;

  // Anisotropy maksimum membuat tekstur tetap tajam saat casing dimiringkan.
  useEffect(() => {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ??
      canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return;
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (!ext) return;
    const max = gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number;
    engine.setAnisotropy(Math.min(8, max));
  }, [engine]);

  return (
    <Canvas
      shadows={quality.shadows}
      dpr={quality.dpr}
      camera={{ fov: 34, near: 0.1, far: 100, position: [0, 0, VIEW.radius] }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      // Kursor mengikuti ikon alat aktif (termasuk saat diganti lewat shortcut);
      // PainterOverlay hanya menimpa sementara dengan "grabbing" saat memutar.
      style={{ touchAction: "none", cursor: toolCursor(tool) }}
    >
      {/* Pencahayaan adaptif tema: light mode lebih terang & bernuansa netral */}
      <AmbientFill intensity={dark ? 0.35 : 0.55} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={[dark ? "#0b0c11" : "#dfe3ee"]} />
        <Lightformer
          form="rect"
          intensity={dark ? 2.0 : 1.7}
          position={[0, 7, 4]}
          rotation={[-Math.PI / 2.6, 0, 0]}
          scale={[12, 6, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={dark ? 1.2 : 1.0}
          position={[-8, 2, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[9, 5, 1]}
          color={dark ? "#aebcff" : "#eef1ff"}
        />
        <Lightformer
          form="rect"
          intensity={dark ? 1.1 : 0.9}
          position={[8, 1, -2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[9, 5, 1]}
          color={dark ? "#ffd8b8" : "#fff2e2"}
        />
        <Lightformer
          form="ring"
          intensity={dark ? 1.5 : 1.3}
          position={[0, 3, -8]}
          scale={5}
          color="#ffffff"
        />
      </Environment>
      <directionalLight
        position={[4, 6, 8]}
        intensity={dark ? 2.0 : 1.6}
        color={dark ? "#ffffff" : "#f5f7ff"}
        castShadow
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-bias={-0.0005}
      >
        <orthographicCamera attach="shadow-camera" args={[-7, 7, 9, -9, 0.1, 40]} />
      </directionalLight>
      <directionalLight
        position={[-6, 2, 4]}
        intensity={dark ? 0.75 : 0.55}
        color={dark ? "#c9d7ff" : "#e9edff"}
      />
      <directionalLight
        position={[0, -5, -6]}
        intensity={dark ? 0.55 : 0.4}
        color={dark ? "#ffd9b0" : "#fdf3e7"}
      />
      <spotLight position={[0, 9, 2]} angle={0.7} penumbra={1} intensity={dark ? 1.1 : 0.75} />

      <CasingModel
        engine={engine}
        variant={variantData}
        caseColor={caseColor}
        panelRef={panelRef}
      />

      {/* Gizmo pindah / skala / putar layer di permukaan casing (alat move) */}
      <TransformGizmo />
      <PainterOverlay engine={engine} panelRef={panelRef} viewState={viewState} />
      <SnapshotBridge />
      <CameraRig />
      {settings.showEnvironment && <StudioFloor dark={dark} showGrid={showGrid} floorY={floorY} />}
    </Canvas>
  );
}
