import { radToDeg } from '../../../src/utils/math/radToDeg';
import type { FlightShotFrame } from '../@types/FlightShotFrame';

/**
 * The camera looks at its target through the middle of the canvas, so a picture that wants the
 * target elsewhere is cut from a canvas reaching as far the other way. `focal` is the lens's focal
 * length as a share of the still's height.
 */
export function flightShotFrame(
  still: { width: number; height: number },
  target: readonly [number, number],
  focal: number,
): FlightShotFrame {
  const { width, height } = still;
  const above = Math.round(target[1] * height);
  const half = Math.max(above, height - above);
  return {
    canvas: { width, height: 2 * half },
    fovDeg: radToDeg(2 * Math.atan(half / (focal * height))),
    crop: { left: 0, top: half - above, width, height },
  };
}
