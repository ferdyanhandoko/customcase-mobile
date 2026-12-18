"use client";

import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { createRoundedPanelGeometry } from "@/lib/geometry";
import { createLeatherRoughnessTexture } from "@/lib/textures";
import { CASE_BODY, PANEL } from "@/lib/constants";
import { useEditor } from "@/lib/editor-context";
import type { CaseVariant, LensType } from "@/lib/types";
import type { PaintEngine } from "@/lib/paint-engine";

type Props = {
  engine: PaintEngine;
  variant: CaseVariant;
  caseColor: string;
  panelRef: React.RefObject<THREE.Mesh | null>;
};

/** Tint kaca & cincin dalam tiap tipe lensa; parameter transmission tetap sama. */
const LENS_TINTS: Record<LensType, { glass: string; inner: string }> = {
  wide: { glass: "#05060d", inner: "#1b3b6f" },
  ultrawide: { glass: "#070511", inner: "#33306b" },
  tele: { glass: "#04090c", inner: "#0f4d55" },
};

/** Jarak lensa & flash di atas permukaan island (satuan scene). */
const LENS_LIFT = 0.03;
const INNER_LIFT = 0.066;
const FLASH_LIFT = 0.02;

/** Rasio cincin dalam lensa terhadap radius lensa. */
const INNER_RATIO = 0.62;

/** Radius capsule tombol samping. */
const BUTTON_RADIUS = 0.032;

/** Ring magnetis gaya MagSafe (koordinat lokal bodi). */
const MAG_RING = { x: 0, y: -0.7, r: 0.62, tube: 0.02, lift: 0.012 } as const;

/**
 * Model casing 3D prosedural. Layout modul kamera, tombol, dan aksen
 * mengikuti `phoneModel` aktif (dari EditorContext); bodi & panel cetak
 * tetap identik untuk semua model sehingga kanvas lukisan dipakai ulang.
 *
 * Panel punggung (yang membawa CanvasTexture) diberi ref supaya lapisan
 * interaksi bisa melakukan raycast ke permukaan yang tepat.
 */
export function CasingModel({ engine, variant, caseColor, panelRef }: Props) {
  const { phoneModel } = useEditor();
  const { island, lenses, flash, magRing, buttons } = phoneModel;

  const depth = variant.depth;
  const radius = Math.min(variant.bodyRadius, depth / 2 - 0.004);
  const backZ = depth / 2;

  const leather = useMemo(
    () => (variant.texture === "leather" ? createLeatherRoughnessTexture() : null),
    [variant.texture],
  );

  // Warna bodi diberi kedalaman lewat offset lightness kecil sesuai varian.
  const bodyColor = useMemo(
    () => new THREE.Color(caseColor).offsetHSL(0, 0, variant.tint * 0.12),
    [caseColor, variant.tint],
  );

  const panelGeometry = useMemo(
    () => createRoundedPanelGeometry(PANEL.width, PANEL.height, PANEL.radius),
    [],
  );

  // Island mengikuti model aktif; dibuat ulang hanya saat dimensinya berubah.
  const islandGeometry = useMemo(
    () => createRoundedPanelGeometry(island.width, island.height, island.radius),
    [island.width, island.height, island.radius],
  );

  // Silinder & lingkaran satuan: semua lensa/flash memakai scale (r, 1, r)
  // sehingga tidak ada geometri baru per lensa.
  const lensGeometry = useMemo(() => new THREE.CylinderGeometry(1, 1, 0.07, 32), []);
  const flashGeometry = useMemo(() => new THREE.CylinderGeometry(1, 1, 0.05, 20), []);
  const innerGeometry = useMemo(() => new THREE.CircleGeometry(1, 32), []);

  // Ring magnetis hanya dibuat bila model memilikinya.
  const magRingGeometry = useMemo(
    () => (magRing ? new THREE.TorusGeometry(MAG_RING.r, MAG_RING.tube, 12, 64) : null),
    [magRing],
  );

  useEffect(() => {
    return () => {
      panelGeometry.dispose();
      islandGeometry.dispose();
      lensGeometry.dispose();
      flashGeometry.dispose();
      innerGeometry.dispose();
      magRingGeometry?.dispose();
      leather?.dispose();
    };
  }, [
    panelGeometry,
    islandGeometry,
    lensGeometry,
    flashGeometry,
    innerGeometry,
    magRingGeometry,
    leather,
  ]);

  return (
    <group>
      <RoundedBox
        args={[CASE_BODY.width, CASE_BODY.height, depth]}
        radius={radius}
        smoothness={6}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color={bodyColor}
          roughness={variant.roughness}
          metalness={variant.metalness}
          clearcoat={variant.clearcoat}
          clearcoatRoughness={variant.clearcoatRoughness}
          roughnessMap={leather ?? undefined}
          sheen={variant.texture === "leather" ? 0.35 : 0}
          sheenColor={variant.texture === "leather" ? "#b08a5a" : "#ffffff"}
          iridescence={variant.iridescence ?? 0}
          iridescenceIOR={1.3}
          iridescenceThicknessRange={[120, 500]}
        />
      </RoundedBox>

      {/* Panel cetak (membawa tekstur kanvas) */}
      <mesh
        ref={panelRef}
        geometry={panelGeometry}
        position={[0, 0, backZ + 0.004]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={engine.texture}
          transparent
          alphaTest={0.01}
          roughness={Math.min(1, variant.roughness + 0.05)}
          metalness={variant.metalness}
          clearcoat={variant.clearcoat}
          clearcoatRoughness={variant.clearcoatRoughness}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Modul kamera mengikuti layout model aktif (panel-local) */}
      <group position={[island.x, island.y, 0]}>
        <mesh
          geometry={islandGeometry}
          position={[0, 0, backZ + island.depth / 2]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#101018"
            roughness={0.3}
            metalness={0.55}
            clearcoat={1}
            clearcoatRoughness={0.12}
          />
        </mesh>

        {lenses.map((lens, index) => {
          const tint = LENS_TINTS[lens.type];
          return (
            <group key={`${lens.type}-${index}`} position={[lens.x, lens.y, 0]}>
              {/* Badan lensa: silinder satuan diskalakan jadi radius r */}
              <mesh
                geometry={lensGeometry}
                position={[0, 0, backZ + island.depth + LENS_LIFT]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[lens.r, 1, lens.r]}
              >
                <meshPhysicalMaterial
                  color={tint.glass}
                  transmission={0.55}
                  thickness={0.1}
                  roughness={0.05}
                  metalness={0.1}
                  clearcoat={1}
                  clearcoatRoughness={0}
                  ior={1.6}
                />
              </mesh>
              {/* Cincin kaca dalam berwarna sesuai tipe lensa */}
              <mesh
                geometry={innerGeometry}
                position={[0, 0, backZ + island.depth + INNER_LIFT]}
                scale={[lens.r * INNER_RATIO, lens.r * INNER_RATIO, 1]}
              >
                <meshStandardMaterial color={tint.inner} metalness={0.9} roughness={0.08} />
              </mesh>
            </group>
          );
        })}

        {flash && (
          <mesh
            geometry={flashGeometry}
            position={[flash.x, flash.y, backZ + island.depth + FLASH_LIFT]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[flash.r, 1, flash.r]}
          >
            <meshStandardMaterial color="#fff3b0" emissive="#ffe066" emissiveIntensity={1.6} />
          </mesh>
        )}
      </group>

      {/* Ring magnetis tipis di punggung (model tertentu) */}
      {magRingGeometry && (
        <mesh geometry={magRingGeometry} position={[MAG_RING.x, MAG_RING.y, backZ + MAG_RING.lift]}>
          <meshStandardMaterial
            color="#9d9da8"
            metalness={0.85}
            roughness={0.3}
            transparent
            opacity={0.55}
          />
        </mesh>
      )}

      {/* Tombol samping mengikuti data model */}
      {buttons.map((button, index) => (
        <mesh
          key={`${button.side}-${index}`}
          position={[
            button.side === "left" ? -CASE_BODY.width / 2 + 0.01 : CASE_BODY.width / 2 - 0.01,
            button.y,
            0,
          ]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <capsuleGeometry args={[BUTTON_RADIUS, button.length, 6, 16]} />
          <meshStandardMaterial color={variant.accent} roughness={0.4} metalness={0.25} />
        </mesh>
      ))}

      {/* Bumper sudut (varian armor) */}
      {variant.bumpers &&
        [
          [-1, 1],
          [1, 1],
          [-1, -1],
          [1, -1],
        ].map(([sx, sy]) => (
          <mesh
            key={`${sx}-${sy}`}
            position={[
              sx * (CASE_BODY.width / 2 - radius * 0.75),
              sy * (CASE_BODY.height / 2 - radius * 0.75),
              0,
            ]}
            castShadow
          >
            <sphereGeometry args={[radius * 1.35, 20, 20]} />
            <meshStandardMaterial color={variant.accent} roughness={0.55} metalness={0.1} />
          </mesh>
        ))}
    </group>
  );
}
