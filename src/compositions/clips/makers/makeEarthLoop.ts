/**
 * makeEarthLoop — shared builder for the forever-looping "Earth ⇄ out and
 * back" clips: open on Earth's sunlit side, dolly out to `farDistanceMpc`,
 * hold, dolly back, hold, repeat. `loop: true` (see `ClipData`) hands the
 * repeat to `clipPlayer`; this builder's only job is to make the loop point
 * invisible: identical start/end pose, yaw offset by exactly one full turn.
 * Instant-dependent factory shape as `earthFlyout` (see its header): Earth's
 * position is a function of the clock, frozen at clip start.
 */

import type { Clip } from '../../../@types/animation/Clip';
import type { ClipId } from '../../../@types/animation/ClipId';
import type { Ease } from '../../../@types/animation/Ease';
import {
  dollyTo,
  spin,
  all,
  seq,
  hold,
  hide,
} from '../../../services/engine/animation/effectHelpers';
import { earthDaysideStart } from './earthDaysideStart';

const FLIGHT_SEC = 70; // default one-leg pull-back window, same as earthFlyout
const HOLD_SEC = 4;

export function makeEarthLoop(opts: {
  id: ClipId;
  label: string;
  farDistanceMpc: number;
  hideLabels?: boolean;
  /**
   * Optional multi-leg outbound path (must end at `farDistanceMpc`); the
   * return leg mirrors it. Lets a clip crawl through a scale band — dolly
   * tweens in LOG space, so a leg's pace is its decades-per-second. Omitted:
   * one eased leg over FLIGHT_SEC.
   */
  outbound?: { toMpc: number; sec: number; ease?: Ease }[];
}): (simDays: number) => Clip {
  const { id, label, farDistanceMpc, hideLabels } = opts;
  const outbound = opts.outbound ?? [
    { toMpc: farDistanceMpc, sec: FLIGHT_SEC, ease: 'easeInOutCubic' as Ease },
  ];
  const flightSec = outbound.reduce((s, leg) => s + leg.sec, 0);
  const totalSec = flightSec * 2 + HOLD_SEC * 2;
  return function build(simDays: number): Clip {
    const start = earthDaysideStart(simDays);

    return {
      id,
      label,
      data: {
        start,
        loop: true,
        timeline: [
          ...(hideLabels ? [hide(['labels'], 0)] : []),
          all([
            seq([
              ...outbound.map((leg) => dollyTo(leg.toMpc, leg.sec, leg.ease)),
              hold(HOLD_SEC),
              // Mirror of the outbound path: each leg returns to the distance
              // the corresponding outbound leg STARTED from, so the round trip
              // retraces itself and ends exactly at the start pose.
              ...outbound
                .map((leg, i) => ({
                  toMpc: i === 0 ? start.distance : outbound[i - 1]!.toMpc,
                  sec: leg.sec,
                  ease: leg.ease,
                }))
                .reverse()
                .map((leg) => dollyTo(leg.toMpc, leg.sec, leg.ease)),
              hold(HOLD_SEC),
            ]),
            // Exactly one full turn over the WHOLE cycle: yaw(totalSec) ===
            // yaw(0) + 2π, so the loop seam is bit-for-bit invisible (pinned by
            // the seamlessness test). Linear, not eased — a constant turn rate,
            // so nothing lurches at the seam.
            spin('yaw', { by: Math.PI * 2, over: totalSec, ease: 'linear' }),
          ]),
        ],
      },
    };
  };
}
