import type { RenderSettings } from '../engine/RenderSettings';

/** The tool's own looks into a frame: debug layers and the distance fade. No document holds them. */
export type DebugState = Pick<
  RenderSettings,
  | 'dustViewIntensity'
  | 'ismMapViewIntensity'
  | 'orientationViewIntensity'
  | 'orientationSigmaDerivTexels'
  | 'orientationSigmaIntegTexels'
  | 'ismMapGasWeight'
  | 'ismMapStarsWeight'
  | 'ismMapActivityWeight'
  | 'ismMapDustWeight'
  | 'ismMapSeedingViewWeight'
  | 'fadeEnabled'
  | 'fadeAnchor'
  | 'fadeApproachFullAt'
  | 'fadeApproachGoneAt'
  | 'fadeFullPx'
  | 'fadeGonePx'
>;
