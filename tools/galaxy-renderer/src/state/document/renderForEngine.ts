import type { LodSettings } from '../../../@types/engine/LodSettings';
import type { RenderSettings } from '../../../@types/engine/RenderSettings';
import type { AppState } from '../../../@types/state/AppState';
import { DEFAULT_RENDER_SETTINGS } from '../../data/defaultRenderSettings';
import { mapRenderOf } from './mapRenderOf';

/** The engine's one render bag, from the picture, the debug layers and the open look. */
export function renderForEngine({ view, debug, document }: AppState): RenderSettings & LodSettings {
  const { model, field, map, sprites } = document.look;
  return {
    ...DEFAULT_RENDER_SETTINGS,
    ...view,
    ...debug,
    ...sprites.cloud,
    ...field.quality,
    analyticExposure: field.exposure,
    ...(model === 'map' && {
      ...mapRenderOf(map),
      // Field's debug views stay set for Field; Map has no sliders to undo them.
      dustViewIntensity: 0,
      ismMapViewIntensity: 0,
      orientationViewIntensity: 0,
      ismMapSeedingViewWeight: 0,
    }),
    model,
  };
}
