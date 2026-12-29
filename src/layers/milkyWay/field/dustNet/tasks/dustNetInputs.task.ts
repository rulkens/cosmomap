import { MAP_DUST_R_MIN } from '../../mapModel/data/mapDustGrid.constants';
import type { MapDustInputs } from '../../mapModel/@types/MapDustInputs';
import { decodeGalaxyMap } from '../../../../../utils/galaxy/decodeGalaxyMap';
import { galaxyMapAreaMean } from '../../../../../utils/galaxy/galaxyMapAreaMean';
import { DONOR_GUIDE } from '../../guideDonor/data/donorGuide.constants';
import { ISM_MAP_AZ } from '../../ismMap/data/ismMapAz';
import { ISM_MAP_RINGS } from '../../ismMap/data/ismMapRings';
import type { DustNetInputs } from '../@types/DustNetInputs';
import { dustNetInputsOf } from '../utils/dustNetInputsOf';
import { polarOfSquare } from '../utils/polarOfSquare';
import { netGridOfPolar } from '../utils/netGridOfPolar';

/**
 * A galaxy's dust map is already the guide, in outer radii. Readies it for the refiner: hundreds
 * of ms for some galaxies. A polar map at the ISM map's size is a measured column, finished: no
 * network, and it is its own guide. An empty map is finished too: the network answers zeros with
 * zeros. A polar map of another shape is first put on a grid the refiner can double to it. A
 * square map is a drawn galaxy's finished dust: it is resampled to the network's output cells, and
 * the guide only serves the look's network-off view.
 */
export function dustNetInputs({ dust, seed, radiusKpc }: MapDustInputs): DustNetInputs {
  const map = decodeGalaxyMap(dust, 'light');
  let { az, rings, rMin }: { az: number; rings: number; rMin: number } = DONOR_GUIDE;
  let guide = map;
  let column: Float32Array<ArrayBuffer> | undefined;
  if (dust.grid.kind === 'polar') {
    rMin = dust.grid.rMin;
    ({ az, rings, map: guide } = netGridOfPolar(map, dust.grid.columns, dust.grid.rings));
  } else {
    const grid = { kind: 'polar', columns: az, rings, rMin } as const;
    const coarse = polarOfSquare(map, az, rings, rMin);
    const mean = galaxyMapAreaMean(coarse, grid) || 1;
    guide = coarse.map((value) => value / mean);
    column = polarOfSquare(map, ISM_MAP_AZ, rings * (ISM_MAP_AZ / az), rMin).map(
      (value) => value / mean,
    );
  }
  const inputs = dustNetInputsOf({
    guide: { az, rings, column: guide },
    rMin,
    rMax: 1,
    seed,
    radiusKpc,
    gridMin: MAP_DUST_R_MIN,
    gridMax: 1,
    outerRadius: 1,
  });
  if (dust.grid.kind === 'polar' && az === ISM_MAP_AZ) return { ...inputs, column: inputs.guide };
  if (map.every((value) => value === 0)) {
    return { ...inputs, column: new Float32Array(ISM_MAP_AZ * ISM_MAP_RINGS) };
  }
  return column ? { ...inputs, column } : inputs;
}
