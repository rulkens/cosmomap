import type { MapKnot } from './MapKnot';

/**
 * A disc's starlight: `mips` of the smooth light (see `GalaxyLightMap`), per model unit of area in
 * the field's flux units, and the clumps drawn as splats.
 */
export type MapLight = {
  readonly mips: readonly Uint32Array[];
  readonly knots: readonly MapKnot[];
};
