import * as THREE from "three";
import { LightProbeGridWebGL } from "three/addons/lighting/LightProbeGridWebGL.js";

/** Edge length of the lit volume in scene units; large enough to contain the whole studio. */
const VOLUME_SIZE = 1e5;
/** Weight three.js gives the constant SH band when it evaluates irradiance. */
const SH_BAND0_IRRADIANCE = 0.886227;
/** Atlas layout of a 1×1×1 grid: 7 packed SH sub-volumes with 3 slices each (padding, data, padding). */
const ATLAS_SLICES = 21;

/**
 * Uniform fill light that only affects the diffuse term.
 *
 * Since three.js r188 `AmbientLight` is also mirrored by physical materials. The
 * studio already gets its reflections from the environment map, so an ambient
 * light would add a gray veil over glossy cases and dark artwork. A single-probe
 * grid with a constant value lights surfaces like the previous ambient light:
 * `intensity` has the same meaning, without the reflection.
 */
export function createAmbientFill(): LightProbeGridWebGL {
  const texels = new Uint16Array(ATLAS_SLICES * 4);
  const value = THREE.DataUtils.toHalfFloat(1 / SH_BAND0_IRRADIANCE);
  // Only the constant band (RGB of the first sub-volume) is set; the rest stays zero.
  for (let slice = 0; slice < 3; slice++) texels.fill(value, slice * 4, slice * 4 + 3);

  const texture = new THREE.Data3DTexture(texels, 1, 1, ATLAS_SLICES);
  texture.format = THREE.RGBAFormat;
  texture.type = THREE.HalfFloatType;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const fill = new LightProbeGridWebGL(VOLUME_SIZE, VOLUME_SIZE, VOLUME_SIZE, 1, 1, 1);
  fill.texture = texture;
  return fill;
}
