import type { MapDustNumbers } from '../@types/MapDustNumbers';
import type { FieldDustLayer } from '../../render/@types/FieldDustLayer';
import { MAG_PER_TAU } from '../../dust/data/generatedDustAv.constants';
import {
  ISM_MAP_DUST_WINDOW_LEVEL_STEP_PC,
  ISM_MAP_DUST_WINDOW_SPAN_PC,
} from '../../ismMap/data/ismMapDustWindow.constants';
import { mapDustHeightOf } from '../../dust/utils/mapDustHeightOf';
import { pcToUnits } from '../../mixture/utils/pcToUnits';
import { unitsOfKpc } from '../../../../../utils/galaxy/unitsOfKpc';

/** The map-read dust layer of a galaxy's numbers over its textures. */
export function mapDustLayerOf(
  { meanAv, height, warp, radiusKpc }: MapDustNumbers,
  textures: Pick<FieldDustLayer, 'column' | 'shape' | 'window'>,
): FieldDustLayer {
  const outerRadius = unitsOfKpc(radiusKpc);
  // Real parsecs: cloud sizes are the same in a large galaxy as in a small one.
  const pcPerUnit = 1 / pcToUnits(1);
  return {
    values: {
      rMax: outerRadius,
      meanColumnTau: meanAv / MAG_PER_TAU,
      height: mapDustHeightOf({ height, radiusKpc }),
      warpStrength: warp.height / 0.4,
      warpTwist: warp.twist,
      warpStartRadius: warp.start * outerRadius,
      windowRadius: 0,
      windowCell: ISM_MAP_DUST_WINDOW_SPAN_PC / textures.window.width / pcPerUnit,
      windowLevelStep: ISM_MAP_DUST_WINDOW_LEVEL_STEP_PC / 125,
    },
    pcPerUnit,
    ...textures,
  };
}
