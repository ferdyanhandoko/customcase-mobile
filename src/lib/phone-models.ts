import type { PhoneModel } from "./types";

/**
 * Koleksi model HP. Bodi semua model memakai dimensi bodi yang sama
 * (2.0 × 4.3, lihat CASE_BODY) sehingga satu kanvas cetak dipakai ulang
 * untuk semua model; yang membedakan adalah layout modul kamera,
 * tombol samping, dan aksen.
 *
 * Koordinat island & lensa memakai ruang lokal panel (pusat panel = 0,0,
 * sumbu y ke atas) — konsisten dengan CAMERA_ISLAND lama.
 *
 * Siluet kartu dipakai di viewBox "0 0 40 72": skala x = 20 px/satuan,
 * skala y = 16,74 px/satuan (bodi 2.0 × 4.3 -> 40 × 72, proporsi kartu
 * sengaja sedikit lebih gemuk agar mudah disentuh). Lubang (island, lensa,
 * ring) digambar sebagai sub-path dengan fill-rule evenodd.
 */

const RECT_BODY =
  "M8 0 H32 Q40 0 40 8 V64 Q40 72 32 72 H8 Q0 72 0 64 V8 Q0 0 8 0 Z";

/** Lingkaran (lubang) pada (cx, cy) beradius r, ditulis sebagai dua arc. */
function circle(cx: number, cy: number, r: number): string {
  return (
    `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 ` +
    `a${r} ${r} 0 1 0 ${-r * 2} 0 Z`
  );
}

/** Island persegi membulat di ruang siluet. */
function roundedRect(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): string {
  return (
    `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} ` +
    `V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} ` +
    `H${x + r} Q${x} ${y + h} ${x} ${y + h - r} ` +
    `V${y + r} Q${x} ${y} ${x + r} ${y} Z`
  );
}

/** Ring magnetis gaya MagSafe: pusat scene (0, -0.7), radius 0.62. */
const MAG_RING_HOLES = `${circle(20, 47, 12)} ${circle(20, 47, 8.5)}`;

export const PHONE_MODELS: PhoneModel[] = [
  {
    id: "aero-15",
    name: "Aero 15",
    taglineKey: "scene.model.aero-15.tagline",
    descriptionKey: "scene.model.aero-15.description",
    island: { x: -0.34, y: 1.4, width: 0.9, height: 0.9, radius: 0.22, depth: 0.07 },
    lenses: [
      { x: -0.18, y: 0.2, r: 0.17, type: "wide" },
      { x: -0.18, y: -0.18, r: 0.17, type: "ultrawide" },
      { x: 0.2, y: 0.01, r: 0.17, type: "tele" },
    ],
    flash: { x: 0.2, y: 0.32, r: 0.06 },
    buttons: [
      { y: 0.5, length: 0.24, side: "left" },
      { y: 0.2, length: 0.24, side: "left" },
      { y: 0.42, length: 0.3, side: "right" },
    ],
    // Island kiri atas + dua lensa menumpuk di kiri, tele & flash di kanan.
    silhouette:
      `${RECT_BODY} ${roundedRect(2, 5, 22, 20, 4.5)} ` +
      `${circle(13, 10, 3)} ${circle(13, 17, 3)} ${circle(19.5, 13.5, 3)} ` +
      `${circle(17.2, 7.2, 1.2)}`,
  },
  {
    id: "aero-mini",
    name: "Aero Mini",
    taglineKey: "scene.model.aero-mini.tagline",
    descriptionKey: "scene.model.aero-mini.description",
    island: { x: 0.34, y: 1.4, width: 0.9, height: 0.9, radius: 0.22, depth: 0.07 },
    lenses: [{ x: -0.04, y: 0.02, r: 0.24, type: "wide" }],
    flash: { x: 0.28, y: -0.28, r: 0.06 },
    buttons: [
      { y: 0.45, length: 0.34, side: "left" },
      { y: 0.4, length: 0.28, side: "right" },
    ],
    // Island kanan atas dengan satu lensa besar + flash kecil di bawahnya.
    silhouette:
      `${RECT_BODY} ${roundedRect(16, 5, 22, 20, 4.5)} ` +
      `${circle(26.6, 12, 3.4)} ${circle(32.4, 17.3, 1.2)}`,
  },
  {
    id: "nova-pro",
    name: "Nova Pro",
    taglineKey: "scene.model.nova-pro.tagline",
    descriptionKey: "scene.model.nova-pro.description",
    island: { x: -0.34, y: 1.42, width: 0.9, height: 0.9, radius: 0.18, depth: 0.075 },
    lenses: [
      { x: -0.2, y: 0.2, r: 0.14, type: "wide" },
      { x: 0.2, y: 0.2, r: 0.14, type: "ultrawide" },
      { x: -0.2, y: -0.2, r: 0.14, type: "tele" },
      { x: 0.2, y: -0.2, r: 0.14, type: "tele" },
    ],
    flash: { x: 0, y: 0, r: 0.055 },
    magRing: true,
    buttons: [
      { y: 0.52, length: 0.22, side: "left" },
      { y: 0.24, length: 0.22, side: "left" },
      { y: -0.08, length: 0.1, side: "left" },
      { y: 0.44, length: 0.3, side: "right" },
    ],
    // Empat lensa simetris + flash di tengah island + ring magnetis besar.
    silhouette:
      `${RECT_BODY} ${roundedRect(2, 5, 22, 20, 4)} ` +
      `${circle(9, 11.6, 2.8)} ${circle(17, 11.6, 2.8)} ` +
      `${circle(9, 18.4, 2.8)} ${circle(17, 18.4, 2.8)} ` +
      `${circle(13, 15, 1.1)} ${MAG_RING_HOLES}`,
  },
  {
    id: "pulse-ultra",
    name: "Pulse Ultra",
    taglineKey: "scene.model.pulse-ultra.tagline",
    descriptionKey: "scene.model.pulse-ultra.description",
    island: { x: 0, y: 1.42, width: 0.98, height: 0.62, radius: 0.3, depth: 0.07 },
    lenses: [
      { x: -0.31, y: 0, r: 0.14, type: "wide" },
      { x: 0, y: 0, r: 0.14, type: "ultrawide" },
      { x: 0.31, y: 0, r: 0.14, type: "tele" },
    ],
    flash: { x: 0, y: -0.44, r: 0.06 },
    buttons: [
      { y: 0.5, length: 0.26, side: "right" },
      { y: 0.18, length: 0.34, side: "left" },
    ],
    // Modul kamera pil horizontal dengan tiga lensa sejajar + flash di bawah.
    silhouette:
      `${RECT_BODY} ${roundedRect(10, 7, 20, 10, 5)} ` +
      `${circle(13.8, 12, 2.8)} ${circle(20, 12, 2.8)} ${circle(26.2, 12, 2.8)} ` +
      `${circle(20, 19.6, 1.2)}`,
  },
  {
    id: "orbit-fold",
    name: "Orbit Fold",
    taglineKey: "scene.model.orbit-fold.tagline",
    descriptionKey: "scene.model.orbit-fold.description",
    island: { x: -0.34, y: 1.38, width: 0.9, height: 0.9, radius: 0.24, depth: 0.07 },
    lenses: [
      { x: -0.16, y: 0.18, r: 0.18, type: "wide" },
      { x: -0.16, y: -0.2, r: 0.18, type: "ultrawide" },
    ],
    flash: { x: 0.2, y: -0.01, r: 0.06 },
    magRing: true,
    buttons: [
      { y: 0.55, length: 0.3, side: "right" },
      { y: 0.3, length: 0.26, side: "left" },
    ],
    // Dua lensa besar vertikal di kiri atas + flash di kanan + ring magnetis.
    silhouette:
      `${RECT_BODY} ${roundedRect(2, 5, 22, 20, 4.5)} ` +
      `${circle(13, 9, 3)} ${circle(13, 16.5, 3)} ` +
      `${circle(17.2, 13.1, 1.2)} ${MAG_RING_HOLES}`,
  },
];

export function getPhoneModel(id: string): PhoneModel {
  return PHONE_MODELS.find((model) => model.id === id) ?? PHONE_MODELS[0];
}
