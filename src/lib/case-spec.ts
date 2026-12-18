import { CANVAS, SCENE_PER_MM } from "./constants";
import { buildPhoneOutline, cornerExtent, type OutlineData } from "./outline";
import type { CamCutout, CaseVariant, PhoneModel } from "./types";

/** Bukaan pada dinding casing (mm, koordinat terpusat). */
export type WallCutout = { x0: number; x1: number; z0: number; z1: number };

/**
 * Seluruh metrik turunan casing untuk satu kombinasi model HP + varian.
 * Semua nilai geometri dalam milimeter; nilai `*Scene` sudah dikonversi ke
 * unit scene Three.js.
 */
export type CaseSpec = {
  model: PhoneModel;
  variant: CaseVariant;
  outline: OutlineData;

  // Ketebalan & posisi z (mm)
  wall: number;
  back: number;
  lip: number;
  lipOverhang: number;
  gap: number;
  recess: number;
  T: number;
  zFront: number;
  zBack: number;
  zPhoneFront: number;
  zPhoneBack: number;
  zPhoneMid: number;
  zPlateFront: number;
  zPlateBack: number;

  // Profil pembulatan penampang dinding (mm)
  Rf: number;
  Rb: number;
  Ri: number;
  pOff: number;
  flatOffset: number;
  bumperExtra: number;
  /** ketebalan pelat punggung efektif (mm) */
  Tb: number;

  // Area cetak
  panel: { width: number; height: number; radius: number; edgeMargin: number };
  panelSizeScene: { width: number; height: number };
  exclusionMm: { x0: number; x1: number; y0: number; y1: number };
  exclusionRect: { x0: number; x1: number; y0: number; y1: number };

  cutouts: CamCutout[];
  bezelWidth: number;
  bezelHeight: number;
  wallCutouts: WallCutout[];

  buttonShape: {
    protrude: number;
    thick: number;
    widthZ: number;
    lengthPad: number;
    radius: number;
  };
  buttons: {
    side: "left" | "right";
    x: number;
    y: number;
    z: number;
    length: number;
  }[];

  outerWidthScene: number;
  outerHeightScene: number;
  totalDepthScene: number;
  floorY: number;
  zPhoneBackScene: number;
  zPlateBackScene: number;
  zPhoneFrontScene: number;
  zFrontScene: number;
  zBackScene: number;
};

export function computeCaseSpec(model: PhoneModel, variant: CaseVariant): CaseSpec {
  const outline = buildPhoneOutline(model.body);
  const { width: W, height: H, depth: D } = model.body;
  const S = SCENE_PER_MM;

  const wall = variant.wall;
  const back = variant.back;
  const lip = variant.lip;
  const lipOverhang = variant.lipOverhang;
  const gap = 0.25;
  const recess = 0.05;

  // Total tebal casing dari bibir depan (z-) sampai punggung (z+), berpusat di 0.
  const T = back + gap + D + lip + recess;
  const zBack = T / 2;
  const zFront = -T / 2;
  const zPhoneFront = zFront + lip;
  const zPhoneBack = zPhoneFront + D;
  const zPhoneMid = zPhoneFront + D / 2;
  const zPlateBack = zBack - recess;
  const zPlateFront = zPlateBack - back;

  // Pembulatan penampang: luar depan, luar belakang, bibir dalam.
  // Dibatasi agar tidak melewati lebar dinding / area cutout pelat.
  // Rf juga dibatasi oleh ruang antara tepi depan dan bukaan port di sisi bawah.
  const Rf = Math.min(variant.edgeRadius, lip + 0.08);
  const Rb = Math.min(variant.edgeRadius, Math.max(0.25, wall - 0.35));
  const Ri = Math.min(0.55, Math.max(0.2, lipOverhang * 0.4));

  // Offset outline pelat punggung: cukup masuk ke dalam dinding (menyegel
  // celah) tetapi tidak menonjol keluar dari tepi belakang yang membulat.
  const pOff = Math.max(0.12, Math.min(wall * 0.45, wall - Rb - 0.12));
  // Offset outline area punggung datar (di dalam lengkungan tepi belakang).
  const flatOffset = Math.max(0.15, wall - Rb - 0.2);

  // Area cetak: rounded-rect dengan rasio kanvas (5:12), muat di punggung datar.
  const containerW = W + 2 * flatOffset;
  const containerH = H + 2 * flatOffset;
  const A = CANVAS.width / CANVAS.height;
  const edgeMargin = 1.8;
  let panelH = containerH - 2 * edgeMargin;
  let panelW = panelH * A;
  const maxW = containerW - 3.0;
  if (panelW > maxW) {
    panelW = maxW;
    panelH = panelW / A;
  }
  const cornerVisual = cornerExtent(model.body.corner).uMax;
  const panelR = Math.max(4, Math.min(8, cornerVisual * 0.6));

  // Kotak eksklusi kamera (koordinat panel-lokal scene = koordinat terpusat).
  let ex0 = Infinity;
  let ex1 = -Infinity;
  let ey0 = Infinity;
  let ey1 = -Infinity;
  for (const c of model.camera.cutouts) {
    ex0 = Math.min(ex0, c.x - c.width / 2);
    ex1 = Math.max(ex1, c.x + c.width / 2);
    ey0 = Math.min(ey0, c.y - c.height / 2);
    ey1 = Math.max(ey1, c.y + c.height / 2);
  }
  const pad = 0.25;
  const exclusionMm = { x0: ex0 - pad, x1: ex1 + pad, y0: ey0 - pad, y1: ey1 + pad };
  const exclusionRect = {
    x0: (ex0 - pad) * S,
    x1: (ex1 + pad) * S,
    y0: (ey0 - pad) * S,
    y1: (ey1 + pad) * S,
  };

  // Bukaan dinding bawah: USB-C di tengah + slot speaker kiri/kanan.
  const wallCutouts: WallCutout[] = [];
  const addBottomCutout = (cx: number, width: number, height: number) => {
    wallCutouts.push({
      x0: cx - width / 2,
      x1: cx + width / 2,
      z0: zPhoneMid - height / 2,
      z1: zPhoneMid + height / 2,
    });
  };
  addBottomCutout(0, model.port.width, model.port.height);
  for (const sp of model.speakers ?? []) addBottomCutout(sp.x, sp.width, sp.height);

  // Tonjolan tombol pada dinding samping.
  const buttonShape = variant.bumpers
    ? { protrude: 1.05, thick: 1.5, widthZ: 5.4, lengthPad: 0.9, radius: 0.6 }
    : { protrude: 0.85, thick: 1.25, widthZ: 4.8, lengthPad: 0.8, radius: 0.52 };
  const buttons = model.buttons.map((b) => {
    // Sisi fisik kiri HP tampak di kanan (+x) saat melihat punggung.
    const sign = b.side === "left" ? 1 : -1;
    const xMm = sign * (W / 2 + wall + buttonShape.protrude - buttonShape.thick / 2);
    return {
      side: b.side,
      x: xMm * S,
      y: (H / 2 - b.fromTop) * S,
      z: zPhoneMid * S,
      length: b.length,
    };
  });

  const outerWidthScene = (W + 2 * wall) * S;
  const outerHeightScene = (H + 2 * wall) * S;
  const totalDepthScene = T * S;
  const floorY = -outerHeightScene / 2 - 0.22;

  return {
    model,
    variant,
    outline,
    wall,
    back,
    lip,
    lipOverhang,
    gap,
    recess,
    T,
    zFront,
    zBack,
    zPhoneFront,
    zPhoneBack,
    zPhoneMid,
    zPlateFront,
    zPlateBack,
    Rf,
    Rb,
    Ri,
    pOff,
    flatOffset,
    bumperExtra: variant.bumpers ? 1.5 : 0,
    Tb: back,
    panel: { width: panelW, height: panelH, radius: panelR, edgeMargin },
    panelSizeScene: { width: panelW * S, height: panelH * S },
    exclusionMm,
    exclusionRect,
    cutouts: model.camera.cutouts,
    bezelWidth: variant.bezelWidth,
    bezelHeight: variant.bezelHeight,
    wallCutouts,
    buttonShape,
    buttons,
    outerWidthScene,
    outerHeightScene,
    totalDepthScene,
    floorY,
    zPhoneBackScene: zPhoneBack * S,
    zPlateBackScene: zPlateBack * S,
    zPhoneFrontScene: zPhoneFront * S,
    zFrontScene: zFront * S,
    zBackScene: zBack * S,
  };
}
