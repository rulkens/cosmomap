import type { GalaxyBulgeShell } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyBulgeShell';

/** Halvings of the bracket: past a float's precision. */
const STEPS = 60;

/** The radius holding half the light of concentric round Gaussians seen along their axis. */
export function bulgeHalfLightRadius(
  shells: readonly Pick<GalaxyBulgeShell, 'sigma' | 'share'>[],
): number {
  const total = shells.reduce((sum, { share }) => sum + share, 0);
  let low = 0;
  // A 2D Gaussian holds half its light inside 1.18 sigma.
  let high = 2 * Math.max(...shells.map(({ sigma }) => sigma));
  for (let step = 0; step < STEPS; step++) {
    const radius = (low + high) / 2;
    const held = shells.reduce(
      (sum, { sigma, share }) =>
        sum + share * (1 - Math.exp(-(radius * radius) / (2 * sigma ** 2))),
      0,
    );
    if (held < total / 2) low = radius;
    else high = radius;
  }
  return (low + high) / 2;
}
