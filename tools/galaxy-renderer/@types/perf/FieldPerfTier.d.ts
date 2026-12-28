import type { SplatTargetId } from '../../../../src/layers/milkyWay/splats/@types/SplatTargetId';

/** A field target the driver prices. Not `extras`: the default scene draws no background galaxies. */
export type FieldPerfTier = Exclude<SplatTargetId, 'extras'>;
