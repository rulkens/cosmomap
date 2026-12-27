import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';
import type { GalaxyDustPolarMap } from '../@types/GalaxyDustPolarMap';

/** Nodes a hand-drawn curve is resampled to per radian it turns, at least 8 in all. */
const NODES_PER_RADIAN = 4;
/** Half-length of the cross profile, as a share of the node's radius. */
const REACH = 0.3;
const SAMPLES = 61;

/**
 * Nodes through hand-placed points `[x, y]` (disc plane, y down, inner first), a log spiral
 * between each pair. Width is the FWHM of the column across the curve and contrast its crest over
 * the ring's mean, both read from the map as the tracer's are.
 */
export function measureHandCurve(
  points: readonly (readonly [number, number])[],
  map: GalaxyDustPolarMap,
): GalaxyCurveNode[] {
  const { az, rings, rMin, column } = map;
  const sample = (x: number, y: number): number => {
    const radius = Math.hypot(x, y);
    const ring = Math.floor(rings * (1 - Math.log(radius) / Math.log(rMin)));
    if (ring < 0 || ring >= rings) return 0;
    const turn = Math.atan2(y, x) / (2 * Math.PI);
    return column[ring * az + (Math.floor((turn - Math.floor(turn)) * az) % az)]!;
  };
  const polar: [number, number][] = [];
  for (const [x, y] of points) {
    const last = polar[polar.length - 1]?.[0] ?? 0;
    let angle = Math.atan2(y, x);
    if (polar.length) angle += 2 * Math.PI * Math.round((last - angle) / (2 * Math.PI));
    polar.push([angle, Math.hypot(x, y)]);
  }
  const path: [number, number][] = [polar[0]!];
  for (let k = 1; k < polar.length; k++) {
    const [a0, r0] = polar[k - 1]!;
    const [a1, r1] = polar[k]!;
    const steps = Math.max(
      Math.ceil(Math.abs(a1 - a0) * NODES_PER_RADIAN),
      Math.ceil(7 / (polar.length - 1)),
    );
    for (let s = 1; s <= steps; s++) {
      path.push([a0 + ((a1 - a0) * s) / steps, r0 * (r1 / r0) ** (s / steps)]);
    }
  }
  return path.map(([angle, radius], k) => {
    const at = (node: [number, number]) => [
      node[1] * Math.cos(node[0]),
      node[1] * Math.sin(node[0]),
    ];
    const [x, y] = at([angle, radius]) as [number, number];
    const [ax, ay] = at(path[Math.max(k - 1, 0)]!) as [number, number];
    const [bx, by] = at(path[Math.min(k + 1, path.length - 1)]!) as [number, number];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const normal = [-(by - ay) / length, (bx - ax) / length];
    const step = (2 * REACH * radius) / (SAMPLES - 1);
    const profile = Array.from({ length: SAMPLES }, (_, i) => {
      const t = (i - (SAMPLES - 1) / 2) * step;
      return sample(x + normal[0]! * t, y + normal[1]! * t);
    });
    const floor = [...profile].sort((a, b) => a - b)[Math.floor(SAMPLES * 0.2)]!;
    // The crest within a sixth of the profile of where the hand put it.
    const third = Math.floor(SAMPLES / 3);
    let peak = third;
    for (let i = third; i <= 2 * third; i++) if (profile[i]! > profile[peak]!) peak = i;
    const half = floor + (profile[peak]! - floor) / 2;
    let low = peak;
    let high = peak;
    while (low > 0 && profile[low - 1]! > half) low--;
    while (high < SAMPLES - 1 && profile[high + 1]! > half) high++;
    const ringMean =
      Array.from({ length: 180 }, (_, i) =>
        sample(radius * Math.cos((i * Math.PI) / 90), radius * Math.sin((i * Math.PI) / 90)),
      ).reduce((a, b) => a + b, 0) / 180;
    return {
      angle,
      radius,
      width: (high - low + 1) * step,
      contrast: Math.max(0, profile[peak]! / (ringMean || 1) - 1),
    };
  });
}
