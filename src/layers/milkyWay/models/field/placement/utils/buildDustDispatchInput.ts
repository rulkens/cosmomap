import { ensureBufferBytes } from '../../../../../../services/gpu/resources/ensureBufferBytes';
import type { GalaxyDescription } from '../../../../../../@types/galaxy/GalaxyDescription';
import type { FieldStageContext } from '../../stages/@types/FieldStageContext';
import { ISM_MAP_RINGS } from '../../ismMap/data/ismMapRings';
import type { PlaceDustBudget } from '../@types/PlaceDustBudget';
import type { PlaceDustDispatchInput } from '../@types/PlaceDustDispatchInput';
import { ismMapGridRadiusOrDefault } from '../../ismMap/utils/ismMapGridRadiusOrDefault';
import { ismTexture } from '../../ismMap/resident/utils/ismTexture';
import { ISM_MAP_AZ } from '../../ismMap/data/ismMapAz';

/** The `place:dust` stage's dispatch input. */
export function buildDustDispatchInput(
  ctx: FieldStageContext,
  geo: GalaxyDescription,
  budget: PlaceDustBudget,
): PlaceDustDispatchInput {
  const grid = ismMapGridRadiusOrDefault(geo);
  return {
    seed: ctx.input.seed,
    budget,
    dustOffset: ctx.model.fieldPack.counts.emission,
    generatorIsFluid: ctx.input.fieldTuning.ismMap.generator === 'fluid',
    grid: { rings: ISM_MAP_RINGS, az: ISM_MAP_AZ, rMin: grid.rMin, rMax: grid.rMax },
    warp: {
      warpStrength: geo.warpStrength,
      warpTwist: geo.warpTwist,
      warpStartRadius: geo.warpStartRadius,
      outerRadius: geo.outerRadius,
    },
    ringMeansBuffer: ctx.ism.resources.ringMeans,
    ismMapTexture: ismTexture(ctx.ism, 'map'),
    orientationTexture: ismTexture(ctx.ism, 'orientation'),
    fieldCompsBuffer: ensureBufferBytes(ctx.device, ctx.field.resources.fieldComps, 0),
  };
}
