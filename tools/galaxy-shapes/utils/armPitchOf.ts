import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';

/** Median pitch angle, degrees, of least-squares log spirals through the curves; null without one. */
export function armPitchOf(curves: readonly GalaxyCurve[]): number | null {
  const pitches = curves
    .filter((curve) => curve.nodes.length > 4)
    .map(({ nodes }) => {
      const mean = (values: number[]): number =>
        values.reduce((sum, v) => sum + v, 0) / values.length;
      const angle = nodes.map((node) => node.angle);
      const logR = nodes.map((node) => Math.log(node.radius));
      const [a, r] = [mean(angle), mean(logR)];
      const slope =
        angle.reduce((sum, v, i) => sum + (v - a) * (logR[i]! - r), 0) /
        angle.reduce((sum, v) => sum + (v - a) ** 2, 0);
      return (Math.atan(Math.abs(slope)) * 180) / Math.PI;
    })
    .filter(Number.isFinite)
    .sort((x, y) => x - y);
  return pitches.length ? pitches[pitches.length >> 1]! : null;
}
