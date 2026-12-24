import * as THREE from "three";
import { SCENE_PER_MM } from "./constants";
import type { CaseSpec } from "./case-spec";
import type { CamCutout } from "./types";
import {
  cornerExtent,
  cutoutLoops,
  evalOutline,
  loopToShape,
  offsetPoints,
  roundedRectLoop,
} from "./outline";

const S = SCENE_PER_MM;

function smooth01(v: number): number {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
}

/** Masker halus 0..1 di area sudut untuk bumper varian Armor. */
function cornerBumpMask(x: number, y: number, W: number, H: number, Rc: number): number {
  const bx = W / 2 - Rc * 1.12;
  const by = H / 2 - Rc * 1.12;
  const dx = Math.abs(x) - bx;
  const dy = Math.abs(y) - by;
  if (dx <= 0 || dy <= 0) return 0;
  return smooth01(dx / (Rc * 0.55)) * smooth01(dy / (Rc * 0.55));
}

/**
 * Dinding casing: hasil sweep profil penampang tertutup (tebal dinding +
 * bibir depan) mengelilingi outline bodi HP. Bukaan port & speaker di sisi
 * bawah dibuat dengan melubangi grid sweep + dinding terowongan.
 */
export function buildShellGeometry(spec: CaseSpec): THREE.BufferGeometry {
  const { outline, wall, lipOverhang, T, Rf, Rb, Ri, wallCutouts, bumperExtra, model } = spec;
  const W = model.body.width;
  const H = model.body.height;
  const zBack = T / 2;
  const zFront = -T / 2;
  const rOut = wall;
  const rIn = -lipOverhang;

  // ---- Profil penampang (r = offset normal dari outline HP, z = sumbu tebal)
  const prof: { r: number; z: number }[] = [];
  const pushP = (r: number, z: number) => {
    const last = prof[prof.length - 1];
    if (last && Math.abs(last.r - r) < 1e-7 && Math.abs(last.z - z) < 1e-7) return;
    prof.push({ r, z });
  };
  const arc = (cx: number, cz: number, rad: number, a0: number, a1: number, n: number) => {
    for (let i = 0; i <= n; i += 1) {
      const a = a0 + (a1 - a0) * (i / n);
      pushP(cx + rad * Math.cos(a), cz + rad * Math.sin(a));
    }
  };
  const zBreaks = Array.from(new Set(wallCutouts.flatMap((c) => [c.z0, c.z1]))).sort(
    (a, b) => a - b,
  );

  // Mulai dari tepi dalam sisi belakang.
  pushP(rIn, zBack);
  // Belakang: bidang datar → lengkung tepi belakang (Rb).
  arc(rOut - Rb, zBack - Rb, Rb, Math.PI / 2, 0, 8);
  // Sisi luar lurus (z turun) dengan titik-titik batas bukaan.
  const zOutTop = zBack - Rb;
  const zOutBot = zFront + Rf;
  pushP(rOut, zOutTop);
  for (const z of zBreaks
    .filter((v) => v < zOutTop - 1e-5 && v > zOutBot + 1e-5)
    .sort((a, b) => b - a)) {
    pushP(rOut, z);
  }
  // Lengkung tepi depan luar (Rf).
  arc(rOut - Rf, zFront + Rf, Rf, 0, -Math.PI / 2, 8);
  // Bibir depan: bidang depan masuk ke arah layar + lengkung bibir dalam (Ri).
  const lipCx = rIn + Ri;
  pushP(rOut - Rf, zFront);
  pushP(lipCx, zFront);
  arc(lipCx, zFront + Ri, Ri, -Math.PI / 2, -Math.PI, 6);
  // Dinding dalam (z naik) dengan titik batas bukaan.
  const zInBot = zFront + Ri;
  pushP(rIn, zInBot);
  for (const z of zBreaks
    .filter((v) => v > zInBot + 1e-5 && v < zBack - 1e-5)
    .sort((a, b) => a - b)) {
    pushP(rIn, z);
  }
  // Titik akhir adalah titik awal (edge penutup loop profil).
  if (prof.length > 2) {
    const a = prof[0];
    const b = prof[prof.length - 1];
    if (Math.abs(a.r - b.r) < 1e-7 && Math.abs(a.z - b.z) < 1e-7) prof.pop();
  }
  const K = prof.length;

  // ---- Cutout dalam parameter arclength sisi bawah
  const startX = -W / 2 + outline.uMax;
  const tCuts = wallCutouts
    .map((c) => ({
      t0: c.x0 - startX,
      t1: c.x1 - startX,
      z0: Math.min(c.z0, c.z1),
      z1: Math.max(c.z0, c.z1),
    }))
    .filter((c) => c.t1 > 0 && c.t0 < outline.straightBottom)
    .map((c) => ({
      t0: Math.max(0, c.t0),
      t1: Math.min(outline.straightBottom, c.t1),
      z0: c.z0,
      z1: c.z1,
    }));

  // ---- Sampling perimeter: uniform + titik batas cutout
  const P = outline.perimeter;
  const N = 190;
  const rawT: number[] = [];
  for (let i = 0; i < N; i += 1) rawT.push((P * i) / N);
  for (const c of tCuts) rawT.push(c.t0, c.t1);
  rawT.sort((a, b) => a - b);
  const tList: number[] = [];
  for (const t of rawT) {
    const tt = Math.min(P - 1e-6, Math.max(0, t));
    if (!tList.length || tt - tList[tList.length - 1] > 0.004) tList.push(tt);
  }
  const M = tList.length;

  // ---- Vertex grid (M ring × K profil)
  const pos: number[] = [];
  const corners = cornerExtent(model.body.corner);
  for (let i = 0; i < M; i += 1) {
    const { point, normal } = evalOutline(outline, tList[i]);
    const mask = bumperExtra > 0 ? cornerBumpMask(point.x, point.y, W, H, corners.uMax) : 0;
    const extra = bumperExtra * mask;
    for (let j = 0; j < K; j += 1) {
      const r = prof[j].r + extra;
      pos.push((point.x + normal.x * r) * S, (point.y + normal.y * r) * S, prof[j].z * S);
    }
  }
  const indices: number[] = [];
  for (let i = 0; i < M; i += 1) {
    const next = (i + 1) % M;
    const tA = tList[i];
    const tB = i + 1 < M ? tList[i + 1] : P + tList[0];
    const tMid = ((tA + tB) / 2) % P;
    for (let j = 0; j < K; j += 1) {
      const j1 = (j + 1) % K;
      const zMid = (prof[j].z + prof[j1].z) / 2;
      let skip = false;
      for (const c of tCuts) {
        if (tMid > c.t0 && tMid < c.t1 && zMid > c.z0 && zMid < c.z1) {
          skip = true;
          break;
        }
      }
      if (skip) continue;
      const A = i * K + j;
      const B = next * K + j;
      const C = i * K + j1;
      const D = next * K + j1;
      indices.push(A, C, B, B, C, D);
    }
  }

  // ---- Dinding terowongan bukaan (port USB-C & speaker)
  const addFace = (quad: [number, number, number][]) => {
    const base = pos.length / 3;
    for (const v of quad) pos.push(v[0] * S, v[1] * S, v[2] * S);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (const c of tCuts) {
    const e0 = evalOutline(outline, c.t0);
    const e1 = evalOutline(outline, c.t1);
    const V = (
      e: { point: THREE.Vector2; normal: THREE.Vector2 },
      r: number,
      z: number,
    ): [number, number, number] => [e.point.x + e.normal.x * r, e.point.y + e.normal.y * r, z];
    // Sisi atas/bawah bukaan (bidang z = z0 & z = z1) dan ujung kiri/kanan.
    addFace([V(e0, rIn, c.z0), V(e1, rIn, c.z0), V(e1, rOut, c.z0), V(e0, rOut, c.z0)]);
    addFace([V(e0, rIn, c.z1), V(e1, rIn, c.z1), V(e1, rOut, c.z1), V(e0, rOut, c.z1)]);
    addFace([V(e0, rIn, c.z0), V(e0, rIn, c.z1), V(e0, rOut, c.z1), V(e0, rOut, c.z0)]);
    addFace([V(e1, rIn, c.z0), V(e1, rIn, c.z1), V(e1, rOut, c.z1), V(e1, rOut, c.z0)]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Pelat punggung solid dengan lubang kamera (ExtrudeGeometry). */
export function buildPlateGeometry(spec: CaseSpec): THREE.BufferGeometry {
  const outer = offsetPoints(spec.outline, spec.pOff).map((p) => p.clone().multiplyScalar(S));
  const holes = cutoutLoops(spec.cutouts, S);
  const shape = loopToShape(outer, holes);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: spec.back * S,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 1,
  });
  geo.translate(0, 0, spec.zPlateFront * S);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Panel artwork di punggung casing: rounded-rect sesuai rasio kanvas, dengan
 * lubang cutout kamera. UV = 0..1 atas bounding box panel sehingga raycast
 * `intersection.uv` identik dengan koordinat kanvas.
 */
export function buildPanelGeometry(spec: CaseSpec): THREE.BufferGeometry {
  const pw = spec.panel.width * S;
  const ph = spec.panel.height * S;
  const loop = roundedRectLoop(0, 0, pw, ph, spec.panel.radius * S, 10);
  // Lubang kamera tidak dipotong di geometri (cutout bisa melewati tepi panel);
  // sebaliknya PaintEngine memotong area kamera transparan di kanvas output.
  const shape = loopToShape(loop, []);
  const geo = new THREE.ShapeGeometry(shape, 1);
  const p = geo.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 1) {
    uv[i * 2] = p.getX(i) / pw + 0.5;
    uv[i * 2 + 1] = p.getY(i) / ph + 0.5;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Distance (mm) between the outer boundaries of two camera cutouts. Each cutout
 * is a rounded rectangle: its core (a rectangle whose half extents are
 * `width / 2 - radius`, `height / 2 - radius`) dilated by `radius`. The gap is
 * the Euclidean distance between the two cores minus both corner radii and is
 * negative when the cutouts overlap. Distances are in millimeters to match the
 * cutout coordinates from `phone-models.ts`.
 */
function cutoutBoundaryGapMm(a: CamCutout, b: CamCutout): number {
  const radiusA = Math.max(0, Math.min(a.radius, a.width / 2, a.height / 2));
  const radiusB = Math.max(0, Math.min(b.radius, b.width / 2, b.height / 2));
  const dx = Math.max(
    0,
    Math.abs(a.x - b.x) - (Math.max(0, a.width / 2 - radiusA) + Math.max(0, b.width / 2 - radiusB)),
  );
  const dy = Math.max(
    0,
    Math.abs(a.y - b.y) -
      (Math.max(0, a.height / 2 - radiusA) + Math.max(0, b.height / 2 - radiusB)),
  );
  return Math.hypot(dx, dy) - radiusA - radiusB;
}

/**
 * Distance (mm) from a point to a line segment.
 */
function pointSegmentDistanceMm(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 1e-12 ? Math.min(1, Math.max(0, ((px - ax) * vx + (py - ay) * vy) / lenSq)) : 0;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

/** Ray-casting point-in-polygon test for a closed loop in mm. */
function pointInPolygonMm(px: number, py: number, polygon: THREE.Vector2[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Signed clearance (mm) from a camera cutout boundary to the plate outline.
 * Positive while the whole cutout lies inside the plate, negative when the
 * cutout itself crosses the plate edge. The cutout is sampled as a dense
 * rounded rectangle so the distance follows its arcs instead of only the
 * coarse 8-segment ring loop used for extrusion.
 */
function cutoutPlateClearanceMm(cutout: CamCutout, plateLoopMm: THREE.Vector2[]): number {
  const boundary = roundedRectLoop(
    cutout.x,
    cutout.y,
    cutout.width,
    cutout.height,
    cutout.radius,
    32,
  );
  let clearance = Infinity;
  for (const p of boundary) {
    let nearest = Infinity;
    for (let i = 0; i < plateLoopMm.length; i += 1) {
      const a = plateLoopMm[i];
      const b = plateLoopMm[(i + 1) % plateLoopMm.length];
      nearest = Math.min(nearest, pointSegmentDistanceMm(p.x, p.y, a.x, a.y, b.x, b.y));
    }
    const signed = pointInPolygonMm(p.x, p.y, plateLoopMm) ? nearest : -nearest;
    if (signed < clearance) clearance = signed;
  }
  return clearance;
}

/**
 * Cincin bibir pelindung kamera (raised bezel) di sekeliling tiap cutout.
 * Diekstrusi dari dalam pelat hingga `bezelHeight` di atas punggung casing.
 *
 * Adjacent cutouts can sit very close together (e.g. Galaxy S24/A55 flash next
 * to a lens, Galaxy Z Fold5 flash next to the camera island). Extruding every
 * ring at the full variant `bezelWidth` would make neighbouring rings overlap,
 * producing z-fighting and a melted ring silhouette. Each ring's width is
 * therefore capped by its nearest neighbour's clearance so the bevel-expanded
 * outer boundaries stay apart. The bevel widens the ring outline by `bev` on
 * every side, so a pair of rings needs `2 * (ringWidth + bev)` between the two
 * cutout boundaries.
 *
 * A ring also must not overhang the back plate: cutouts near the rounded shell
 * edge (iPhone 15 family, Pixel 8 Pro) sit only a few tenths of a millimetre
 * inside the plate outline. Each width is additionally capped by the signed
 * clearance from the cutout boundary to the plate outline (the same outline
 * `buildPlateGeometry` extrudes) so the bevel-expanded outer loop stays on
 * solid plate material. If the remaining width is below `minBezelWidth` the
 * ring is skipped instead of producing an inverted or zero-area extrusion.
 */
export function buildBezelGeometries(spec: CaseSpec): THREE.BufferGeometry[] {
  const bw = spec.bezelWidth;
  const bh = spec.bezelHeight;
  const embed = 0.4;
  const bev = 0.2;
  // Minimum ring width worth extruding; narrower than this the band would be
  // thinner than the bevel and collapse into a zero-area sliver.
  const minBezelWidth = 0.12;
  // Extra clearance (mm) kept between tessellated bevel outlines and the plate
  // edge so rings only approach them without touching or z-fighting. Covers the
  // slight outward excess of Three's mitered bevel at arc vertices.
  const gapMargin = 0.03;
  const cutouts = spec.cutouts;
  // Plate outline in mm (same offset used by buildPlateGeometry).
  const plateLoopMm = offsetPoints(spec.outline, spec.pOff);
  const clearanceMm = cutouts.map((c, i) => {
    let nearest = Infinity;
    for (let j = 0; j < cutouts.length; j += 1) {
      if (j === i) continue;
      nearest = Math.min(nearest, cutoutBoundaryGapMm(c, cutouts[j]));
    }
    // Share the free gap equally between both rings of the closest pair; keep
    // half of `gapMargin` on this ring's side.
    return nearest / 2 - bev - gapMargin / 2;
  });
  const edgeClearanceMm = cutouts.map((c) => cutoutPlateClearanceMm(c, plateLoopMm));
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < cutouts.length; i += 1) {
    const c = cutouts[i];
    // Outer loop = cutout + ringWidth, plus `bev` on every side from the
    // extrusion bevel, so ringWidth + bev must fit inside the plate edge.
    const edgeClearance = edgeClearanceMm[i] - bev - gapMargin;
    const ringWidth = Math.min(bw, clearanceMm[i], edgeClearance);
    if (ringWidth < minBezelWidth) continue;
    const outer = roundedRectLoop(
      c.x * S,
      c.y * S,
      (c.width + 2 * ringWidth) * S,
      (c.height + 2 * ringWidth) * S,
      (c.radius + ringWidth) * S,
      8,
    );
    const hole = roundedRectLoop(c.x * S, c.y * S, c.width * S, c.height * S, c.radius * S, 8);
    const shape = loopToShape(outer, [hole]);
    const depth = Math.max(0.002, (bh + embed - 2 * bev) * S);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bev * S,
      bevelSize: bev * S,
      bevelSegments: 2,
      curveSegments: 1,
      steps: 1,
    });
    const topTarget = spec.zPlateBack * S + bh * S;
    geo.translate(0, 0, topTarget - (depth + bev * S));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    out.push(geo);
  }
  return out;
}

/**
 * Rounded-rect padat dengan tepi membulat (ExtrudeGeometry + bevel), z dari
 * 0 sampai `heightMm` (unit scene), terpusat di XY.
 */
export function buildBeveledRectGeometry(
  wMm: number,
  hMm: number,
  rMm: number,
  heightMm: number,
  bevelMm = 0.35,
): THREE.BufferGeometry {
  const b = Math.min(bevelMm, heightMm / 2 - 0.001, wMm / 2 - 0.05, hMm / 2 - 0.05);
  const loop = roundedRectLoop(
    0,
    0,
    (wMm - 2 * b) * S,
    (hMm - 2 * b) * S,
    Math.max(0.05, rMm - b) * S,
    10,
  );
  const shape = loopToShape(loop, []);
  const depth = Math.max(0.001, (heightMm - 2 * b) * S);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: b * S,
    bevelSize: b * S,
    bevelSegments: 3,
    curveSegments: 1,
    steps: 1,
  });
  geo.translate(0, 0, b * S);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Bodi HP ringkas di dalam casing (penutup celah pandang lewat bukaan port,
 * speaker, dan celah modul kamera). Sedikit lebih kecil dari rongga casing.
 */
export function buildPhoneBodyGeometry(spec: CaseSpec): THREE.BufferGeometry {
  const inset = Math.min(0.45, spec.lipOverhang * 0.5);
  const loop = offsetPoints(spec.outline, -inset).map((p) => p.clone().multiplyScalar(S));
  const shape = loopToShape(loop, []);
  const depth = Math.max(0.01, (spec.model.body.depth - 0.15) * S);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 1,
  });
  geo.translate(0, 0, (spec.zPhoneFront + 0.15) * S);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Bidang datar mengikuti outline HP di-offset `offsetMm` (untuk kaca layar dsb). */
export function buildOffsetPlaneGeometry(
  spec: CaseSpec,
  offsetMm: number,
  facing: "back" | "front",
): THREE.BufferGeometry {
  const loop = offsetPoints(spec.outline, offsetMm).map((p) => p.clone().multiplyScalar(S));
  const shape = loopToShape(loop, []);
  const geo = new THREE.ShapeGeometry(shape, 1);
  if (facing === "front") geo.rotateY(Math.PI);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export { S as GEOMETRY_SCALE };
