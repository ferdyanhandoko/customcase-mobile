import * as THREE from "three";

/**
 * Membuat tekstur roughness prosedural untuk varian kulit.
 * Digenerate di klien supaya tidak perlu aset biner tambahan.
 */
export function createLeatherRoughnessTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#e8e8e8";
  ctx.fillRect(0, 0, size, size);

  // Butiran halus.
  for (let i = 0; i < size * 26; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 1.7 + 0.2;
    const shade = 150 + Math.random() * 100;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.5)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Porus lebih besar dan gelap agar terlihat seperti kulit.
  for (let i = 0; i < 900; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 4 + 1.6;
    ctx.fillStyle = `rgba(${90 + Math.random() * 60},${90 + Math.random() * 60},${90 + Math.random() * 60},0.22)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 5);
  texture.needsUpdate = true;
  return texture;
}
