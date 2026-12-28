import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { YOUNG_GR } from '../../../src/layers/milkyWay/field/lightGuide/data/unmeasuredColour.constants';
import { oldColourOf } from '../../../src/layers/milkyWay/field/lightGuide/utils/oldColourOf';
import { decodeGalaxyMap } from '../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import { galaxyMapAreaMean } from '../../../src/utils/galaxy/galaxyMapAreaMean';

/**
 * The disc with the young light inside `fromKpc` made old, fading out to `toKpc`. The disc keeps
 * its light; each cell takes the colour its old stars already had for what moves.
 */
export function ageCentralLight(
  galaxy: Pick<Galaxy, 'disc' | 'maps' | 'radiusKpc'>,
  fromKpc: number,
  toKpc: number,
): Pick<Galaxy, 'disc' | 'maps'> {
  const { disc, maps, radiusKpc } = galaxy;
  const { grid } = maps.old;
  if (grid.kind !== 'polar') return { disc, maps };
  const { columns, rings, rMin } = grid;
  const old = decodeGalaxyMap(maps.old, 'light');
  const young = decodeGalaxyMap(maps.young, 'light');
  const colour = decodeGalaxyMap(maps.colour, 'colour');

  const nextOld = new Float32Array(old.length);
  const nextYoung = new Float32Array(old.length);
  const tint = new Float32Array(old.length);
  for (let cell = 0; cell < old.length; cell++) {
    const radius = rMin ** (1 - (Math.floor(cell / columns) + 0.5) / rings);
    const t = Math.min(1, Math.max(0, (radius * radiusKpc - fromKpc) / (toKpc - fromKpc)));
    const oldLight = (1 - disc.youngShare) * old[cell]!;
    const youngLight = disc.youngShare * young[cell]!;
    const moved = youngLight * (1 - t * t * (3 - 2 * t));
    nextOld[cell] = oldLight + moved;
    nextYoung[cell] = youngLight - moved;
    const lit = oldLight + youngLight;
    const total = disc.gr + colour[cell]!;
    const oldGr = lit > 0 ? oldColourOf(total, youngLight / lit, YOUNG_GR) : total;
    tint[cell] = lit > 0 ? total + (moved / lit) * (oldGr - YOUNG_GR) : total;
  }
  return {
    // The maps hold only shapes, their area means apart.
    disc: {
      ...disc,
      youngShare: galaxyMapAreaMean(nextYoung, grid),
      gr: galaxyMapAreaMean(tint, grid),
    },
    maps: {
      ...maps,
      old: encodeGalaxyMap(nextOld, grid, 'light', maps.old.codes instanceof Uint16Array),
      young: encodeGalaxyMap(nextYoung, grid, 'light', maps.young.codes instanceof Uint16Array),
      colour: encodeGalaxyMap(tint, grid, 'colour'),
    },
  };
}
