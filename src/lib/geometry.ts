import * as THREE from "three";

/**
 * Membuat geometri rounded-rectangle datar dengan UV ternormalisasi 0..1.
 *
 * `ShapeGeometry` bawaan three menulis UV memakai koordinat dunia (bukan 0..1),
 * sehingga tekstur akan terulang. Di sini UV ditulis ulang berdasarkan
 * bounding box supaya pemetaan tekstur tepat satu kali di seluruh panel,
 * sekaligus membuat hasil raycast (`intersection.uv`) konsisten dengan
 * koordinat kanvas.
 */
export function createRoundedPanelGeometry(
  width: number,
  height: number,
  radius: number,
  curveSegments = 12,
): THREE.ShapeGeometry {
  const w = width;
  const h = height;
  const r = Math.min(radius, w / 2, h / 2);
  const x0 = -w / 2;
  const y0 = -h / 2;
  const x1 = x0 + w;
  const y1 = y0 + h;

  const shape = new THREE.Shape();
  shape.moveTo(x0 + r, y0);
  shape.lineTo(x1 - r, y0);
  shape.quadraticCurveTo(x1, y0, x1, y0 + r);
  shape.lineTo(x1, y1 - r);
  shape.quadraticCurveTo(x1, y1, x1 - r, y1);
  shape.lineTo(x0 + r, y1);
  shape.quadraticCurveTo(x0, y1, x0, y1 - r);
  shape.lineTo(x0, y0 + r);
  shape.quadraticCurveTo(x0, y0, x0 + r, y0);

  const geometry = new THREE.ShapeGeometry(shape, curveSegments);
  const position = geometry.getAttribute("position");
  const uv = new Float32Array(position.count * 2);

  for (let i = 0; i < position.count; i += 1) {
    uv[i * 2] = (position.getX(i) - x0) / w;
    uv[i * 2 + 1] = (position.getY(i) - y0) / h;
  }

  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

/**
 * Mengecek apakah sebuah titik UV berada di area yang tertutup modul kamera.
 */
export function isInsideCameraIsland(
  u: number,
  v: number,
  panelWidth: number,
  panelHeight: number,
  exclusion: { x0: number; x1: number; y0: number; y1: number },
): boolean {
  const px = u * panelWidth - panelWidth / 2;
  const py = v * panelHeight - panelHeight / 2;
  return px >= exclusion.x0 && px <= exclusion.x1 && py >= exclusion.y0 && py <= exclusion.y1;
}
