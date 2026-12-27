import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { decodeGalaxyMap } from '../../../src/utils/galaxy/decodeGalaxyMap';
import { barGaussians } from './centreGaussians';
import { centreLightAt } from './centreLightAt';

/** Half-angle of the sectors beside the bar that give the disc's level at each radius. */
const BESIDE = (35 * Math.PI) / 180;

const median = (values: readonly number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

/**
 * The light the disc's maps hold in the shape of `bar`: fitted on the contrast along each ring
 * against the sectors beside the bar, so plain disc light is not taken for it.
 */
export function barLightInMaps(
  maps: Galaxy['maps'],
  disc: Galaxy['disc'],
  bar: Galaxy['bar'],
): number {
  const { grid } = maps.old;
  if (grid.kind !== 'polar') return 0;
  const { columns, rings, rMin } = grid;
  const old = decodeGalaxyMap(maps.old, 'light');
  const young = decodeGalaxyMap(maps.young, 'light');
  const shape = barGaussians({ ...bar, light: 1 });
  let above = 0;
  let norm = 0;
  for (let ring = 0; ring < rings; ring++) {
    const radius = rMin ** (1 - (ring + 0.5) / rings);
    const cells = Array.from({ length: columns }, (_, column) => {
      const angle = ((column + 0.5) * 2 * Math.PI) / columns;
      const cell = ring * columns + column;
      const off = Math.abs(
        Math.abs(Math.atan2(Math.sin(angle - bar.angle), Math.cos(angle - bar.angle))) -
          Math.PI / 2,
      );
      return {
        along: radius * Math.cos(angle - bar.angle),
        across: radius * Math.sin(angle - bar.angle),
        data: disc.light * ((1 - disc.youngShare) * old[cell]! + disc.youngShare * young[cell]!),
        model: centreLightAt(shape, radius * Math.cos(angle), radius * Math.sin(angle))[0],
        beside: off < BESIDE,
      };
    });
    const side = cells.filter((c) => c.beside);
    const data = median(side.map((c) => c.data));
    const model = median(side.map((c) => c.model));
    for (const c of cells) {
      if (Math.abs(c.along) > 1.1 * bar.length || Math.abs(c.across) > 2.5 * bar.width) continue;
      const contrast = c.model - model;
      above += (c.data - data) * contrast * radius ** 2;
      norm += contrast ** 2 * radius ** 2;
    }
  }
  return norm > 0 ? Math.max(0, above / norm) : 0;
}
