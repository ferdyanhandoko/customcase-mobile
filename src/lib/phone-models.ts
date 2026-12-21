import type {
  ButtonSpec,
  CamCutout,
  CameraSpec,
  CornerKind,
  PhoneBrandId,
  PhoneModel,
} from "./types";
import { buildPhoneOutline, cutoutLoops } from "./outline";

/**
 * Koleksi model HP berdasarkan perangkat nyata. Semua ukuran dalam milimeter.
 *
 * Koordinat fitur (kamera, tombol) memakai ruang berpusat di bodi HP:
 * +x = kanan pada tampak belakang, +y = atas. Nilai dari gambar dimensi
 * (yang memakai x-dari-kiri / y-dari-atas) dikonversi dengan helper `tl()`.
 *
 * Referensi:
 * - iPhone 15 Pro / Pro Max / 15: Apple Accessory Design Guidelines —
 *   dimensional drawings (dikutip lewat Xem Studio dimension sheet, CC BY 4.0).
 * - Galaxy S24 Ultra: Samsung official specs (162.3 × 79.0 × 8.6 mm),
 *   radius sudut ≈ 6 mm (Xem Studio), tata letak kamera diukur dari render resmi.
 * - Pixel 8 Pro: Google Store specs (162.6 × 76.5 × 8.8 mm), radius sudut
 *   diukur dari render resmi (≈ 9.2 mm), visor & jendela kamera diukur dari render.
 * - Galaxy Z Fold5 (terlipat): Samsung specs (154.9 × 67.1 × 13.4 mm);
 *   tata letak kamera diperkirakan dari render resmi.
 * - Xiaomi 14: Xiaomi official specs (152.8 × 71.5 × 8.2 mm); tata letak
 *   kamera diperkirakan dari render resmi.
 * - Xiaomi 14 Ultra: Xiaomi official specs (161.4 × 75.3 × 9.2 mm); tata letak
 *   kamera diperkirakan dari render resmi.
 * - Redmi Note 13 Pro 5G: Xiaomi official specs
 *   (161.15 × 74.24 × 7.98 mm); tata letak kamera diperkirakan dari render resmi.
 * - Galaxy S24: Samsung official specs (147.0 × 70.6 × 7.6 mm); tata letak
 *   kamera diperkirakan dari render resmi.
 * - Galaxy A55: Samsung official specs (161.1 × 77.4 × 8.2 mm); tata letak
 *   kamera diperkirakan dari render resmi.
 */

const IPHONE_PRO_CORNER: CornerKind = {
  type: "profile",
  points: [
    [0, 17.24],
    [0.05, 12.36],
    [0.9, 7.58],
    [3.48, 3.48],
    [7.58, 0.9],
    [12.36, 0.05],
    [17.24, 0],
  ],
};

const IPHONE_15_CORNER: CornerKind = {
  type: "profile",
  points: [
    [0, 17.4],
    [0.04, 13.21],
    [0.59, 9.06],
    [2.29, 5.24],
    [5.24, 2.29],
    [9.06, 0.59],
    [13.21, 0.04],
    [17.4, 0],
  ],
};

/** Koversi koordinat tampak belakang (dari kiri, dari atas) → terpusat (x, y). */
function tl(W: number, H: number, fromLeft: number, fromTop: number): { x: number; y: number } {
  return { x: fromLeft - W / 2, y: H / 2 - fromTop };
}

/** Circle cutout helper (mm berpusat). */
function circleCutout(x: number, y: number, r: number): CamCutout {
  return { x, y, width: r * 2, height: r * 2, radius: r };
}

/* ------------------------------ iPhone 15 Pro ----------------------------- */

const W15P = 70.6;
const H15P = 146.61;
const IPHONE_PRO_BUTTONS: ButtonSpec[] = [
  { side: "left", fromTop: 31.67, length: 7.0, kind: "action" },
  { side: "left", fromTop: 45.22, length: 12.0, kind: "volume" },
  { side: "left", fromTop: 59.42, length: 12.0, kind: "volume" },
  { side: "right", fromTop: 56.17, length: 19.4, kind: "power" },
];

function iphoneProCamera(W: number, H: number): CameraSpec {
  const plateauCenter = tl(W, H, (1.04 + 45.22) / 2, (1.04 + 46.54) / 2); // (-12.17, 49.515) utk 15 Pro
  const c1 = tl(W, H, 14.17, 14.17);
  const c2 = tl(W, H, 14.17, 33.41);
  const c3 = tl(W, H, 32.16, 23.79);
  const fl = tl(W, H, 32.16, 10.22);
  // LiDAR tidak dicantumkan di tabel Xem; posisi dicerminkan dari flash terhadap lensa 3.
  const lidar = tl(W, H, 32.16, 23.79 + (23.79 - 10.22));
  return {
    kind: "island",
    base: {
      x: plateauCenter.x,
      y: plateauCenter.y,
      width: 44.18,
      height: 45.5,
      radius: 11.5, // bentuk sudut plateau tidak didimensikan Apple; estimasi dari foto resmi
      depth: 2.05,
      material: "glass",
    },
    lenses: [
      { x: c1.x, y: c1.y, r: 8.1, glassR: 6.75, type: "wide", height: 1.25 },
      { x: c2.x, y: c2.y, r: 8.1, glassR: 6.75, type: "ultrawide", height: 1.25 },
      { x: c3.x, y: c3.y, r: 8.1, glassR: 6.75, type: "tele", height: 1.25 },
    ],
    flash: { x: fl.x, y: fl.y, r: 3.46, height: 0.35 },
    lidar: { x: lidar.x, y: lidar.y, r: 3.2, height: 0.35 },
    cutouts: [
      {
        x: plateauCenter.x,
        y: plateauCenter.y,
        width: 44.18 + 0.9,
        height: 45.5 + 0.9,
        radius: 11.95,
      },
    ],
  };
}

const iphone15Pro: PhoneModel = {
  id: "iphone-15-pro",
  brand: "apple",
  name: "iPhone 15 Pro",
  taglineKey: "scene.model.iphone-15-pro.tagline",
  descriptionKey: "scene.model.iphone-15-pro.description",
  reference: "Apple dimensional drawing (via Xem Studio): 70.6 × 146.61 × 8.25 mm",
  body: { width: W15P, height: H15P, depth: 8.25, corner: IPHONE_PRO_CORNER },
  camera: iphoneProCamera(W15P, H15P),
  // Sisi "left" = sisi fisik kiri HP (tampil di kanan saat melihat punggung).
  buttons: IPHONE_PRO_BUTTONS,
  port: { width: 13.5, height: 7.2 },
  speakers: [
    { x: -12.4, width: 6.0, height: 2.8 },
    { x: 12.4, width: 6.0, height: 2.8 },
  ],
  front: {
    glassInset: 1.0,
    cutout: "island",
    cutoutWidth: 18.0,
    cutoutHeight: 5.4,
    cutoutRadius: 2.7,
    cutoutFromTop: 13.0,
  },
  colors: { frame: "#9a9892", back: "#4a4c50" },
  silhouette: "",
};

/* ---------------------------- iPhone 15 Pro Max --------------------------- */

const W15PM = 76.73;
const H15PM = 159.86;

const iphone15ProMax: PhoneModel = {
  id: "iphone-15-pro-max",
  brand: "apple",
  name: "iPhone 15 Pro Max",
  taglineKey: "scene.model.iphone-15-pro-max.tagline",
  descriptionKey: "scene.model.iphone-15-pro-max.description",
  reference: "Apple dimensional drawing (via Xem Studio): 76.73 × 159.86 × 8.25 mm",
  body: { width: W15PM, height: H15PM, depth: 8.25, corner: IPHONE_PRO_CORNER },
  camera: iphoneProCamera(W15PM, H15PM),
  buttons: IPHONE_PRO_BUTTONS,
  port: { width: 13.5, height: 7.2 },
  speakers: [
    { x: -13.9, width: 6.5, height: 2.8 },
    { x: 13.9, width: 6.5, height: 2.8 },
  ],
  front: {
    glassInset: 1.0,
    cutout: "island",
    cutoutWidth: 18.0,
    cutoutHeight: 5.4,
    cutoutRadius: 2.7,
    cutoutFromTop: 13.0,
  },
  colors: { frame: "#9a9892", back: "#4a4c50" },
  silhouette: "",
};

/* -------------------------------- iPhone 15 ------------------------------- */

const W15 = 71.63;
const H15 = 147.64;
const p15 = tl(W15, H15, (1.22 + 37.15) / 2, (1.22 + 37.15) / 2);
const i15c1 = tl(W15, H15, 12.73, 12.73);
const i15c2 = tl(W15, H15, 25.64, 25.64);
const i15fl = tl(W15, H15, 27.32, 11.06);

const iphone15: PhoneModel = {
  id: "iphone-15",
  brand: "apple",
  name: "iPhone 15",
  taglineKey: "scene.model.iphone-15.tagline",
  descriptionKey: "scene.model.iphone-15.description",
  reference: "Apple dimensional drawing (via Xem Studio): 71.63 × 147.64 × 7.81 mm",
  body: { width: W15, height: H15, depth: 7.81, corner: IPHONE_15_CORNER },
  camera: {
    kind: "island",
    base: {
      x: p15.x,
      y: p15.y,
      width: 35.93,
      height: 35.93,
      radius: 9.0, // estimasi bentuk sudut plateau
      depth: 1.85,
      material: "glass",
    },
    lenses: [
      { x: i15c1.x, y: i15c1.y, r: 7.535, glassR: 6.2, type: "wide", height: 1.2 },
      { x: i15c2.x, y: i15c2.y, r: 7.535, glassR: 6.2, type: "ultrawide", height: 1.2 },
    ],
    flash: { x: i15fl.x, y: i15fl.y, r: 3.14, height: 0.35 },
    cutouts: [{ x: p15.x, y: p15.y, width: 35.93 + 0.9, height: 35.93 + 0.9, radius: 9.45 }],
  },
  buttons: [
    { side: "left", fromTop: 32.83, length: 5.5, kind: "mute" },
    { side: "left", fromTop: 46.27, length: 12.0, kind: "volume" },
    { side: "left", fromTop: 60.47, length: 12.0, kind: "volume" },
    { side: "right", fromTop: 53.37, length: 19.4, kind: "power" },
  ],
  port: { width: 13.5, height: 7.2 },
  speakers: [
    { x: -12.6, width: 6.0, height: 2.8 },
    { x: 12.6, width: 6.0, height: 2.8 },
  ],
  front: {
    glassInset: 1.0,
    cutout: "island",
    cutoutWidth: 18.0,
    cutoutHeight: 5.4,
    cutoutRadius: 2.7,
    cutoutFromTop: 13.0,
  },
  colors: { frame: "#d9c8b4", back: "#a8c7cc" },
  silhouette: "",
};

/* --------------------------- Samsung Galaxy S24 Ultra --------------------- */

const W24U = 79.0;
const H24U = 162.3;
// Tata letak kamera diukur dari render resmi (mm dari kiri/atas).
const s24LeftX = 19.47;
const s24RightX = 44.14;
const s24TopY = 20.4;
const s24MidY = 46.9;
const s24LowY = 73.4;
const s24TeleY = 47.1;
const s24FlashY = 33.8;
const s24L = (dx: number, y: number) => tl(W24U, H24U, s24LeftX, y);
const s24R = (y: number) => tl(W24U, H24U, s24RightX, y);
const s24LTop = s24L(0, s24TopY);
const s24LMid = s24L(0, s24MidY);
const s24LLow = s24L(0, s24LowY);
const s24RTop = s24R(s24TopY);
const s24RTele = s24R(s24TeleY);
const s24Flash = s24R(s24FlashY);
const S24_RING = 9.6; // radius luar cincin lensa besar (Ø ≈ 19.2 mm; terukur ≈ 20 mm)
const S24_RING_GLASS = 6.6;
const S24_SMALL_RING = 6.1; // cincin kecil kanan (Ø ≈ 12.2 mm)
const S24_SMALL_GLASS = 4.2;

const galaxyS24Ultra: PhoneModel = {
  id: "galaxy-s24-ultra",
  brand: "samsung",
  name: "Galaxy S24 Ultra",
  taglineKey: "scene.model.galaxy-s24-ultra.tagline",
  descriptionKey: "scene.model.galaxy-s24-ultra.description",
  reference:
    "Samsung official specs: 162.3 × 79.0 × 8.6 mm; sudut ≈ 6 mm; kamera diukur dari render resmi",
  body: {
    width: W24U,
    height: H24U,
    depth: 8.6,
    corner: { type: "radius", radius: 6.0 },
  },
  camera: {
    kind: "rings",
    lenses: [
      {
        x: s24LTop.x,
        y: s24LTop.y,
        r: S24_RING,
        glassR: S24_RING_GLASS,
        type: "ultrawide",
        height: 2.0,
      },
      {
        x: s24LMid.x,
        y: s24LMid.y,
        r: S24_RING,
        glassR: S24_RING_GLASS,
        type: "wide",
        height: 2.0,
      },
      {
        x: s24LLow.x,
        y: s24LLow.y,
        r: S24_RING,
        glassR: S24_RING_GLASS,
        type: "tele",
        height: 2.0,
      },
      {
        x: s24RTele.x,
        y: s24RTele.y,
        r: S24_SMALL_RING,
        glassR: S24_SMALL_GLASS,
        type: "tele",
        height: 2.0,
      },
    ],
    laser: { x: s24RTop.x, y: s24RTop.y, r: S24_SMALL_RING, height: 2.0 },
    flash: { x: s24Flash.x, y: s24Flash.y, r: 2.0, height: 0.5 },
    cutouts: [
      circleCutout(s24LTop.x, s24LTop.y, S24_RING + 0.45),
      circleCutout(s24LMid.x, s24LMid.y, S24_RING + 0.45),
      circleCutout(s24LLow.x, s24LLow.y, S24_RING + 0.45),
      circleCutout(s24RTop.x, s24RTop.y, S24_SMALL_RING + 0.45),
      circleCutout(s24RTele.x, s24RTele.y, S24_SMALL_RING + 0.45),
      circleCutout(s24Flash.x, s24Flash.y, 2.0 + 0.45),
    ],
  },
  buttons: [
    { side: "right", fromTop: 42.0, length: 19.0, kind: "volume" },
    { side: "right", fromTop: 64.0, length: 11.0, kind: "power" },
  ],
  port: { width: 13.5, height: 7.2 },
  speakers: [
    { x: -20.0, width: 8.0, height: 2.8 },
    { x: 20.0, width: 8.0, height: 2.8 },
  ],
  front: {
    glassInset: 1.0,
    cutout: "punch",
    cutoutWidth: 4.6,
    cutoutHeight: 4.6,
    cutoutRadius: 2.3,
    cutoutFromTop: 9.0,
  },
  colors: { frame: "#8e9094", back: "#6c6f73" },
  silhouette: "",
};

/* ---------------------------- Google Pixel 8 Pro -------------------------- */

const W8P = 76.5;
const H8P = 162.6;
const pxVisorCenterY = 15.9 + 21.5 / 2; // 26.65 mm dari atas
const pxVisor = tl(W8P, H8P, W8P / 2, pxVisorCenterY);
const pxWindow = tl(W8P, H8P, (8.84 + 54.28) / 2, 18.4 + 16.4 / 2);
const pxL1 = tl(W8P, H8P, 15.8, 26.6);
const pxL2 = tl(W8P, H8P, 32.0, 26.6);
const pxL3 = tl(W8P, H8P, 47.6, 26.6);
const pxFlash = tl(W8P, H8P, 64.3, 22.1);
const pxTemp = tl(W8P, H8P, 64.3, 30.6);
const PX_VISOR_HEIGHT = 3.0;
const PX_WINDOW_HEIGHT = 0.28;

const pixel8Pro: PhoneModel = {
  id: "pixel-8-pro",
  brand: "google",
  name: "Pixel 8 Pro",
  taglineKey: "scene.model.pixel-8-pro.tagline",
  descriptionKey: "scene.model.pixel-8-pro.description",
  reference:
    "Google Store specs: 162.6 × 76.5 × 8.8 mm; visor 21.5 mm (≈ 20 mm, tinggi 3 mm) diukur dari render resmi",
  body: {
    width: W8P,
    height: H8P,
    depth: 8.8,
    corner: { type: "radius", radius: 9.2 },
  },
  camera: {
    kind: "visor",
    base: {
      x: pxVisor.x,
      y: pxVisor.y,
      width: W8P - 0.6,
      height: 21.5,
      radius: 10.6,
      depth: PX_VISOR_HEIGHT,
      material: "metal",
    },
    window: {
      x: pxWindow.x,
      y: pxWindow.y,
      width: 45.44,
      height: 16.4,
      radius: 8.2,
      depth: PX_WINDOW_HEIGHT,
    },
    lenses: [
      { x: pxL1.x, y: pxL1.y, r: 4.5, glassR: 3.1, type: "ultrawide", height: 0.55 },
      { x: pxL2.x, y: pxL2.y, r: 6.0, glassR: 4.4, type: "wide", height: 0.55 },
      { x: pxL3.x, y: pxL3.y, r: 4.0, glassR: 2.8, type: "tele", height: 0.55 },
    ],
    flash: { x: pxFlash.x, y: pxFlash.y, r: 3.0, height: 0.22 },
    temp: { x: pxTemp.x, y: pxTemp.y, r: 2.6, height: 0.2 },
    cutouts: [
      {
        x: 0,
        y: pxVisor.y,
        width: 75.2,
        height: 22.7,
        radius: 11.35,
      },
    ],
  },
  buttons: [
    { side: "right", fromTop: 27.0, length: 11.0, kind: "power" },
    { side: "right", fromTop: 50.0, length: 20.0, kind: "volume" },
  ],
  port: { width: 13.5, height: 7.2 },
  speakers: [
    { x: -18.0, width: 8.0, height: 2.8 },
    { x: 18.0, width: 8.0, height: 2.8 },
  ],
  front: {
    glassInset: 1.0,
    cutout: "punch",
    cutoutWidth: 4.6,
    cutoutHeight: 4.6,
    cutoutRadius: 2.3,
    cutoutFromTop: 8.8,
  },
  colors: { frame: "#b9d3e6", back: "#9ec7e8" },
  silhouette: "",
};

/* --------------------------- Samsung Galaxy Z Fold5 ----------------------- */

const WFD = 67.1;
const HFD = 154.9;
const fdIsland = tl(WFD, HFD, 15.2, 32.5);
const fdFlash = tl(WFD, HFD, 32.8, 32.5);
const fdTop = tl(WFD, HFD, 15.2, 15.5);
const fdMid = tl(WFD, HFD, 15.2, 32.0);
const fdLow = tl(WFD, HFD, 15.2, 48.5);
const FD_LENS_R = 5.4;

const galaxyZFold5: PhoneModel = {
  id: "galaxy-z-fold5",
  brand: "samsung",
  name: "Galaxy Z Fold5",
  taglineKey: "scene.model.galaxy-z-fold5.tagline",
  descriptionKey: "scene.model.galaxy-z-fold5.description",
  reference:
    "Samsung official specs (terlipat): 154.9 × 67.1 × 13.4 mm; tata letak kamera diperkirakan dari render resmi",
  body: {
    width: WFD,
    height: HFD,
    depth: 13.4,
    corner: { type: "radius", radius: 10.0 },
  },
  camera: {
    kind: "island",
    base: {
      x: fdIsland.x,
      y: fdIsland.y,
      width: 25.0,
      height: 57.0,
      radius: 12.5,
      depth: 1.7,
      material: "metal",
    },
    lenses: [
      { x: fdTop.x, y: fdTop.y, r: FD_LENS_R, glassR: 3.9, type: "tele", height: 0.85 },
      { x: fdMid.x, y: fdMid.y, r: FD_LENS_R, glassR: 3.9, type: "wide", height: 0.85 },
      { x: fdLow.x, y: fdLow.y, r: FD_LENS_R, glassR: 3.9, type: "ultrawide", height: 0.85 },
    ],
    flash: { x: fdFlash.x, y: fdFlash.y, r: 2.6, height: 0.5 },
    cutouts: [
      {
        x: fdIsland.x,
        y: fdIsland.y,
        width: 25.0 + 0.9,
        height: 57.0 + 0.9,
        radius: 12.95,
      },
      circleCutout(fdFlash.x, fdFlash.y, 2.6 + 0.45),
    ],
  },
  buttons: [
    { side: "right", fromTop: 60.0, length: 12.0, kind: "power" },
    { side: "right", fromTop: 37.0, length: 20.0, kind: "volume" },
  ],
  port: { width: 13.5, height: 7.2 },
  speakers: [
    { x: -14.5, width: 6.5, height: 2.8 },
    { x: 14.5, width: 6.5, height: 2.8 },
  ],
  front: {
    glassInset: 1.2,
    cutout: "punch",
    cutoutWidth: 4.2,
    cutoutHeight: 4.2,
    cutoutRadius: 2.1,
    cutoutFromTop: 8.0,
  },
  colors: { frame: "#c3c9cf", back: "#9fc4dd" },
  silhouette: "",
};

/* ------------------------------- Xiaomi 14 --------------------------------- */

const WX14 = 71.5;
const HX14 = 152.8;
const X14_MODULE_LEFT = 4.4;
const X14_MODULE_TOP = 4.4;
const X14_MODULE_SIZE = 39.0;
const X14_CENTER_LEFT = X14_MODULE_LEFT + X14_MODULE_SIZE / 2;
const X14_CENTER_TOP = X14_MODULE_TOP + X14_MODULE_SIZE / 2;
const x14Main = tl(WX14, HX14, X14_CENTER_LEFT - 9.0, X14_CENTER_TOP - 9.0);
const x14Tele = tl(WX14, HX14, X14_CENTER_LEFT - 9.0, X14_CENTER_TOP + 9.0);
const x14Ultra = tl(WX14, HX14, X14_CENTER_LEFT + 9.0, X14_CENTER_TOP + 9.0);
const x14Flash = tl(WX14, HX14, X14_CENTER_LEFT + 9.2, X14_CENTER_TOP - 9.2);

const xiaomi14: PhoneModel = {
  id: "xiaomi-14",
  brand: "xiaomi",
  name: "Xiaomi 14",
  taglineKey: "scene.model.xiaomi-14.tagline",
  descriptionKey: "scene.model.xiaomi-14.description",
  reference:
    "Xiaomi official specs: 152.8 × 71.5 × 8.2 mm; camera layout estimated from official renders",
  body: {
    width: WX14,
    height: HX14,
    depth: 8.2,
    corner: { type: "radius", radius: 9.5 },
  },
  camera: {
    kind: "island",
    base: {
      x: tl(WX14, HX14, X14_CENTER_LEFT, X14_CENTER_TOP).x,
      y: tl(WX14, HX14, X14_CENTER_LEFT, X14_CENTER_TOP).y,
      width: X14_MODULE_SIZE,
      height: X14_MODULE_SIZE,
      radius: 10.6,
      depth: 3.0,
      material: "glass",
    },
    lenses: [
      { x: x14Main.x, y: x14Main.y, r: 7.5, glassR: 5.7, type: "wide", height: 1.8 },
      { x: x14Tele.x, y: x14Tele.y, r: 6.6, glassR: 4.9, type: "tele", height: 1.5 },
      { x: x14Ultra.x, y: x14Ultra.y, r: 6.6, glassR: 4.9, type: "ultrawide", height: 1.5 },
    ],
    flash: { x: x14Flash.x, y: x14Flash.y, r: 3.7, height: 0.4 },
    cutouts: [
      {
        x: tl(WX14, HX14, X14_CENTER_LEFT, X14_CENTER_TOP).x,
        y: tl(WX14, HX14, X14_CENTER_LEFT, X14_CENTER_TOP).y,
        width: X14_MODULE_SIZE + 0.9,
        height: X14_MODULE_SIZE + 0.9,
        radius: 11.05,
      },
    ],
  },
  buttons: [
    { side: "right", fromTop: 43.0, length: 18.0, kind: "volume" },
    { side: "right", fromTop: 67.0, length: 10.0, kind: "power" },
  ],
  port: { width: 12.5, height: 6.8 },
  speakers: [{ x: 18.0, width: 8.0, height: 2.8 }],
  front: {
    glassInset: 1.2,
    cutout: "punch",
    cutoutWidth: 4.4,
    cutoutHeight: 4.4,
    cutoutRadius: 2.2,
    cutoutFromTop: 9.5,
  },
  colors: { frame: "#c3c6cd", back: "#e6e7ea" },
  silhouette: "",
};

/* ---------------------------- Xiaomi 14 Ultra ------------------------------ */

const WX14U = 75.3;
const HX14U = 161.4;
const X14U_CENTER_TOP = 44.0;
const X14U_MODULE_R = 29.0;
const X14U_CENTER = tl(WX14U, HX14U, WX14U / 2, X14U_CENTER_TOP);
const x14uTL = tl(WX14U, HX14U, WX14U / 2 - 12.0, X14U_CENTER_TOP - 11.5);
const x14uTR = tl(WX14U, HX14U, WX14U / 2 + 12.0, X14U_CENTER_TOP - 11.5);
const x14uBL = tl(WX14U, HX14U, WX14U / 2 - 12.0, X14U_CENTER_TOP + 11.5);
const x14uBR = tl(WX14U, HX14U, WX14U / 2 + 12.0, X14U_CENTER_TOP + 11.5);
const x14uFlash = tl(WX14U, HX14U, WX14U / 2, X14U_CENTER_TOP - 22.0);

const xiaomi14Ultra: PhoneModel = {
  id: "xiaomi-14-ultra",
  brand: "xiaomi",
  name: "Xiaomi 14 Ultra",
  taglineKey: "scene.model.xiaomi-14-ultra.tagline",
  descriptionKey: "scene.model.xiaomi-14-ultra.description",
  reference:
    "Xiaomi official specs: 161.4 × 75.3 × 9.2 mm; camera layout estimated from official renders",
  body: {
    width: WX14U,
    height: HX14U,
    depth: 9.2,
    corner: { type: "radius", radius: 10.5 },
  },
  camera: {
    kind: "island",
    base: {
      x: X14U_CENTER.x,
      y: X14U_CENTER.y,
      width: X14U_MODULE_R * 2,
      height: X14U_MODULE_R * 2,
      radius: X14U_MODULE_R,
      depth: 4.0,
      material: "glass",
    },
    lenses: [
      { x: x14uTL.x, y: x14uTL.y, r: 9.2, glassR: 6.6, type: "ultrawide", height: 1.8 },
      { x: x14uTR.x, y: x14uTR.y, r: 9.2, glassR: 6.6, type: "wide", height: 1.8 },
      { x: x14uBL.x, y: x14uBL.y, r: 9.2, glassR: 6.6, type: "tele", height: 1.8 },
      { x: x14uBR.x, y: x14uBR.y, r: 9.2, glassR: 6.6, type: "tele", height: 1.8 },
    ],
    flash: { x: x14uFlash.x, y: x14uFlash.y, r: 2.2, height: 0.35 },
    cutouts: [circleCutout(X14U_CENTER.x, X14U_CENTER.y, X14U_MODULE_R + 0.45)],
  },
  buttons: [
    { side: "right", fromTop: 52.0, length: 20.0, kind: "volume" },
    { side: "right", fromTop: 79.0, length: 11.0, kind: "power" },
  ],
  port: { width: 13.0, height: 7.0 },
  speakers: [{ x: 19.0, width: 8.0, height: 2.8 }],
  front: {
    glassInset: 1.2,
    cutout: "punch",
    cutoutWidth: 4.4,
    cutoutHeight: 4.4,
    cutoutRadius: 2.2,
    cutoutFromTop: 9.5,
  },
  colors: { frame: "#a9b0ba", back: "#3b4350" },
  silhouette: "",
};

/* --------------------- Redmi Note 13 Pro 5G (global) ---------------------- */

const WRN13P = 74.24;
const HRN13P = 161.15;
const RN13P_MODULE_LEFT = 4.2;
const RN13P_MODULE_TOP = 6.0;
const RN13P_MODULE_SIZE = 36.0;
const RN13P_CENTER_LEFT = RN13P_MODULE_LEFT + RN13P_MODULE_SIZE / 2;
const RN13P_CENTER_TOP = RN13P_MODULE_TOP + RN13P_MODULE_SIZE / 2;
const rn13pCenter = tl(WRN13P, HRN13P, RN13P_CENTER_LEFT, RN13P_CENTER_TOP);
const rn13pMain = tl(WRN13P, HRN13P, RN13P_CENTER_LEFT - 8.7, RN13P_CENTER_TOP - 8.6);
const rn13pUltra = tl(WRN13P, HRN13P, RN13P_CENTER_LEFT - 8.7, RN13P_CENTER_TOP + 8.6);
const rn13pMacro = tl(WRN13P, HRN13P, RN13P_CENTER_LEFT + 8.4, RN13P_CENTER_TOP - 8.6);
const rn13pFlash = tl(WRN13P, HRN13P, RN13P_CENTER_LEFT + 8.4, RN13P_CENTER_TOP + 8.6);

const redmiNote13Pro5G: PhoneModel = {
  id: "redmi-note-13-pro-5g",
  brand: "redmi",
  name: "Redmi Note 13 Pro 5G",
  taglineKey: "scene.model.redmi-note-13-pro-5g.tagline",
  descriptionKey: "scene.model.redmi-note-13-pro-5g.description",
  reference:
    "Xiaomi official specs: 161.15 × 74.24 × 7.98 mm; camera layout estimated from official renders",
  body: {
    width: WRN13P,
    height: HRN13P,
    depth: 7.98,
    corner: { type: "radius", radius: 9.0 },
  },
  camera: {
    kind: "island",
    base: {
      x: rn13pCenter.x,
      y: rn13pCenter.y,
      width: RN13P_MODULE_SIZE,
      height: RN13P_MODULE_SIZE,
      radius: 7.5,
      depth: 2.3,
      material: "body",
    },
    lenses: [
      { x: rn13pMain.x, y: rn13pMain.y, r: 8.0, glassR: 5.9, type: "wide", height: 1.8 },
      { x: rn13pUltra.x, y: rn13pUltra.y, r: 7.2, glassR: 5.2, type: "ultrawide", height: 1.5 },
      { x: rn13pMacro.x, y: rn13pMacro.y, r: 4.0, glassR: 2.9, type: "tele", height: 0.9 },
    ],
    flash: { x: rn13pFlash.x, y: rn13pFlash.y, r: 3.2, height: 0.4 },
    cutouts: [
      {
        x: rn13pCenter.x,
        y: rn13pCenter.y,
        width: RN13P_MODULE_SIZE + 0.9,
        height: RN13P_MODULE_SIZE + 0.9,
        radius: 7.95,
      },
    ],
  },
  buttons: [
    { side: "right", fromTop: 52.0, length: 20.0, kind: "volume" },
    { side: "right", fromTop: 77.0, length: 11.0, kind: "power" },
  ],
  port: { width: 12.5, height: 6.8 },
  speakers: [{ x: 18.5, width: 8.0, height: 2.6 }],
  front: {
    glassInset: 1.1,
    cutout: "punch",
    cutoutWidth: 4.0,
    cutoutHeight: 4.0,
    cutoutRadius: 2.0,
    cutoutFromTop: 9.2,
  },
  colors: { frame: "#aaa8bb", back: "#b7add6" },
  silhouette: "",
};

/* ---------------------------- Samsung Galaxy S24 --------------------------- */

const WS24 = 70.6;
const HS24 = 147.0;
const S24_BASE_RING = 7.4;
const S24_BASE_GLASS = 5.0;
const s24SmallX = 16.6;
const s24SmallTop = tl(WS24, HS24, s24SmallX, 16.8);
const s24SmallMid = tl(WS24, HS24, s24SmallX, 37.8);
const s24SmallLow = tl(WS24, HS24, s24SmallX, 58.8);
const s24SmallFlash = tl(WS24, HS24, 28.8, 17.2);

const galaxyS24: PhoneModel = {
  id: "galaxy-s24",
  brand: "samsung",
  name: "Galaxy S24",
  taglineKey: "scene.model.galaxy-s24.tagline",
  descriptionKey: "scene.model.galaxy-s24.description",
  reference:
    "Samsung official specs: 147.0 × 70.6 × 7.6 mm; camera layout estimated from official renders",
  body: {
    width: WS24,
    height: HS24,
    depth: 7.6,
    corner: { type: "radius", radius: 6.5 },
  },
  camera: {
    kind: "rings",
    lenses: [
      {
        x: s24SmallTop.x,
        y: s24SmallTop.y,
        r: S24_BASE_RING,
        glassR: S24_BASE_GLASS,
        type: "ultrawide",
        height: 1.6,
      },
      {
        x: s24SmallMid.x,
        y: s24SmallMid.y,
        r: S24_BASE_RING,
        glassR: S24_BASE_GLASS,
        type: "wide",
        height: 1.6,
      },
      {
        x: s24SmallLow.x,
        y: s24SmallLow.y,
        r: S24_BASE_RING,
        glassR: S24_BASE_GLASS,
        type: "tele",
        height: 1.6,
      },
    ],
    flash: { x: s24SmallFlash.x, y: s24SmallFlash.y, r: 1.9, height: 0.4 },
    cutouts: [
      circleCutout(s24SmallTop.x, s24SmallTop.y, S24_BASE_RING + 0.45),
      circleCutout(s24SmallMid.x, s24SmallMid.y, S24_BASE_RING + 0.45),
      circleCutout(s24SmallLow.x, s24SmallLow.y, S24_BASE_RING + 0.45),
      circleCutout(s24SmallFlash.x, s24SmallFlash.y, 1.9 + 0.45),
    ],
  },
  buttons: [
    { side: "right", fromTop: 31.0, length: 19.0, kind: "volume" },
    { side: "right", fromTop: 55.0, length: 10.0, kind: "power" },
  ],
  port: { width: 12.5, height: 6.8 },
  speakers: [{ x: 17.5, width: 8.0, height: 2.6 }],
  front: {
    glassInset: 1.0,
    cutout: "punch",
    cutoutWidth: 4.4,
    cutoutHeight: 4.4,
    cutoutRadius: 2.2,
    cutoutFromTop: 8.5,
  },
  colors: { frame: "#bfc3cc", back: "#9d99d2" },
  silhouette: "",
};

/* ---------------------------- Samsung Galaxy A55 --------------------------- */

const WA55 = 77.4;
const HA55 = 161.1;
const A55_RING = 7.9;
const A55_GLASS = 5.4;
const a55X = 18.2;
const a55Top = tl(WA55, HA55, a55X, 19.5);
const a55Mid = tl(WA55, HA55, a55X, 42.5);
const a55Low = tl(WA55, HA55, a55X, 65.5);
const a55Flash = tl(WA55, HA55, 31.0, 20.0);

const galaxyA55: PhoneModel = {
  id: "galaxy-a55",
  brand: "samsung",
  name: "Galaxy A55",
  taglineKey: "scene.model.galaxy-a55.tagline",
  descriptionKey: "scene.model.galaxy-a55.description",
  reference:
    "Samsung official specs: 161.1 × 77.4 × 8.2 mm; camera layout estimated from official renders",
  body: {
    width: WA55,
    height: HA55,
    depth: 8.2,
    corner: { type: "radius", radius: 8.5 },
  },
  camera: {
    kind: "rings",
    lenses: [
      { x: a55Top.x, y: a55Top.y, r: A55_RING, glassR: A55_GLASS, type: "ultrawide", height: 1.7 },
      { x: a55Mid.x, y: a55Mid.y, r: A55_RING, glassR: A55_GLASS, type: "wide", height: 1.7 },
      { x: a55Low.x, y: a55Low.y, r: A55_RING, glassR: A55_GLASS, type: "tele", height: 1.7 },
    ],
    flash: { x: a55Flash.x, y: a55Flash.y, r: 1.9, height: 0.4 },
    cutouts: [
      circleCutout(a55Top.x, a55Top.y, A55_RING + 0.45),
      circleCutout(a55Mid.x, a55Mid.y, A55_RING + 0.45),
      circleCutout(a55Low.x, a55Low.y, A55_RING + 0.45),
      circleCutout(a55Flash.x, a55Flash.y, 1.9 + 0.45),
    ],
  },
  buttons: [
    { side: "right", fromTop: 49.0, length: 20.0, kind: "volume" },
    { side: "right", fromTop: 76.0, length: 10.0, kind: "power" },
  ],
  port: { width: 12.5, height: 6.8 },
  speakers: [{ x: 18.5, width: 8.0, height: 2.6 }],
  front: {
    glassInset: 1.1,
    cutout: "punch",
    cutoutWidth: 4.0,
    cutoutHeight: 4.0,
    cutoutRadius: 2.0,
    cutoutFromTop: 8.8,
  },
  colors: { frame: "#c4cad2", back: "#b3c8de" },
  silhouette: "",
};

/* ------------------------------- Siluet SVG ------------------------------- */

function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

/** Bangun path siluet (viewBox 0 0 40 72) dari outline HP + cutout kamera. */
function buildSilhouette(model: Omit<PhoneModel, "silhouette">): string {
  const outline = buildPhoneOutline(model.body);
  const { width: W, height: H } = model.body;
  const scale = Math.min(36 / W, 68 / H);
  const toX = (x: number) => 20 + x * scale;
  const toY = (y: number) => 36 - y * scale;
  const loops = [outline.points, ...cutoutLoops(model.camera.cutouts, 1)];
  return loops
    .map((loop) => {
      const parts = loop.map((p, i) => `${i === 0 ? "M" : "L"}${fmt(toX(p.x))} ${fmt(toY(p.y))}`);
      return `${parts.join(" ")} Z`;
    })
    .join(" ");
}

/* --------------------------------- Ekspor --------------------------------- */

function finish(model: Omit<PhoneModel, "silhouette">): PhoneModel {
  return { ...model, silhouette: buildSilhouette(model) };
}

export const PHONE_MODELS: PhoneModel[] = [
  finish(iphone15Pro),
  finish(iphone15ProMax),
  finish(iphone15),
  finish(galaxyS24Ultra),
  finish(pixel8Pro),
  finish(galaxyZFold5),
  finish(xiaomi14),
  finish(xiaomi14Ultra),
  finish(redmiNote13Pro5G),
  finish(galaxyS24),
  finish(galaxyA55),
];

/** Brand groups in display order for the phone model picker. */
export const PHONE_BRANDS: { id: PhoneBrandId; name: string }[] = [
  { id: "apple", name: "Apple" },
  { id: "samsung", name: "Samsung" },
  { id: "google", name: "Google" },
  { id: "xiaomi", name: "Xiaomi" },
  { id: "redmi", name: "Redmi" },
];

export function getPhoneModel(id: string): PhoneModel {
  return PHONE_MODELS.find((model) => model.id === id) ?? PHONE_MODELS[0];
}
