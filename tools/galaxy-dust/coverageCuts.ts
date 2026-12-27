import type { GalaxyCurve } from '../../src/@types/galaxy/GalaxyCurve';

/**
 * Curve ends where the arm goes on out of the observed sky: a short step beyond the end, along
 * the curve's own course, is uncovered or past the map's edge.
 */
export function coverageCuts(
  curves: readonly GalaxyCurve[],
  grid: { az: number; rings: number; rMin: number; rMax: number },
  covered: ArrayLike<number>,
): { curve: number; end: 'start' | 'end' }[] {
  const { az, rings, rMin, rMax } = grid;
  const REACH = 0.2; // radians along the curve: the tracer's coverage margin and a little more
  const isCovered = (angle: number, radius: number): boolean => {
    const ring = Math.floor((Math.log(radius / rMin) / Math.log(rMax / rMin)) * rings);
    if (ring >= rings) return false;
    const turn = angle / (2 * Math.PI);
    const column = Math.floor((turn - Math.floor(turn)) * az);
    return Boolean(covered[Math.max(0, ring) * az + column]);
  };
  return curves.flatMap(({ nodes }, curve) =>
    (['start', 'end'] as const).flatMap((end) => {
      const tip = nodes[end === 'start' ? 0 : nodes.length - 1]!;
      const back =
        nodes[end === 'start' ? Math.min(6, nodes.length - 1) : Math.max(0, nodes.length - 7)]!;
      const run = tip.angle - back.angle;
      const growth = run === 0 ? 0 : Math.log(tip.radius / back.radius) / run;
      const step = Math.sign(run) * REACH;
      const outside = [0.5, 1].some(
        (f) => !isCovered(tip.angle + step * f, tip.radius * Math.exp(growth * step * f)),
      );
      return outside ? [{ curve, end }] : [];
    }),
  );
}
