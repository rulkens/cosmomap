import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { decodeGalaxyMap } from '../../../src/utils/galaxy/decodeGalaxyMap';

/** The m = 2 phase of the disc's light inside `radius`: where a bar nobody measured lies. */
export function barAngleOfMaps(maps: Galaxy['maps'], radius: number): number {
  const { grid } = maps.old;
  if (grid.kind !== 'polar') return 0;
  const { columns, rings, rMin } = grid;
  const old = decodeGalaxyMap(maps.old, 'light');
  let cos = 0;
  let sin = 0;
  for (let ring = 0; ring < rings; ring++) {
    const at = rMin ** (1 - (ring + 0.5) / rings);
    // Outside the bulge's own round light, inside the bar.
    if (at < radius / 4 || at > radius) continue;
    for (let column = 0; column < columns; column++) {
      const turn = (2 * (column + 0.5) * 2 * Math.PI) / columns;
      const light = old[ring * columns + column]! * at ** 2;
      cos += light * Math.cos(turn);
      sin += light * Math.sin(turn);
    }
  }
  return Math.atan2(sin, cos) / 2;
}
