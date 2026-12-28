import type { SplatHeaderRenderLanes } from '../../../splats/header/@types/SplatHeaderRenderLanes';
import type { GalaxyDescription } from '../../../../../@types/galaxy/GalaxyDescription';
import type { GalaxyFieldExtra } from '../mixture/@types/GalaxyFieldExtra';
import type { GalaxyFieldTuning } from '../mixture/@types/GalaxyFieldTuning';

/**
 * Everything the field builds and draws from. The workbench fills `render` from its own knobs over
 * `FIELD_CALIBRATION.render`; the app spreads that row as is.
 */
export type FieldModelTuning = {
  /** The user's exposure knob alone. */
  readonly exposure: number;
  readonly geometry: GalaxyDescription;
  readonly seed: number;
  readonly extras: readonly GalaxyFieldExtra[];
  /** Dust off is already folded in by the caller (`withoutDustCloud`). */
  readonly field: GalaxyFieldTuning;
  readonly render: SplatHeaderRenderLanes & {
    readonly orientationSigmaDerivTexels: number;
    readonly orientationSigmaIntegTexels: number;
    /** `youngDiscFade`'s band, in fractions of the outer radius: the young tier is not drawn within `Gone` of the disc and full from `Full`. */
    readonly youngDiscFadeGone: number;
    readonly youngDiscFadeFull: number;
  };
};
