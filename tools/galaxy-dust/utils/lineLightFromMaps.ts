import type { GalaxyMap } from '../../../src/@types/galaxy/GalaxyMap';
import type { GalaxyHiiRegion } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyHiiRegion';
import type { GalaxyLightGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import { guideColumnOf } from '../../../src/layers/milkyWay/field/lightGuide/utils/guideColumnOf';
import { lightGridOf } from '../../../src/layers/milkyWay/field/lightGuide/utils/lightGridOf';
import { lineLightOf } from '../../../src/layers/milkyWay/field/lightGuide/utils/lineLightOf';
import { decodeGalaxyMap } from '../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import { galaxyMapCodesOf } from '../../../src/utils/galaxy/galaxyMapCodesOf';

/** The line light of a galaxy without an H-alpha map, predicted from its young light and dust. */
export function lineLightFromMaps(
  young: GalaxyMap,
  dust: GalaxyMap,
  seed: number,
  radiusKpc: number,
): { readonly lineLight: GalaxyMap; readonly regions: readonly GalaxyHiiRegion[] } {
  const { grid } = young;
  const shape = (
    grid.kind === 'square'
      ? { grid: 'square', az: grid.size, rings: grid.size, rMin: 0 }
      : { az: grid.columns, rings: grid.rings, rMin: grid.rMin }
  ) as GalaxyLightGuide;
  const cells = lightGridOf(shape);
  const column =
    dust.grid.kind === 'polar'
      ? guideColumnOf(
          {
            bytes: Array.from(galaxyMapCodesOf(dust)),
            file: {
              az: dust.grid.columns,
              rings: dust.grid.rings,
              rMin: dust.grid.rMin,
              rMax: 1,
              max: 1,
            },
            curves: [],
          },
          cells,
        )
      : null;
  const lines = lineLightOf(
    shape,
    cells,
    decodeGalaxyMap(young, 'light'),
    column,
    seed,
    radiusKpc * 1000,
  );
  return { lineLight: encodeGalaxyMap(lines.cells, grid, 'light'), regions: lines.regions };
}
