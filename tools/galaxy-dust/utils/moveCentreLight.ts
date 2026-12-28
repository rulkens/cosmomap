import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { decodeGalaxyMap } from '../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import { galaxyMapAreaMean } from '../../../src/utils/galaxy/galaxyMapAreaMean';
import type { CentreGaussian } from '../@types/CentreGaussian';
import { centreLightAt } from './centreLightAt';

/** A ring's light the move never digs below: its own level between the arms. */
const FLOOR_QUANTILE = 0.25;

/**
 * The disc's maps with `back` returned to them and `out` taken out, where the bulge and bar change
 * after the maps were made. A map holds only the shape, so no amount moves; the colour follows the
 * light that moved. `old` is the old stars' disc light afterwards, `taken` what `out` really got.
 */
export function moveCentreLight(
  maps: Galaxy['maps'],
  before: Galaxy['disc'],
  back: readonly CentreGaussian[],
  out: readonly CentreGaussian[],
): {
  readonly maps: Galaxy['maps'];
  readonly gr: number;
  readonly old: number;
  readonly taken: number;
} {
  const { grid } = maps.old;
  if (grid.kind !== 'polar') {
    return { maps, gr: before.gr, old: before.light * (1 - before.youngShare), taken: 0 };
  }
  const { columns, rings, rMin } = grid;
  const old = decodeGalaxyMap(maps.old, 'light');
  const young = decodeGalaxyMap(maps.young, 'light');
  const colour = decodeGalaxyMap(maps.colour, 'colour');

  // Surface brightness times pi: a map of mean 1 over the unit disc holds light / pi.
  const oldLight = before.light * (1 - before.youngShare);
  const youngLight = before.light * before.youngShare;
  const moved = new Float32Array(old.length);
  const tint = new Float32Array(old.length);
  const given = new Float32Array(old.length);
  for (let ring = 0; ring < rings; ring++) {
    const radius = rMin ** (1 - (ring + 0.5) / rings);
    const cells = Array.from({ length: columns }, (_, column) => {
      const angle = ((column + 0.5) * 2 * Math.PI) / columns;
      const x = radius * Math.cos(angle);
      const z = radius * Math.sin(angle);
      const [backLight, backFlux] = centreLightAt(back, x, z);
      const [outLight, outFlux] = centreLightAt(out, x, z);
      return { backLight, backFlux, outLight, outFlux };
    });
    const held = cells.map((c, column) => oldLight * old[ring * columns + column]! + c.backLight);
    const floor = [...held].sort((a, b) => a - b)[Math.floor(columns * FLOOR_QUANTILE)]!;
    cells.forEach(({ backLight, backFlux, outLight, outFlux }, column) => {
      const cell = ring * columns + column;
      const next = Math.max(held[column]! - outLight, Math.min(held[column]!, floor));
      const removed = held[column]! - next;
      const light = oldLight * old[cell]! + youngLight * young[cell]!;
      const total = light + backLight - removed;
      const flux =
        light * (before.gr + colour[cell]!) +
        backFlux -
        (outLight > 0 ? (removed * outFlux) / outLight : 0);
      moved[cell] = next;
      given[cell] = removed;
      tint[cell] = total > 0 ? flux / total : before.gr + colour[cell]!;
    });
  }
  return {
    maps: {
      ...maps,
      old: encodeGalaxyMap(moved, grid, 'light', maps.old.codes instanceof Uint16Array),
      colour: encodeGalaxyMap(tint, grid, 'colour'),
    },
    gr: galaxyMapAreaMean(tint, grid),
    old: galaxyMapAreaMean(moved, grid),
    taken: galaxyMapAreaMean(given, grid),
  };
}
