import type { GalaxyCentralGaussian } from './GalaxyCentralGaussian';
import type { LightMapUniformValues } from './LightMapUniformValues';

/**
 * A disc's smooth light as the map-read layer uploads it: square rgb9e5 texels over `outerRadius`,
 * one array per mip, each holding layer 0 (old), layer 1 (young) and layer 2 (old, blurred round).
 */
export type GalaxyLightMap = {
  readonly size: number;
  readonly mips: readonly Uint32Array[];
  readonly uniforms: LightMapUniformValues;
  /** The bulge and bar, evaluated per pixel. */
  readonly central: readonly GalaxyCentralGaussian[];
  /** The dust layer's sech^2 height in model units, which screens `central`; 0 with no dust. */
  readonly dustHeight: number;
};
