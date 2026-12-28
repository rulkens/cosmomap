import type { GalaxyLightGrid } from '../../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGrid';
import type { GalaxyLightGuide } from '../../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import type { GalaxyLineLight } from '../../@types/GalaxyLineLight';
import {
  HII_KNOTS,
  PREDICTED_LINE_POWERS,
} from '../../../../src/layers/milkyWay/field/lightGuide/data/lineLight.constants';
import { predictedRegions } from './predictedRegions';

/**
 * A galaxy's line light from its guide: measured (`ha`, `hii`) where it was baked in, else
 * predicted from young light and `column`. `outerRadiusPc` sizes the groups of predicted regions.
 */
export function lineLightOf(
  guide: GalaxyLightGuide | Pick<GalaxyLightGuide, 'ha' | 'hii'>,
  grid: GalaxyLightGrid,
  young: Float32Array,
  column: Float32Array | null,
  seed: number,
  outerRadiusPc: number,
): GalaxyLineLight {
  const { columns } = grid;
  const [youngPower, columnPower] = PREDICTED_LINE_POWERS;
  const gas = guide.ha
    ? Float32Array.from(guide.ha, (byte) => (byte / 255) ** 2)
    : young.map((value, cell) => value ** youngPower * (column ? column[cell]! ** columnPower : 1));
  const area = (cell: number) => grid.cellArea(Math.floor(cell / columns));
  const total = gas.reduce((sum, value, cell) => sum + value * area(cell), 0);

  let regions: GalaxyLineLight['regions'] = [];
  if (guide.hii) {
    regions = guide.hii
      .slice(0, HII_KNOTS)
      .map(([x, z, share, radiusPc]) => ({ x, z, share, radiusPc }));
  } else if (total > 0) {
    regions = predictedRegions(grid, young, column, gas, seed, outerRadiusPc);
  }

  const rest = 1 - regions.reduce((sum, region) => sum + region.share, 0);
  return { cells: gas.map((value) => (total > 0 ? (rest * value) / total : 0)), regions };
}
