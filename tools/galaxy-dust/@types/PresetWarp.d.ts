import type { GalaxySharedParams } from '../../../src/@types/galaxy/GalaxySharedParams';

/** A preset's three warp numbers, all stated. */
export type PresetWarp = Required<
  Pick<GalaxySharedParams, 'warpStrength' | 'warpTwist' | 'warpStart'>
>;
