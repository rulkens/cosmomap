import type { ArmStretch } from '../@types/ArmStretch';
import type { DrawnArmsRequest } from '../@types/DrawnArmsRequest';
import {
  DRAWN_ARMS_COUNT_CDF,
  DRAWN_ARMS_LEAST_STEP,
  DRAWN_ARMS_STRETCH_KPC,
  DRAWN_ARMS_STRETCH_SPREAD,
  DRAWN_ARMS_STRETCH_YOUNG,
} from '../data/drawnArms.constants';
import { keyedStream } from './keyedStream';
import { normalDraw } from '../../../../../utils/random/normalDraw';
import { splineKnots } from './splineKnots';

/**
 * Every arm cut into stretches from its inner end, each seeded by its arm and its place along it,
 * so under a drag a complex rides with its arm and the others stay.
 */
export function armStretches({ arms, seed, radiusKpc }: DrawnArmsRequest): ArmStretch[] {
  const step = DRAWN_ARMS_STRETCH_KPC / radiusKpc;
  // A radius under 0 would never reach the arm's end, and a huge one all but never.
  if (!(step >= DRAWN_ARMS_LEAST_STEP)) return [];
  return arms.flatMap(({ id, nodes }) => {
    const knots = splineKnots(nodes);
    if (!knots) return [];
    const xs = knots.a.map((a, i) => Math.exp(knots.u[i]!) * Math.cos(a));
    const zs = knots.a.map((a, i) => Math.exp(knots.u[i]!) * Math.sin(a));
    const out: ArmStretch[] = [];
    let start = 0;
    let place = 0;
    for (let i = 1; i < xs.length; i++) {
      const [ex, ez] = [xs[i]! - xs[i - 1]!, zs[i]! - zs[i - 1]!];
      const length = Math.hypot(ex, ez);
      for (; (place + 0.5) * step < start + length; place++) {
        const random = keyedStream(seed, `${id} hii ${place}`);
        const drawn = random();
        const count = DRAWN_ARMS_COUNT_CDF.findIndex((chance) => drawn < chance);
        const t = ((place + random()) * step - start) / length;
        const young = DRAWN_ARMS_STRETCH_YOUNG[count === 0 ? 0 : count < 3 ? 1 : 2];
        const own = keyedStream(seed, `${id} complex ${place}`);
        out.push({
          centre: [xs[i - 1]! + ex * t, zs[i - 1]! + ez * t],
          along: [ex / length, ez / length],
          count,
          gain: young * Math.exp(DRAWN_ARMS_STRETCH_SPREAD * normalDraw(own)),
          random,
        });
      }
      start += length;
    }
    return out;
  });
}
