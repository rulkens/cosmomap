/**
 * FieldHostTuning — everything the field host builds from, as one full value:
 * `setTuning` replaces it, and the renderer's identity keys make an unchanged
 * section free. The tool fills `render` from its own knobs over
 * `FIELD_CALIBRATION.render`; the app spreads that row as is.
 */
import type { FieldHeaderRenderLanes } from '../../../../splats/header/@types/FieldHeaderRenderLanes';
import type { GalaxyDescription } from '../../../../../../@types/galaxy/GalaxyDescription';
import type { GalaxyFieldExtra } from '../../mixture/@types/GalaxyFieldExtra';
import type { GalaxyFieldTuning } from '../../mixture/@types/GalaxyFieldTuning';

export type FieldHostTuning = {
  readonly geometry: GalaxyDescription;
  readonly seed: number;
  readonly extras: readonly GalaxyFieldExtra[];
  /** Dust off is already folded in by the caller (`withoutDustCloud`). */
  readonly field: GalaxyFieldTuning;
  readonly render: FieldHeaderRenderLanes & {
    readonly orientationSigmaDerivTexels: number;
    readonly orientationSigmaIntegTexels: number;
    /** `youngDiscFade`'s band, in fractions of the outer radius: the young tier is not drawn within `Gone` of the disc and full from `Full`. */
    readonly youngDiscFadeGone: number;
    readonly youngDiscFadeFull: number;
  };
};
