import type { GalaxyArmCurve } from '../../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyMapKind } from '../../../../../@types/galaxy/GalaxyMapKind';
import { encodeGalaxyMap } from '../../../../../utils/galaxy/encodeGalaxyMap';
import type { GalaxyMaps } from '../../../@types/galaxy/GalaxyMaps';
import { LIGHT_MAP_MEASURED_TO } from '../../../field/lightGuide/data/lightMap.constants';

// Two cells a side: the light map's filter reads a neighbouring row.
const GRID = { kind: 'square', size: 2 } as const;
const blank = (kind: GalaxyMapKind) =>
  encodeGalaxyMap(new Float32Array(GRID.size ** 2), GRID, kind);

/**
 * The maps a document holds for a galaxy that is painted from `curves`: no light, no dust, no
 * offset in colour. They are drawn only if the painting fails.
 */
export function unpaintedMaps(curves: readonly GalaxyArmCurve[]): GalaxyMaps {
  return {
    dust: blank('light'),
    old: blank('light'),
    young: blank('light'),
    lineLight: blank('light'),
    colour: blank('colour'),
    regions: [],
    // As a measured galaxy's: the painted maps state their own edge.
    edge: { radius: LIGHT_MAP_MEASURED_TO, beyond: 'continues' },
    curves,
    file: null,
  };
}
