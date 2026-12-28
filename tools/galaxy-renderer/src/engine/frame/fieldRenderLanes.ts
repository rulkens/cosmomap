/**
 * fieldRenderLanes — the field tuning's render section from the tool's own
 * knobs: every lane `FIELD_CALIBRATION.render` holds neutral, here set from
 * the tool's sliders, debug views and seeding view.
 */
import type { FieldModelTuning } from '../../../../../src/layers/milkyWay/models/field/@types/FieldModelTuning';
import type { IsmMapSeedingLanes } from '../../../../../src/layers/milkyWay/splats/header/@types/IsmMapSeedingLanes';
import type { ToolFrameView } from './deriveFrameView';
import type { RenderSettings } from '../../../@types/engine/RenderSettings';

export function fieldRenderLanes(
  render: RenderSettings,
  views: Pick<ToolFrameView, 'debugViews' | 'galaxyWeight'>,
  ismMapSeeding: IsmMapSeedingLanes,
): FieldModelTuning['render'] {
  return {
    hiiNearFadeStart: render.hiiNearFadeStart,
    hiiNearFadeEnd: render.hiiNearFadeEnd,
    starGrainWarpAmp: render.starGrainWarpAmp,
    cutFloor: render.cutFloor,
    starGrainFeatureScaleNear: render.starGrainFeatureScaleNear,
    starGrainFeatureScaleFar: render.starGrainFeatureScaleFar,
    orientationSigmaDerivTexels: render.orientationSigmaDerivTexels,
    orientationSigmaIntegTexels: render.orientationSigmaIntegTexels,
    youngDiscFadeGone: render.youngDiscFadeGone,
    youngDiscFadeFull: render.youngDiscFadeFull,
    debugViews: views.debugViews,
    galaxyWeight: views.galaxyWeight,
    ismMapChannels: {
      gasWeight: render.ismMapGasWeight,
      starsWeight: render.ismMapStarsWeight,
      activityWeight: render.ismMapActivityWeight,
      dustWeight: render.ismMapDustWeight,
    },
    ismMapSeeding,
  };
}
