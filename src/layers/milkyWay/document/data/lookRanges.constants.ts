import type { GalaxyLook } from '../@types/look/GalaxyLook';
import type { RangeRule } from '../@types/RangeRule';
import { over } from '../utils/ranges/over';
import { powerOfTwo } from '../utils/ranges/powerOfTwo';

const DIVISORS = [
  ...['light', 'dust', 'glow'].map((name) => `map.quality.${name}`),
  ...['field', 'dust', 'extras', 'shells', 'young', 'dig'].map(
    (name) => `field.quality.${name}Divisor`,
  ),
];

/** The numbers of a look that size a texture. */
export const LOOK_RANGES: readonly RangeRule<GalaxyLook>[] = [
  ...DIVISORS.map((path): RangeRule<GalaxyLook> => [path, over(0)]),
  ['map.quality.lightMapSize', powerOfTwo(64, 4096)],
  ['map.quality.cloudShapeSize', powerOfTwo(64, 2048)],
  ['map.quality.nearWindowSize', powerOfTwo(64, 2048)],
];
