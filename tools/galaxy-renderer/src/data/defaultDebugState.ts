import type { DebugState } from '../../@types/state/DebugState';
import { DEFAULT_RENDER_SETTINGS } from './defaultRenderSettings';

const d = DEFAULT_RENDER_SETTINGS;

export const DEFAULT_DEBUG_STATE: DebugState = {
  dustViewIntensity: d.dustViewIntensity,
  ismMapViewIntensity: d.ismMapViewIntensity,
  orientationViewIntensity: d.orientationViewIntensity,
  orientationSigmaDerivTexels: d.orientationSigmaDerivTexels,
  orientationSigmaIntegTexels: d.orientationSigmaIntegTexels,
  ismMapGasWeight: d.ismMapGasWeight,
  ismMapStarsWeight: d.ismMapStarsWeight,
  ismMapActivityWeight: d.ismMapActivityWeight,
  ismMapDustWeight: d.ismMapDustWeight,
  ismMapSeedingViewWeight: d.ismMapSeedingViewWeight,
  fadeEnabled: d.fadeEnabled,
  fadeAnchor: d.fadeAnchor,
  fadeApproachFullAt: d.fadeApproachFullAt,
  fadeApproachGoneAt: d.fadeApproachGoneAt,
  fadeFullPx: d.fadeFullPx,
  fadeGonePx: d.fadeGonePx,
};
