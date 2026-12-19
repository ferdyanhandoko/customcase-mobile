import * as THREE from "three";
import type { CornerKind } from "./types";

/**
 * Kerangka (outline) bodi HP dalam milimeter, berpusat di (0,0), sumbu +x ke
 * kanan dan +y ke atas pada tampak belakang. Loop berurutan berlawanan arah
 * jarum jam (CCW) dimulai dari ujung kiri sisi bawah (tangent sudut kiri-bawah),
 * sehingga parameter arclength `t = 0` berada di titik itu dan segmen bawah
 * lurus menempati t ∈ [0, straightBottom].
 */
export type OutlineData = {
  width: number;
  height: number;
  points: THREE.Vector2[];
  /** Normal satuan mengarah keluar pada tiap titik. */
  normals: THREE.Vector2[];
  /** Panjang busur kumulatif di tiap titik (mulai dari points[0]). */
  cumulative: number[];
  perimeter: number;
  /** Jarak titik singgung sudut dari tepi samping / atas (mm). */
  uMax: number;
  vMax: number;
  /** Panjang sisi bawah yang lurus (mm). */
  straightBottom: number;
};

export function cornerExtent(corner: CornerKind): { uMax: number; vMax: number } {
  if (corner.type === "radius") return { uMax: corner.radius, vMax: corner.radius };
  const pts = corner.points;
  return { uMax: pts[pts.length - 1][0], vMax: pts[0][1] };
}

/**
 * Kurva sudut lokal dari titik singgung sisi (0, vMax) ke titik singgung atas
 * (uMax, 0). Koordinat lokal: u = jarak dari sisi, v = jarak dari tepi atas.
 */
export function cornerProfile(corner: CornerKind, targetPoints = 28): THREE.Vector2[] {
  if (corner.type === "radius") {
    const R = corner.radius;
    const n = Math.max(6, Math.round(targetPoints / 2));
    const out: THREE.Vector2[] = [];
    for (let i = 0; i <= n; i += 1) {
      const a = Math.PI + (Math.PI / 2) * (i / n);
      out.push(
        new THREE.Vector2(Math.max(0, R + R * Math.cos(a)), Math.max(0, R + R * Math.sin(a))),
      );
    }
    out[0].set(0, R);
    out[out.length - 1].set(R, 0);
    return out;
  }

  // Profil kontinu Apple (squircle). Titik sumber diukur (u dari sisi, v dari atas).
  const pts = corner.points;
  const uMax = pts[pts.length - 1][0];
  const vMax = pts[0][1];
  const d = Math.max(uMax, vMax) * 0.16;
  const control: THREE.Vector3[] = [
    new THREE.Vector3(pts[0][0], pts[0][1] + d, 0), // phantom: tangent vertikal di sisi
    ...pts.map(([u, v]) => new THREE.Vector3(u, v, 0)),
    new THREE.Vector3(uMax + d, 0, 0), // phantom: tangent horizontal di atas
  ];
  const curve = new THREE.CatmullRomCurve3(control, false, "centripetal");
  const raw = curve.getSpacedPoints(220);
  const tol = 1e-3;
  const clean: THREE.Vector2[] = [];
  for (const p of raw) {
    if (p.x < -tol || p.y < -tol || p.x > uMax + tol || p.y > vMax + tol) continue;
    const q = new THREE.Vector2(Math.min(uMax, Math.max(0, p.x)), Math.min(vMax, Math.max(0, p.y)));
    if (!clean.length || clean[clean.length - 1].distanceTo(q) > 1e-4) clean.push(q);
  }
  clean[0].set(0, vMax);
  clean[clean.length - 1].set(uMax, 0);

  // Sampling merata berdasarkan panjang busur.
  const cum: number[] = [0];
  for (let i = 1; i < clean.length; i += 1)
    cum.push(cum[i - 1] + clean[i].distanceTo(clean[i - 1]));
  const total = cum[cum.length - 1];
  const out: THREE.Vector2[] = [];
  let j = 0;
  for (let i = 0; i <= targetPoints; i += 1) {
    const target = (total * i) / targetPoints;
    while (j < cum.length - 2 && cum[j + 1] < target) j += 1;
    const seg = Math.max(1e-9, cum[j + 1] - cum[j]);
    const f = Math.min(1, Math.max(0, (target - cum[j]) / seg));
    out.push(clean[j].clone().lerp(clean[j + 1], f));
  }
  out[0].set(0, vMax);
  out[out.length - 1].set(uMax, 0);
  return out;
}

/** Bangun outline lengkap bodi HP (mm, CCW). */
export function buildPhoneOutline(body: {
  width: number;
  height: number;
  corner: CornerKind;
}): OutlineData {
  const { width: W, height: H, corner } = body;
  const { uMax, vMax } = cornerExtent(corner);
  const hw = W / 2;
  const hh = H / 2;
  const F = cornerProfile(corner, 20); // (0,vMax) → (uMax,0)
  const R = [...F].reverse(); // (uMax,0) → (0,vMax)

  const points: THREE.Vector2[] = [];
  const push = (x: number, y: number) => {
    const last = points[points.length - 1];
    if (!last || Math.hypot(last.x - x, last.y - y) > 1e-7) points.push(new THREE.Vector2(x, y));
  };

  // 1. Sisi bawah (kiri → kanan)
  push(-hw + uMax, -hh);
  push(hw - uMax, -hh);

  // 2. Sudut kanan-bawah: bawah → kanan
  for (const p of R) push(hw - p.x, -hh + p.y);

  // 3. Sisi kanan (bawah → atas)
  push(hw, hh - vMax);

  // 4. Sudut kanan-atas: kanan → atas
  for (const p of F) push(hw - p.x, hh - p.y);

  // 5. Sisi atas (kanan → kiri)
  push(-hw + uMax, hh);

  // 6. Sudut kiri-atas: atas → kiri
  for (const p of R) push(-hw + p.x, hh - p.y);

  // 7. Sisi kiri (atas → bawah)
  push(-hw, -hh + vMax);

  // 8. Sudut kiri-bawah: kiri → bawah (lewati titik akhir = titik awal)
  for (let i = 0; i < F.length - 1; i += 1) {
    const p = F[i];
    push(-hw + p.x, -hh + p.y);
  }

  // Pastikan titik terakhir bukan duplikat titik pertama.
  if (points.length > 2 && points[points.length - 1].distanceTo(points[0]) < 1e-6) points.pop();

  const n = points.length;
  const normals: THREE.Vector2[] = new Array(n);
  let perimeter = 0;
  const cumulative: number[] = new Array(n);
  for (let i = 0; i < n; i += 1) {
    cumulative[i] = perimeter;
    const next = points[(i + 1) % n];
    perimeter += next.distanceTo(points[i]);
  }
  for (let i = 0; i < n; i += 1) {
    const prev = points[(i - 1 + n) % n];
    const next = points[(i + 1) % n];
    const t = next.clone().sub(prev);
    if (t.lengthSq() < 1e-12) t.set(1, 0);
    t.normalize();
    normals[i] = new THREE.Vector2(t.y, -t.x);
  }

  return {
    width: W,
    height: H,
    points,
    normals,
    cumulative,
    perimeter,
    uMax,
    vMax,
    straightBottom: W - 2 * uMax,
  };
}

/** Evaluasi titik & normal outline pada jarak busur t (mm), dengan wrap. */
export function evalOutline(
  outline: OutlineData,
  t: number,
): { point: THREE.Vector2; normal: THREE.Vector2 } {
  const P = outline.perimeter;
  let tt = ((t % P) + P) % P;
  const { width: W, height: H, uMax, straightBottom } = outline;

  // Sisi bawah lurus: interpolasi analitik agar batas cutout tepat.
  if (tt <= straightBottom + 1e-9) {
    tt = Math.min(tt, straightBottom);
    return {
      point: new THREE.Vector2(-W / 2 + uMax + tt, -H / 2),
      normal: new THREE.Vector2(0, -1),
    };
  }

  const { points, cumulative, perimeter } = outline;
  let lo = 0;
  let hi = points.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cumulative[mid] <= tt) lo = mid;
    else hi = mid;
  }
  const t0 = cumulative[lo];
  const p1 = lo + 1 < points.length ? points[lo + 1] : points[0];
  const segEnd = lo + 1 < points.length ? cumulative[lo + 1] : perimeter;
  const f = Math.min(1, Math.max(0, (tt - t0) / Math.max(1e-9, segEnd - t0)));
  const point = points[lo].clone().lerp(p1, f);
  const tangent = p1.clone().sub(points[lo]);
  if (tangent.lengthSq() < 1e-12) tangent.set(0, 1);
  tangent.normalize();
  return { point, normal: new THREE.Vector2(tangent.y, -tangent.x) };
}

/** Offset loop outline sebesar `offset` mm (positif = melebar keluar). */
export function offsetPoints(outline: OutlineData, offset: number): THREE.Vector2[] {
  return outline.points.map((p, i) => p.clone().addScaledVector(outline.normals[i], offset));
}

/** Loop rounded-rectangle tertutup CCW (tanpa titik duplikat di akhir). */
export function roundedRectLoop(
  cx: number,
  cy: number,
  w: number,
  h: number,
  radius: number,
  seg = 8,
): THREE.Vector2[] {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  const xL = cx - w / 2;
  const xR = cx + w / 2;
  const yB = cy - h / 2;
  const yT = cy + h / 2;
  const pts: THREE.Vector2[] = [];
  const push = (x: number, y: number) => {
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(last.x - x, last.y - y) > 1e-7) pts.push(new THREE.Vector2(x, y));
  };
  const arc = (ax: number, ay: number, a0: number, a1: number) => {
    for (let i = 0; i <= seg; i += 1) {
      const a = a0 + (a1 - a0) * (i / seg);
      push(ax + r * Math.cos(a), ay + r * Math.sin(a));
    }
  };
  if (r <= 1e-6) {
    push(xL, yB);
    push(xR, yB);
    push(xR, yT);
    push(xL, yT);
  } else {
    push(xL + r, yB);
    push(xR - r, yB);
    arc(xR - r, yB + r, -Math.PI / 2, 0);
    arc(xR - r, yT - r, 0, Math.PI / 2);
    arc(xL + r, yT - r, Math.PI / 2, Math.PI);
    arc(xL + r, yB + r, Math.PI, Math.PI * 1.5);
  }
  if (pts.length > 2 && pts[pts.length - 1].distanceTo(pts[0]) < 1e-6) pts.pop();
  return pts;
}

/** Ubah loop menjadi THREE.Shape (dengan holes opsional). */
export function loopToShape(loop: THREE.Vector2[], holes: THREE.Vector2[][] = []): THREE.Shape {
  const shape = new THREE.Shape();
  loop.forEach((p, i) => (i === 0 ? shape.moveTo(p.x, p.y) : shape.lineTo(p.x, p.y)));
  shape.closePath();
  for (const h of holes) {
    const path = new THREE.Path();
    const hr = h.slice().reverse(); // CW
    hr.forEach((p, i) => (i === 0 ? path.moveTo(p.x, p.y) : path.lineTo(p.x, p.y)));
    path.closePath();
    shape.holes.push(path);
  }
  return shape;
}

/** Loop cutout kamera (mm berpusat) → Vector2[] CCW. */
export function cutoutLoops(
  cutouts: { x: number; y: number; width: number; height: number; radius: number }[],
  scale = 1,
): THREE.Vector2[][] {
  return cutouts.map((c) =>
    roundedRectLoop(
      c.x * scale,
      c.y * scale,
      c.width * scale,
      c.height * scale,
      c.radius * scale,
      8,
    ),
  );
}
