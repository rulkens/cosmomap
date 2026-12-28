import type { FieldStage } from '../../stages/@types/FieldStage';
import type { MapStageContext } from '../@types/MapStageContext';
import type { MapStageName } from '../@types/MapStageName';
import { uploadFieldComps } from '../../utils/uploadFieldComps';
import { unitsOfKpc } from '../../../../../utils/galaxy/unitsOfKpc';
import { writeLightMap } from '../../render/jobs/writeLightMap';
import { dispatchDustShapeBake } from '../../ismMap/render/dustColumn/dispatchDustShapeBake';
import { dispatchDustColumnBake } from '../../ismMap/render/dustColumn/dispatchDustColumnBake';
import { ismDustShape } from '../../ismMap/resident/utils/ismDustShape';
import { pcToUnits } from '../../mixture/utils/pcToUnits';
import { mapDustHeightOf } from '../../dust/utils/mapDustHeightOf';
import { discEndOf } from '../../lightGuide/utils/discEndOf';
import { MAP_DUST_R_MIN } from './mapDustGrid.constants';
import { writeIsmMapGrid } from '../../ismMap/utils/writeIsmMapGrid';
import { clearIsmMapOutput } from '../../ismMap/utils/clearIsmMapOutput';
import { ismTexture } from '../../ismMap/resident/utils/ismTexture';
import { dispatchDustNetWrite } from '../../dustNet/render/dispatch/dispatchDustNetWrite';
import { dispatchRingMeans } from '../../ismMap/render/dispatch/dispatchRingMeans';

/** Past here the light was not measured and the dust fades with it. */
const measuredTo = ({ galaxy }: MapStageContext['input']): number | undefined =>
  galaxy.maps.edge.beyond === 'fades' ? galaxy.maps.edge.radius : undefined;

/**
 * Map's effect table: the network's dust column and what reads it, then the uploads. Table order is
 * the schedule, as in `GALAXY_FIELD_STAGES`.
 */
export const MAP_STAGES: readonly FieldStage<MapStageContext, MapStageName>[] = [
  {
    name: 'ismMap',
    phase: 'sync',
    after: [],
    // Only what `run` reads: an edit that only moves a uniform (the stars' size) must not bake.
    key: (ctx) => [
      ctx.input.galaxy.radiusKpc,
      ctx.input.look.network,
      ctx.input.look.dustDetail,
      ctx.input.look.dustContrast,
      measuredTo(ctx.input),
      ctx.dust?.column,
    ],
    run: ({ ism, input, dust }, encoder) => {
      const rMax = unitsOfKpc(input.galaxy.radiusKpc);
      const grid = { rMin: MAP_DUST_R_MIN * rMax, rMax };
      writeIsmMapGrid(ism, grid);
      if (!dust) {
        // Until the first column lands: a map with no dust, never another generator's pattern.
        // Map reads the map alone, never the blur and cartesian bakes made off it.
        clearIsmMapOutput(ism, ['map']);
      } else {
        const pass = encoder.beginComputePass({ label: 'galaxy:dustNetWrite' });
        const map = ismTexture(ism, 'map').createView();
        const end = discEndOf(measuredTo(input));
        dispatchDustNetWrite(pass, dust.net, dust.column, map, input.look, end);
        pass.end();
      }
      // The column bake divides by these.
      const means = encoder.beginComputePass({ label: 'galaxy:ismMapRingMeans' });
      dispatchRingMeans(means, ism);
      means.end();
      return { ismMapGrid: grid };
    },
  },
  {
    name: 'bake:dustColumn',
    phase: 'sync',
    after: ['ismMap'],
    key: () => [],
    run: ({ ism, map }, encoder) => {
      const pass = encoder.beginComputePass({ label: 'galaxy:dustColumnBake' });
      dispatchDustColumnBake(pass, map.column, ism);
      pass.end();
    },
  },
  {
    name: 'bake:dustShape',
    phase: 'sync',
    after: ['bake:dustColumn'],
    key: (ctx) => [
      mapDustHeightOf(ctx.model.dustNumbers),
      ctx.input.look.dustDetail,
      // Another size is another texture, and an empty one.
      ismDustShape(ctx.map.column),
    ],
    run: ({ ism, input, model, map }, encoder) => {
      const height = mapDustHeightOf(model.dustNumbers);
      // Real parsecs: cloud sizes go by the galaxy's real size.
      // A look that takes no invented detail from the map takes none from the height recipe.
      const clumping = Math.min(input.look.dustDetail, 1);
      const rMax = unitsOfKpc(input.galaxy.radiusKpc);
      const pcPerUnit = 1 / pcToUnits(1);
      dispatchDustShapeBake(encoder, map.column, ism, rMax, height, pcPerUnit, clumping);
    },
  },
  {
    name: 'upload:field',
    phase: 'sync',
    after: [],
    key: (ctx) => [ctx.model.halo],
    run: (ctx) => uploadFieldComps(ctx, ctx.field.resources.fieldComps, ctx.model.halo.packed),
  },
  {
    name: 'upload:hii',
    phase: 'sync',
    after: [],
    key: (ctx) => [ctx.model.knots],
    run: (ctx) => uploadFieldComps(ctx, ctx.field.resources.hiiComps, ctx.model.knots.packed),
  },
  {
    name: 'upload:light',
    phase: 'sync',
    after: [],
    key: (ctx) => [ctx.model.lightMap],
    run: (ctx) => {
      if (ctx.model.lightMap) void writeLightMap(ctx.map.draw, ctx.model.lightMap);
    },
  },
];
