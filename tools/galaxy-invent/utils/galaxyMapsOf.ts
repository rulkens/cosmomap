import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyMapGrid } from '../../../src/@types/galaxy/GalaxyMapGrid';
import type { GalaxyMaps } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyMaps';
import { galaxyMapOfCodes } from '../../../src/utils/galaxy/galaxyMapOfCodes';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import type { GalaxyDustGuide } from '../../../src/layers/milkyWay/field/dustGen/@types/GalaxyDustGuide';
import { DONOR_GUIDE } from '../../../src/layers/milkyWay/field/guideDonor/data/donorGuide.constants';
import type { GalaxyLightGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import { LIGHT_MAP_MEASURED_TO } from '../../../src/layers/milkyWay/field/lightGuide/data/lightMap.constants';
import { lightGridOf } from '../../../src/layers/milkyWay/field/lightGuide/utils/lightGridOf';
import { lineLightOf } from './light/lineLightOf';

const built = new WeakMap<GalaxyLightGuide, readonly [key: readonly unknown[], maps: GalaxyMaps]>();

/**
 * A light guide and a dust column as a `Galaxy`'s maps, `curves` being the arms as they lie in
 * them. The same object while its inputs are. `at` places the HII regions of a guide that
 * measured none.
 */
export function galaxyMapsOf(
  light: GalaxyLightGuide,
  dust: GalaxyDustGuide,
  curves: readonly GalaxyArmCurve[],
  at: { readonly seed: number; readonly radiusKpc: number },
): GalaxyMaps {
  const key = [dust, curves, at.seed, at.radiusKpc];
  const held = built.get(light);
  if (held && key.every((part, i) => part === held[0][i])) return held[1];

  const { az, rings, rMin } = light;
  const grid: GalaxyMapGrid =
    light.grid === 'square'
      ? { kind: 'square', size: az }
      : { kind: 'polar', columns: az, rings, rMin };
  const young = Float32Array.from(light.young, (byte) => light.youngMax * (byte / 255) ** 2);
  const dustGrid: GalaxyMapGrid = {
    kind: 'polar',
    columns: dust.az,
    rings: dust.rings,
    rMin: DONOR_GUIDE.rMin,
  };
  const cells = lightGridOf(light);
  const lines = lineLightOf(light, cells, young, null, at.seed, at.radiusKpc * 1000);
  const maps: GalaxyMaps = {
    dust: encodeGalaxyMap(dust.column, dustGrid, 'light'),
    // A guide's cells are bytes of the same law, and only their shape is kept.
    old: galaxyMapOfCodes(light.old, grid),
    young: galaxyMapOfCodes(light.young, grid),
    lineLight: encodeGalaxyMap(lines.cells, grid, 'light'),
    colour: light.colour
      ? galaxyMapOfCodes(light.colour, grid)
      : encodeGalaxyMap(new Float32Array(young.length), grid, 'colour'),
    regions: lines.regions,
    edge: { radius: LIGHT_MAP_MEASURED_TO, beyond: 'continues' },
    curves,
    file: null,
  };
  built.set(light, [key, maps]);
  return maps;
}
