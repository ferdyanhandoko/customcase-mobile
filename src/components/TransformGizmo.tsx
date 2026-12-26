"use client";

import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { useEditor } from "@/lib/editor-context";
import { computeCaseSpec } from "@/lib/case-spec";
import { PANEL_SURFACE_OFFSET, VIEW } from "@/lib/constants";
import { GIZMO_ROTATE_STEM, layerGizmoGeometry } from "@/lib/layer-transform";

/** Warna bingkai & handle (kontras di latar terang maupun gelap). */
const COLORS = {
  dark: "#0b0b12",
  accent: "#e879f9",
  white: "#ffffff",
  knob: "#c026d3",
} as const;

/** Tebal bingkai aksen & garis tepi gelap (unit scene). */
const BORDER = 0.014;
const BORDER_OUTLINE = 0.032;
/** Z lokal tambahan agar bingkai tidak z-fighting dengan garis tepi. */
const BORDER_Z = 0.0007;
/** Radius bola handle (unit scene, diskalakan agar konstan di layar). */
const HANDLE_R_OUTLINE = 0.086;
const HANDLE_R_FILL = 0.064;
const HANDLE_R_KNOB = 0.032;

/**
 * Gizmo transformasi layer di permukaan casing 3D.
 *
 * Tampil saat alat "move" aktif dan ada layer terpilih yang terlihat:
 *  - bingkai kotak layer
 *  - empat handle sudut (ubah ukuran)
 *  - satu handle atas dengan garis penghubung (putar)
 *
 * Ukuran handle mengikuti jarak kamera agar tetap mudah dipegang saat zoom.
 * Root group dinamai "editor-gizmo" supaya SnapshotBridge dapat
 * menyembunyikannya sementara saat mengekspor render 3D.
 */
export function TransformGizmo() {
  const { tool, selectedLayer, phoneModel, variantData } = useEditor();
  const spec = useMemo(() => computeCaseSpec(phoneModel, variantData), [phoneModel, variantData]);

  const materials = useMemo(
    () => ({
      dark: new THREE.MeshBasicMaterial({ color: COLORS.dark, toneMapped: false }),
      accent: new THREE.MeshBasicMaterial({ color: COLORS.accent, toneMapped: false }),
      white: new THREE.MeshBasicMaterial({ color: COLORS.white, toneMapped: false }),
      knob: new THREE.MeshBasicMaterial({ color: COLORS.knob, toneMapped: false }),
    }),
    [],
  );
  const geometries = useMemo(
    () => ({
      box: new THREE.BoxGeometry(1, 1, 1),
      sphere: new THREE.SphereGeometry(1, 20, 12),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((material) => material.dispose());
      geometries.box.dispose();
      geometries.sphere.dispose();
    };
  }, [materials, geometries]);

  const handleRefs = useRef<Array<THREE.Group | null>>([]);
  const visible =
    tool === "move" && !!selectedLayer && selectedLayer.visible && selectedLayer.kind !== "paint";

  // Skala handle mengikuti jarak kamera ke origin (radius orbit) agar ukuran
  // tampak di layar tetap konstan saat zoom.
  useFrame(({ camera }) => {
    if (!visible) return;
    const k = THREE.MathUtils.clamp(camera.position.length() / VIEW.radius, 0.55, 2.4);
    for (const group of handleRefs.current) {
      if (group) group.scale.setScalar(k);
    }
  });

  if (!visible || !selectedLayer) {
    return <group name="editor-gizmo" visible={false} />;
  }

  const pw = spec.panelSizeScene.width;
  const ph = spec.panelSizeScene.height;
  const g = layerGizmoGeometry(selectedLayer, pw, ph);
  const z = spec.zPlateBackScene + PANEL_SURFACE_OFFSET + 0.0014;

  const w = g.halfW * 2;
  const h = g.halfH * 2;
  const accentLenW = w + BORDER;
  const accentLenH = h + BORDER;
  const outlineLenW = w + BORDER_OUTLINE;
  const outlineLenH = h + BORDER_OUTLINE;
  const stemY = g.halfH + GIZMO_ROTATE_STEM / 2;

  const borderSides: { pos: [number, number]; scale: [number, number] }[] = [
    { pos: [0, g.halfH], scale: [outlineLenW, BORDER_OUTLINE] },
    { pos: [0, -g.halfH], scale: [outlineLenW, BORDER_OUTLINE] },
    { pos: [g.halfW, 0], scale: [BORDER_OUTLINE, outlineLenH] },
    { pos: [-g.halfW, 0], scale: [BORDER_OUTLINE, outlineLenH] },
  ];
  const accentSides: { pos: [number, number]; scale: [number, number] }[] = [
    { pos: [0, g.halfH], scale: [accentLenW, BORDER] },
    { pos: [0, -g.halfH], scale: [accentLenW, BORDER] },
    { pos: [g.halfW, 0], scale: [BORDER, accentLenH] },
    { pos: [-g.halfW, 0], scale: [BORDER, accentLenH] },
  ];

  const handles: [number, number][] = [
    [-g.halfW, g.halfH],
    [g.halfW, g.halfH],
    [-g.halfW, -g.halfH],
    [g.halfW, -g.halfH],
    [0, g.halfH + GIZMO_ROTATE_STEM],
  ];

  return (
    <group name="editor-gizmo" visible>
      <group position={[g.cx, g.cy, z]} rotation={[0, 0, g.rot]}>
        {/* Bingkai kotak layer: garis gelap + aksen di atasnya */}
        {borderSides.map((side, i) => (
          <mesh
            key={`outline-${i}`}
            geometry={geometries.box}
            material={materials.dark}
            position={[side.pos[0], side.pos[1], 0]}
            scale={[side.scale[0], side.scale[1], 0.0012]}
          />
        ))}
        {accentSides.map((side, i) => (
          <mesh
            key={`accent-${i}`}
            geometry={geometries.box}
            material={materials.accent}
            position={[side.pos[0], side.pos[1], BORDER_Z]}
            scale={[side.scale[0], side.scale[1], 0.0012]}
          />
        ))}

        {/* Handle & garis penghubung (disembunyikan bila layer terkunci) */}
        {!selectedLayer.locked && (
          <>
            <mesh
              geometry={geometries.box}
              material={materials.dark}
              position={[0, stemY, 0]}
              scale={[0.036, GIZMO_ROTATE_STEM, 0.0012]}
            />
            <mesh
              geometry={geometries.box}
              material={materials.accent}
              position={[0, stemY, BORDER_Z]}
              scale={[BORDER, GIZMO_ROTATE_STEM, 0.0012]}
            />
            {handles.map(([hx, hy], i) => (
              <group key={`handle-${i}`} position={[hx, hy, 0]}>
                <group
                  ref={(el) => {
                    handleRefs.current[i] = el;
                  }}
                >
                  <mesh
                    geometry={geometries.sphere}
                    material={materials.dark}
                    position={[0, 0, HANDLE_R_OUTLINE]}
                    scale={HANDLE_R_OUTLINE}
                  />
                  <mesh
                    geometry={geometries.sphere}
                    material={materials.white}
                    position={[0, 0, HANDLE_R_OUTLINE + 0.034]}
                    scale={HANDLE_R_FILL}
                  />
                  <mesh
                    geometry={geometries.sphere}
                    material={materials.knob}
                    position={[0, 0, HANDLE_R_OUTLINE + 0.066]}
                    scale={HANDLE_R_KNOB}
                  />
                </group>
              </group>
            ))}
          </>
        )}
      </group>
    </group>
  );
}
