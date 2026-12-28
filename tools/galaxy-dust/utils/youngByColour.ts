import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import {
  OLD_BLUEST_GR,
  YOUNG_GR,
} from '../../../src/layers/milkyWay/field/lightGuide/data/unmeasuredColour.constants';
import { decodeGalaxyMap } from '../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import { galaxyMapAreaMean } from '../../../src/utils/galaxy/galaxyMapAreaMean';
import { greenShareOf } from '../../../src/utils/galaxy/greenShareOf';
import { mapOnGrid } from './mapOnGrid';

/**
 * The disc with every cell's light that is bluer than an old disc can be counted as young: as
 * much moves from old to young as leaves the rest at `OLD_BLUEST_GR`. A cell keeps its light and
 * its colour, and no cell loses young light a picture saw there.
 */
export function youngByColour(
  disc: Pick<Galaxy['disc'], 'youngShare' | 'gr'>,
  maps: Pick<Galaxy['maps'], 'old' | 'young' | 'colour'>,
): {
  readonly disc: Pick<Galaxy['disc'], 'youngShare'>;
  readonly maps: Pick<Galaxy['maps'], 'old' | 'young' | 'colour'>;
} {
  // The finer grid of the two, which the renderer reads all three on.
  const oldMap = mapOnGrid(maps.old, maps.young.grid);
  const { grid } = oldMap;
  const old = decodeGalaxyMap(oldMap, 'light');
  const young = decodeGalaxyMap(mapOnGrid(maps.young, grid), 'light');
  const colourMap = mapOnGrid(maps.colour, grid);
  const colour = decodeGalaxyMap(colourMap, 'colour');
  const bluest = greenShareOf(OLD_BLUEST_GR);
  const span = greenShareOf(YOUNG_GR) - bluest;

  let moved = false;
  const nextOld = new Float32Array(old.length);
  const nextYoung = new Float32Array(old.length);
  for (let cell = 0; cell < old.length; cell++) {
    const stated = disc.youngShare * young[cell]!;
    const lit = (1 - disc.youngShare) * old[cell]! + stated;
    const excess = (greenShareOf(disc.gr + colour[cell]!) - bluest) / span;
    nextYoung[cell] = Math.max(stated, lit * Math.min(1, excess));
    nextOld[cell] = lit - nextYoung[cell]!;
    // Past the maps' own byte steps.
    moved ||= nextYoung[cell]! - stated > 1e-3 * lit;
  }
  if (!moved) return { disc: { youngShare: disc.youngShare }, maps };
  // The maps hold only shapes, their area means apart.
  const youngMean = galaxyMapAreaMean(nextYoung, grid);
  return {
    disc: { youngShare: youngMean / (youngMean + galaxyMapAreaMean(nextOld, grid)) },
    maps: {
      old: encodeGalaxyMap(nextOld, grid, 'light', maps.old.codes instanceof Uint16Array),
      young: encodeGalaxyMap(nextYoung, grid, 'light', maps.young.codes instanceof Uint16Array),
      colour: colourMap,
    },
  };
}
