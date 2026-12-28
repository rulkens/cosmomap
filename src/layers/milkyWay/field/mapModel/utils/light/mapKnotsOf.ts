import type { MapKnot } from '../../@types/MapKnot';
import type { MapLightInputs } from '../../@types/MapLightInputs';
import { LINE_COLOR } from '../../../lightGuide/data/lineLight.constants';
import { unitTintOf } from './unitTintOf';

/** An HII region is a soft halo of line light, stretched along the orbit, sigmas over its radius. */
const HII_SIGMA_PER_RADIUS = 1.8;
const HII_ELONGATION = 1.15;
const HII_POLE_PC = 80;

/** A disc's HII regions, its glowing gas; its young starlight is all in the young map. */
export function mapKnotsOf({ regions, light, youngShare }: MapLightInputs): MapKnot[] {
  if (youngShare <= 0) return [];
  const tint = unitTintOf(LINE_COLOR);
  return regions.map(({ x, z, share, radiusPc }) => {
    const size = HII_SIGMA_PER_RADIUS * radiusPc;
    return {
      x,
      z,
      along: size * HII_ELONGATION,
      across: size / HII_ELONGATION,
      pole: HII_POLE_PC,
      flux: light * share,
      tint,
    };
  });
}
