import type { BenchPose } from '../../@types/bench/BenchPose';

/** 60 kpc and 50 pc in model units (1 unit = 1666.7 pc). */
const FAR = 36;
const NEAR = 0.03;
/** Straight down is degenerate for the camera basis. */
const DOWN = (89.4 * Math.PI) / 180;

/**
 * Log-spaced distances to `target` (a point on an arm in the disc). `down` looks straight down
 * throughout; `disc` eases from there to a view along the disc plane at the near end.
 */
export function zoomPoses(
  target: [number, number, number],
  frames: number,
  version: 'down' | 'disc',
): BenchPose[] {
  return Array.from({ length: frames }, (_unused, i) => {
    const t = i / (frames - 1);
    const el = version === 'down' ? DOWN : DOWN * (1 - t * t * (3 - 2 * t));
    return {
      name: `${version}-${String(i).padStart(2, '0')}`,
      pose: { az: 0.5, el, dist: FAR * (NEAR / FAR) ** t, target },
    };
  });
}
