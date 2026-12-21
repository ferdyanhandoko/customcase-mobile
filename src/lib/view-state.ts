import { clamp } from "./id";
import { VIEW } from "./constants";

/**
 * State kamera orbit yang dipakai bersama oleh kontrol interaksi dan render.
 * Disimpan di luar React agar bisa diubah 60x/detik tanpa memicu re-render.
 */
export class ViewState {
  theta: number = -0.16;
  phi: number = Math.PI / 2 - 0.07;
  radius: number = VIEW.radius;

  targetTheta: number = -0.16;
  targetPhi: number = Math.PI / 2 - 0.07;
  targetRadius: number = VIEW.radius;

  locked = false;

  /** Ganti status kunci rotasi (dipakai EditorContext). */
  setLocked(value: boolean) {
    this.locked = value;
  }

  private radiusListeners = new Set<(radius: number) => void>();

  /** Berlangganan perubahan jarak kamera (untuk indikator zoom). */
  onRadiusChange(listener: (radius: number) => void) {
    this.radiusListeners.add(listener);
    return () => {
      this.radiusListeners.delete(listener);
    };
  }

  private notifyRadius() {
    for (const listener of this.radiusListeners) listener(this.targetRadius);
  }

  setRadius(value: number) {
    const next = clamp(value, VIEW.minRadius, VIEW.maxRadius);
    if (Math.abs(next - this.targetRadius) < 0.001) return;
    this.targetRadius = next;
    if (this.radiusListeners.size > 0) this.notifyRadius();
  }

  zoomBy(factor: number) {
    this.setRadius(this.targetRadius * factor);
  }

  rotate(deltaTheta: number, deltaPhi: number) {
    if (this.locked) return;
    this.targetTheta += deltaTheta;
    this.targetPhi = clamp(this.targetPhi + deltaPhi, VIEW.minPolar, VIEW.maxPolar);
  }

  reset() {
    this.targetTheta = -0.16;
    this.targetPhi = Math.PI / 2 - 0.07;
    this.targetRadius = VIEW.radius;
    if (this.radiusListeners.size > 0) this.notifyRadius();
  }

  /** Interpolasi menuju target; dipanggil setiap frame. */
  update(delta: number) {
    const t = 1 - Math.exp(-delta * 9);
    this.theta += (this.targetTheta - this.theta) * t;
    this.phi += (this.targetPhi - this.phi) * t;
    this.radius += (this.targetRadius - this.radius) * t;
  }
}
