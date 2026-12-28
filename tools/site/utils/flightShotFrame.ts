import { radToDeg } from '../../../src/utils/math/radToDeg';
import type { FlightShotFrame } from '../@types/FlightShotFrame';

/**
 * The camera looks at its target through the middle of the canvas, so a picture that wants the
 * target elsewhere is cut from a canvas reaching as far the other way. `focal` is the lens's focal
 * length as a share of the still's height; `scale` grows the picture about the target at the same
 * pixel scale (a wider lens on a larger canvas), which is what keeps a cut-out on its still.
 */
export function flightShotFrame(
  still: { width: number; height: number },
  target: readonly [number, number],
  focal: number,
  scale = 1,
): FlightShotFrame {
  const width = Math.round(still.width * scale);
  const height = Math.round(still.height * scale);
  const above = Math.round(target[1] * height);
  const half = Math.max(above, height - above);
  return {
    canvas: { width, height: 2 * half },
    fovDeg: radToDeg(2 * Math.atan(half / (focal * still.height))),
    crop: { left: 0, top: half - above, width, height },
  };
}
