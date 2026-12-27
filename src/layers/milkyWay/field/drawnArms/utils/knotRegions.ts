import {
  HII_KNOTS,
  HII_LF_SLOPE,
  HII_LOG_L,
  HII_SIZE_LAW,
  PREDICTED_KNOT_SHARE,
} from '../../lightGuide/data/lineLight.constants';
import type { DrawnArmsRequest } from '../@types/DrawnArmsRequest';
import { DRAWN_ARMS_YOUNG_SCALE } from '../data/drawnArms.constants';
import { armStretches } from './armStretches';
import { keyedStream } from './keyedStream';
import { normalDraw } from '../../../../../utils/random/normalDraw';

/** A stretch's regions lie about its centre: sigmas along and across the arm. */
const SPREAD_KPC = [0.25, 0.17] as const;
/** Regions between the arms. */
const LOOSE = 40;

/**
 * HII regions of a generated galaxy, as `[x, z, share, radius pc]`. Each is seeded by its arm and
 * its stretch of it, or by its number in the disc, so under a drag a region rides with its arm and
 * the others stay. `youngAt` is the young light over the disc's mean.
 */
export function knotRegions(
  request: DrawnArmsRequest,
  youngAt: (x: number, z: number) => number,
): (readonly [number, number, number, number])[] {
  const { seed, radiusKpc } = request;
  const power = 1 - HII_LF_SLOPE;
  const [from, to] = HII_LOG_L.map((log) => 10 ** (power * log));
  const [along, across] = SPREAD_KPC.map((kpc) => kpc / radiusKpc) as [number, number];
  const out: [number, number, number, number][] = [];
  /** One region at (x, z), dimmed where there is little young light. */
  const add = (x: number, z: number, random: () => number): void => {
    if (Math.hypot(x, z) >= 0.95) return;
    const drawn = Math.log10(from! + random() * (to! - from!)) / power;
    const logL = drawn + 2 * Math.log10(Math.min(1, Math.max(0.01, youngAt(x, z))));
    const size = 10 ** (HII_SIZE_LAW[0] + HII_SIZE_LAW[1] * (logL - 38));
    out.push([x, z, 10 ** (logL - 38), size * Math.exp(0.4 * normalDraw(random))]);
  };

  for (const { centre, along: way, count, random } of armStretches(request)) {
    for (let k = 0; k < count; k++) {
      const [u, v] = [along * normalDraw(random), across * normalDraw(random)];
      add(centre[0] + way[0] * u - way[1] * v, centre[1] + way[1] * u + way[0] * v, random);
    }
  }
  for (let k = 0; k < LOOSE; k++) {
    const random = keyedStream(seed, `disc hii ${k}`);
    // Even in an exponential disc's light.
    const radius = -DRAWN_ARMS_YOUNG_SCALE * Math.log((1 - random()) * (1 - random()));
    const angle = 2 * Math.PI * random();
    add(radius * Math.cos(angle), radius * Math.sin(angle), random);
  }

  const kept = out.sort((a, b) => b[2] - a[2]).slice(0, HII_KNOTS);
  const sum = kept.reduce((all, region) => all + region[2], 0);
  return kept.map(([x, z, share, size]) => [x, z, (PREDICTED_KNOT_SHARE * share) / sum, size]);
}
