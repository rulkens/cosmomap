import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';
import type { FieldSliceCounts } from '../../@types/FieldSliceCounts';
import type { GalaxyLightMap } from '../../lightGuide/@types/GalaxyLightMap';
import type { HiiSegment } from '../../starFormation/@types/HiiSegment';
import type { MapBrightnessPart } from './MapBrightnessPart';
import type { MapDustInputs } from './MapDustInputs';
import type { MapDustNumbers } from './MapDustNumbers';

/**
 * Map's derived half as plain data. An output keeps its object identity until its own inputs move,
 * so stage keys comparing outputs with `Object.is` stay quiet across an unrelated edit.
 */
export type MapModel = {
  /** The galaxy's light read from a map, the splats beside it. */
  readonly lightMap: GalaxyLightMap | null;
  /** What the exposure is read from as the view moves. */
  readonly brightness: readonly MapBrightnessPart[];
  /** What the dust network reads, and the dust layer's numbers. */
  readonly dust: MapDustInputs;
  readonly dustNumbers: MapDustNumbers;
  readonly extinctionRgb: Vec3;
  readonly halo: { readonly packed: Float32Array; readonly counts: FieldSliceCounts };
  readonly knots: { readonly packed: Float32Array; readonly segments: readonly HiiSegment[] };
};
