import { galaxyMapAreaMean } from '../../../src/utils/galaxy/galaxyMapAreaMean';
import type { GalaxyMapGrid } from '../../../src/@types/galaxy/GalaxyMapGrid';
import type { GalaxyLightGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import {
  OLD_GR,
  YOUNG_GR,
} from '../../../src/layers/milkyWay/field/lightGuide/data/unmeasuredColour.constants';

/** The disc's young share and mean g-r, which a guide's maps no longer hold once encoded. */
export function discValuesOfGuide(guide: GalaxyLightGuide): {
  readonly youngShare: number;
  readonly gr: number;
} {
  const grid: GalaxyMapGrid =
    guide.grid === 'square'
      ? { kind: 'square', size: guide.az }
      : { kind: 'polar', columns: guide.az, rings: guide.rings, rMin: guide.rMin };
  const meanOf = (bytes: readonly number[], max: number) =>
    max *
    galaxyMapAreaMean(
      Float32Array.from(bytes, (byte) => (byte / 255) ** 2),
      grid,
    );
  const old = meanOf(guide.old, guide.oldMax);
  const young = meanOf(guide.young, guide.youngMax);
  const youngShare = old + young > 0 ? young / (old + young) : 0;
  const gr = guide.colour
    ? galaxyMapAreaMean(
        Float32Array.from(guide.colour, (byte) => -0.2 + (1.6 * byte) / 255),
        grid,
      )
    : OLD_GR + youngShare * (YOUNG_GR - OLD_GR);
  return { youngShare, gr };
}
