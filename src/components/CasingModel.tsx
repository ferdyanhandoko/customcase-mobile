"use client";

import * as THREE from "three";
import { useEffect, useMemo } from "react";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { PANEL_SURFACE_OFFSET, SCENE_PER_MM } from "@/lib/constants";
import { computeCaseSpec } from "@/lib/case-spec";
import {
  buildBeveledRectGeometry,
  buildBezelGeometries,
  buildOffsetPlaneGeometry,
  buildPanelGeometry,
  buildPhoneBodyGeometry,
  buildPlateGeometry,
  buildShellGeometry,
} from "@/lib/case-geometry";
import { createLeatherRoughnessTexture } from "@/lib/textures";
import { useEditor } from "@/lib/editor-context";
import type { CaseVariant, PhoneModel } from "@/lib/types";
import type { PaintEngine } from "@/lib/paint-engine";

const U = SCENE_PER_MM;

type Props = {
  engine: PaintEngine;
  variant: CaseVariant;
  caseColor: string;
  panelRef: React.RefObject<THREE.Mesh | null>;
};

type CamMats = {
  ring: THREE.MeshPhysicalMaterial;
  glassBase: THREE.MeshPhysicalMaterial;
  lensGlass: THREE.MeshPhysicalMaterial;
  lensInner: THREE.MeshPhysicalMaterial;
  lensCore: THREE.MeshStandardMaterial;
  flash: THREE.MeshPhysicalMaterial;
  laser: THREE.MeshPhysicalMaterial;
  temp: THREE.MeshPhysicalMaterial;
  screen: THREE.MeshPhysicalMaterial;
  frontBlack: THREE.MeshPhysicalMaterial;
  phoneBack: THREE.MeshPhysicalMaterial;
  islandGlass: THREE.MeshPhysicalMaterial;
  islandMetal: THREE.MeshPhysicalMaterial;
  visorMetal: THREE.MeshPhysicalMaterial;
  phoneFrame: THREE.MeshPhysicalMaterial;
};

function makeCamMats(model: PhoneModel): CamMats {
  return {
    ring: new THREE.MeshPhysicalMaterial({
      color: "#c6c9ce",
      metalness: 1,
      roughness: 0.22,
      clearcoat: 0.4,
      clearcoatRoughness: 0.25,
    }),
    glassBase: new THREE.MeshPhysicalMaterial({
      color: "#0e1015",
      metalness: 0.55,
      roughness: 0.26,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.55,
    }),
    lensGlass: new THREE.MeshPhysicalMaterial({
      color: "#0a1224",
      metalness: 0.65,
      roughness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 0.95,
    }),
    lensInner: new THREE.MeshPhysicalMaterial({
      color: "#1a2a55",
      emissive: "#0b1530",
      emissiveIntensity: 0.6,
      metalness: 0.8,
      roughness: 0.15,
    }),
    lensCore: new THREE.MeshStandardMaterial({
      color: "#03050b",
      metalness: 0.6,
      roughness: 0.1,
    }),
    flash: new THREE.MeshPhysicalMaterial({
      color: "#fff1c4",
      emissive: "#ffe9a8",
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.1,
      clearcoat: 1,
    }),
    laser: new THREE.MeshPhysicalMaterial({
      color: "#0c0e13",
      metalness: 0.5,
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    }),
    temp: new THREE.MeshPhysicalMaterial({
      color: "#e4e8ec",
      metalness: 0.2,
      roughness: 0.35,
      clearcoat: 0.6,
    }),
    screen: new THREE.MeshPhysicalMaterial({
      color: "#05070c",
      metalness: 0.15,
      roughness: 0.07,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 0.45,
      side: THREE.DoubleSide,
    }),
    frontBlack: new THREE.MeshPhysicalMaterial({
      color: "#000000",
      roughness: 0.15,
      metalness: 0.2,
      clearcoat: 1,
    }),
    phoneBack: new THREE.MeshPhysicalMaterial({
      color: model.colors.back,
      metalness: 0.35,
      roughness: 0.32,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
    }),
    islandGlass: new THREE.MeshPhysicalMaterial({
      color: model.colors.back,
      metalness: 0.4,
      roughness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.45,
    }),
    islandMetal: new THREE.MeshPhysicalMaterial({
      color: model.colors.frame,
      metalness: 0.9,
      roughness: 0.24,
      clearcoat: 0.4,
      clearcoatRoughness: 0.25,
      envMapIntensity: 0.8,
    }),
    visorMetal: new THREE.MeshPhysicalMaterial({
      color: model.colors.frame,
      metalness: 0.92,
      roughness: 0.2,
      clearcoat: 0.5,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.8,
    }),
    phoneFrame: new THREE.MeshPhysicalMaterial({
      color: model.colors.frame,
      metalness: 0.65,
      roughness: 0.4,
      clearcoat: 0.2,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.7,
    }),
  };
}

function disposeMats(mats: CamMats) {
  for (const m of Object.values(mats)) m.dispose();
}

/** Satu unit lensa: barrel logam + kaca + cincin & inti lensa. */
function LensUnit({
  x,
  y,
  baseZ,
  r,
  glassR,
  height,
  mats,
  sensor = false,
}: {
  x: number;
  y: number;
  baseZ: number;
  r: number;
  glassR: number;
  height: number;
  mats: CamMats;
  sensor?: boolean;
}) {
  const h = height * U;
  return (
    <group position={[x * U, y * U, baseZ]}>
      <mesh position={[0, 0, h / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r * U, r * U, h, 40]} />
        <primitive object={mats.ring} attach="material" />
      </mesh>
      <mesh position={[0, 0, h + 0.00015]}>
        <circleGeometry args={[glassR * U, 40]} />
        <primitive object={sensor ? mats.laser : mats.lensGlass} attach="material" />
      </mesh>
      {!sensor && (
        <>
          <mesh position={[0, 0, h + 0.00025]}>
            <ringGeometry args={[glassR * U * 0.5, glassR * U * 0.62, 32]} />
            <primitive object={mats.lensInner} attach="material" />
          </mesh>
          <mesh position={[0, 0, h + 0.0003]}>
            <circleGeometry args={[glassR * U * 0.48, 32]} />
            <primitive object={mats.lensCore} attach="material" />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * Model casing 3D berdasarkan ukuran nyata HP (mm) + varian casing.
 *
 * Struktur:
 *  - Dinding casing (sweep profil) dengan bukaan USB-C & speaker di bawah.
 *  - Pelat punggung solid dengan lubang kamera sesuai modul HP.
 *  - Cincin bibir pelindung kamera di tiap lubang.
 *  - Panel cetak (membawa tekstur kanvas, UV ternormalisasi 0..1).
 *  - Modul kamera, kaca layar, dan tombol pada bodi HP di dalam casing.
 */
export function CasingModel({ engine, variant, caseColor, panelRef }: Props) {
  const { phoneModel } = useEditor();
  const spec = useMemo(() => computeCaseSpec(phoneModel, variant), [phoneModel, variant]);

  /* ------------------------------ geometri ------------------------------- */

  const geometries = useMemo(() => {
    const shell = buildShellGeometry(spec);
    const plate = buildPlateGeometry(spec);
    const panel = buildPanelGeometry(spec);
    const bezels = buildBezelGeometries(spec);
    const glass = buildOffsetPlaneGeometry(spec, -phoneModel.front.glassInset, "front");
    const back = buildOffsetPlaneGeometry(spec, -0.4, "back");
    const phoneBody = buildPhoneBodyGeometry(spec);

    let island: THREE.BufferGeometry | null = null;
    const base = phoneModel.camera.base;
    if (base) {
      const bev = Math.min(0.35, base.depth * 0.4, base.width * 0.1, base.height * 0.1);
      island = buildBeveledRectGeometry(base.width, base.height, base.radius, base.depth, bev);
    }
    let windowGeo: THREE.BufferGeometry | null = null;
    const win = phoneModel.camera.window;
    if (win) {
      const bev = Math.min(0.14, win.depth * 0.45);
      windowGeo = buildBeveledRectGeometry(win.width, win.height, win.radius, win.depth, bev);
    }
    let frontCutout: THREE.BufferGeometry | null = null;
    const f = phoneModel.front;
    if (f.cutout !== "none" && f.cutoutWidth && f.cutoutHeight) {
      frontCutout = buildBeveledRectGeometry(
        f.cutoutWidth,
        f.cutoutHeight,
        f.cutoutRadius ?? f.cutoutHeight / 2,
        0.3,
        0.08,
      );
    }
    return { shell, plate, panel, bezels, glass, back, phoneBody, island, windowGeo, frontCutout };
  }, [spec, phoneModel]);

  useEffect(() => {
    return () => {
      geometries.shell.dispose();
      geometries.plate.dispose();
      geometries.panel.dispose();
      geometries.bezels.forEach((g) => g.dispose());
      geometries.glass.dispose();
      geometries.back.dispose();
      geometries.phoneBody.dispose();
      geometries.island?.dispose();
      geometries.windowGeo?.dispose();
      geometries.frontCutout?.dispose();
    };
  }, [geometries]);

  const buttonGeos = useMemo(() => {
    const b = spec.buttonShape;
    return spec.buttons.map(
      (btn) =>
        new RoundedBoxGeometry(
          b.thick * U,
          (btn.length + b.lengthPad) * U,
          b.widthZ * U,
          3,
          b.radius * U,
        ),
    );
  }, [spec]);

  useEffect(() => () => buttonGeos.forEach((g) => g.dispose()), [buttonGeos]);

  /* ------------------------------ material ------------------------------- */

  const leather = useMemo(
    () => (variant.texture === "leather" ? createLeatherRoughnessTexture() : null),
    [variant.texture],
  );
  useEffect(() => () => leather?.dispose(), [leather]);

  const bodyColor = useMemo(
    () => new THREE.Color(caseColor).offsetHSL(0, 0, variant.tint * 0.12),
    [caseColor, variant.tint],
  );

  const leatherMap = leather ? { roughnessMap: leather } : {};

  const bodyMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: bodyColor,
        roughness: variant.roughness,
        metalness: variant.metalness,
        clearcoat: variant.clearcoat,
        clearcoatRoughness: variant.clearcoatRoughness,
        ...leatherMap,
        sheen: variant.texture === "leather" ? 0.35 : 0,
        sheenColor: variant.texture === "leather" ? "#b08a5a" : "#ffffff",
        iridescence: variant.iridescence ?? 0,
        iridescenceIOR: 1.3,
        iridescenceThicknessMinimum: 120,
        iridescenceThicknessMaximum: 500,
        envMapIntensity: 0.9,
        side: THREE.DoubleSide,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bodyColor, variant, leather],
  );

  const panelMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: engine.texture,
        transparent: true,
        alphaTest: 0.01,
        roughness: Math.min(1, variant.roughness + 0.05),
        metalness: variant.metalness,
        clearcoat: variant.clearcoat,
        clearcoatRoughness: variant.clearcoatRoughness,
        ...leatherMap,
        iridescence: variant.iridescence ?? 0,
        iridescenceIOR: 1.3,
        iridescenceThicknessMinimum: 120,
        iridescenceThicknessMaximum: 500,
        envMapIntensity: 0.9,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [engine, variant, leather],
  );

  const camMats = useMemo(() => makeCamMats(phoneModel), [phoneModel]);

  useEffect(() => () => bodyMat.dispose(), [bodyMat]);
  useEffect(() => () => panelMat.dispose(), [panelMat]);
  useEffect(() => () => disposeMats(camMats), [camMats]);

  /* --------------------------- posisi kamera HP -------------------------- */

  const camera = phoneModel.camera;
  const baseHeight = camera.base?.depth ?? 0;
  const windowHeight = camera.window?.depth ?? 0;
  const sensorBaseZ = spec.zPhoneBackScene + baseHeight * U;
  const lensBaseZ =
    spec.zPhoneBackScene +
    (camera.kind === "visor" ? baseHeight + windowHeight : baseHeight) * U;

  const f = phoneModel.front;
  const cutoutY = (phoneModel.body.height / 2 - (f.cutoutFromTop ?? 0)) * U;

  return (
    <group>
      {/* Dinding casing (dengan bukaan port & speaker) */}
      <mesh geometry={geometries.shell} material={bodyMat} castShadow receiveShadow />
      {/* Pelat punggung dengan lubang kamera */}
      <mesh geometry={geometries.plate} material={bodyMat} castShadow receiveShadow />
      {/* Bibir pelindung kamera */}
      {geometries.bezels.map((g, i) => (
        <mesh key={`bezel-${i}`} geometry={g} material={bodyMat} castShadow receiveShadow />
      ))}
      {/* Panel cetak (target raycast kuas) */}
      <mesh
        ref={panelRef}
        geometry={geometries.panel}
        position={[0, 0, spec.zPlateBackScene + PANEL_SURFACE_OFFSET]}
        material={panelMat}
      />

      {/* Bodi HP di dalam casing: pelat punggung & kaca layar */}
      <mesh
        geometry={geometries.back}
        position={[0, 0, spec.zPhoneBackScene]}
        material={camMats.phoneBack}
      />
      <mesh geometry={geometries.phoneBody} material={camMats.phoneFrame} />
      <mesh
        geometry={geometries.glass}
        position={[0, 0, spec.zPhoneFrontScene]}
        material={camMats.screen}
      />
      {geometries.frontCutout && (
        <mesh
          geometry={geometries.frontCutout}
          position={[0, cutoutY, spec.zPhoneFrontScene - 0.0012]}
          material={camMats.frontBlack}
        />
      )}

      {/* Modul kamera: basis (island / visor / pill) */}
      {geometries.island && camera.base && (
        <mesh
          geometry={geometries.island}
          position={[camera.base.x * U, camera.base.y * U, spec.zPhoneBackScene]}
          material={
            camera.base.material === "metal"
              ? camera.kind === "visor"
                ? camMats.visorMetal
                : camMats.islandMetal
              : camera.base.material === "body"
                ? camMats.phoneBack
                : camMats.islandGlass
          }
          castShadow
          receiveShadow
        />
      )}
      {/* Jendela kaca hitam di atas visor (Pixel) */}
      {geometries.windowGeo && camera.window && (
        <mesh
          geometry={geometries.windowGeo}
          position={[
            camera.window.x * U,
            camera.window.y * U,
            spec.zPhoneBackScene + baseHeight * U,
          ]}
          material={camMats.glassBase}
        />
      )}

      {/* Lensa kamera */}
      {camera.lenses.map((lens, i) => (
        <LensUnit
          key={`lens-${i}`}
          x={lens.x}
          y={lens.y}
          baseZ={lensBaseZ}
          r={lens.r}
          glassR={lens.glassR}
          height={lens.height ?? 1.2}
          mats={camMats}
        />
      ))}

      {/* Sensor laser AF berbentuk cincin (S24 Ultra) */}
      {camera.laser && (
        <LensUnit
          x={camera.laser.x}
          y={camera.laser.y}
          baseZ={spec.zPhoneBackScene}
          r={camera.laser.r}
          glassR={camera.laser.r * 0.68}
          height={camera.laser.height ?? 2.0}
          mats={camMats}
          sensor
        />
      )}

      {/* Flash LED */}
      {camera.flash && (
        <group position={[camera.flash.x * U, camera.flash.y * U, sensorBaseZ]}>
          <mesh
            position={[0, 0, (camera.flash.height ?? 0.3) * U * 0.5]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry
              args={[camera.flash.r * U, camera.flash.r * U, (camera.flash.height ?? 0.3) * U, 28]}
            />
            <primitive object={camMats.flash} attach="material" />
          </mesh>
          <mesh position={[0, 0, (camera.flash.height ?? 0.3) * U + 0.0001]}>
            <ringGeometry
              args={[camera.flash.r * U * 0.9, camera.flash.r * U * 1.02, 28]}
            />
            <primitive object={camMats.ring} attach="material" />
          </mesh>
        </group>
      )}

      {/* LiDAR (iPhone) / sensor suhu (Pixel) */}
      {camera.lidar && (
        <group position={[camera.lidar.x * U, camera.lidar.y * U, sensorBaseZ]}>
          <mesh
            position={[0, 0, (camera.lidar.height ?? 0.3) * U * 0.5]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry
              args={[camera.lidar.r * U, camera.lidar.r * U, (camera.lidar.height ?? 0.3) * U, 28]}
            />
            <primitive object={camMats.laser} attach="material" />
          </mesh>
          <mesh position={[0, 0, (camera.lidar.height ?? 0.3) * U + 0.0001]}>
            <ringGeometry args={[camera.lidar.r * U * 0.86, camera.lidar.r * U, 28]} />
            <primitive object={camMats.ring} attach="material" />
          </mesh>
        </group>
      )}
      {camera.temp && (
        <group position={[camera.temp.x * U, camera.temp.y * U, sensorBaseZ]}>
          <mesh
            position={[0, 0, (camera.temp.height ?? 0.2) * U * 0.5]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry
              args={[camera.temp.r * U, camera.temp.r * U, (camera.temp.height ?? 0.2) * U, 28]}
            />
            <primitive object={camMats.temp} attach="material" />
          </mesh>
        </group>
      )}

      {/* Tombol casing di sisi kiri/kanan */}
      {spec.buttons.map((btn, i) => (
        <mesh
          key={`btn-${i}`}
          geometry={buttonGeos[i]}
          position={[btn.x, btn.y, btn.z]}
          material={bodyMat}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
