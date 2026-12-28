import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { decodeGalaxyMap } from '../../../src/utils/galaxy/decodeGalaxyMap';
import type { CentreGaussian } from '../@types/CentreGaussian';
import { centreLightAt } from './centreLightAt';

/** Samples of the Gaussians: rings spaced by log radius, fine enough for a nucleus. */
const RINGS = 160;
const COLUMNS = 180;
const INNERMOST = 1e-4;

/** The disc maps' light and the light of `parts` inside `reach` disc radii, seen face-on. */
export function centralLight(
  maps: Galaxy['maps'],
  disc: Galaxy['disc'],
  parts: readonly CentreGaussian[],
  reach: number,
): number {
  const { grid } = maps.old;
  if (grid.kind !== 'polar') return 0;
  const { columns, rings, rMin } = grid;
  const old = decodeGalaxyMap(maps.old, 'light');
  const young = decodeGalaxyMap(maps.young, 'light');
  let light = 0;
  let inner = 0;
  for (let ring = 0; ring < rings; ring++) {
    const outer = Math.min(reach, rMin ** (1 - (ring + 1) / rings));
    let mean = 0;
    for (let column = 0; column < columns; column++) {
      const cell = ring * columns + column;
      mean += (1 - disc.youngShare) * old[cell]! + disc.youngShare * young[cell]!;
    }
    light += disc.light * (mean / columns) * Math.max(0, outer ** 2 - inner ** 2);
    inner = Math.max(inner, outer);
  }
  const step = Math.log(reach / INNERMOST) / RINGS;
  for (let ring = 0; ring < RINGS; ring++) {
    const radius = INNERMOST * Math.exp((ring + 0.5) * step);
    let around = 0;
    for (let column = 0; column < COLUMNS; column++) {
      const angle = ((column + 0.5) * 2 * Math.PI) / COLUMNS;
      around += centreLightAt(parts, radius * Math.cos(angle), radius * Math.sin(angle))[0];
    }
    // A Gaussian's value is pi times its surface brightness.
    light += (2 * radius ** 2 * step * around) / COLUMNS;
  }
  return light;
}
