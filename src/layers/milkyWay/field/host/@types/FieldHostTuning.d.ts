/**
 * FieldHostTuning — everything the field host builds from, as one full value:
 * `setTuning` replaces it, and the renderer's identity keys make an unchanged
 * section free. The tool fills `render` from its own knobs over
 * `FIELD_CALIBRATION.render`; the app spreads that row as is.
 */
import type { Galaxy } from '../../../@types/galaxy/Galaxy';
import type { MapLook } from '../../../document/@types/look/MapLook';
import type { GalaxyModelName } from '../../../@types/GalaxyModelName';
import type { DebugViewWeights } from '../../header/@types/DebugViewWeights';
import type { FieldHeaderRenderLanes } from '../../header/@types/FieldHeaderRenderLanes';
import type { GalaxyDescription } from '../../../../../@types/galaxy/GalaxyDescription';
import type { GalaxyFieldExtra } from '../../mixture/@types/GalaxyFieldExtra';
import type { GalaxyFieldTuning } from '../../mixture/@types/GalaxyFieldTuning';
import type { IsmMapChannelWeights } from '../../header/@types/IsmMapChannelWeights';
import type { IsmMapSeedingLanes } from '../../header/@types/IsmMapSeedingLanes';

export type FieldHostTuning = {
  readonly geometry: GalaxyDescription;
  readonly seed: number;
  /** The galaxy Map draws; its sizes are also `geometry`'s. Null for Field. */
  readonly galaxy?: Galaxy | null;
  /** Map's dust controls; null for Field. */
  readonly mapLook?: MapLook | null;
  /** `map` draws the dust from the ISM map's column per pixel (`dustMapLayer/`), `field` splats its cloud. */
  readonly model: GalaxyModelName;
  readonly extras: readonly GalaxyFieldExtra[];
  /** Dust off is already folded in by the caller (`withoutDustCloud`). */
  readonly field: GalaxyFieldTuning;
  readonly render: FieldHeaderRenderLanes & {
    readonly starGrainFeatureScaleNear: number;
    readonly starGrainFeatureScaleFar: number;
    readonly orientationSigmaDerivTexels: number;
    readonly orientationSigmaIntegTexels: number;
    readonly cutFloor: number;
    /** The map-read layer's camera window of near detail; absent = on. */
    readonly dustWindow?: boolean;
    /** Columns per side of the layer's cloud shape volume: 256, 512 or 1024. */
    readonly dustShapeSize: number;
    /** Voxels per side of the camera window: 128, 256 or 512. */
    readonly dustWindowSize: number;
    /** `youngDiscFade`'s band, in fractions of the outer radius: the young tier is not drawn within `Gone` of the disc and full from `Full`. */
    readonly youngDiscFadeGone: number;
    readonly youngDiscFadeFull: number;
    readonly debugViews: DebugViewWeights;
    readonly galaxyWeight: number;
    readonly ismMapChannels: IsmMapChannelWeights;
    /** The tool's seeding view; the app spreads `FIELD_CALIBRATION.render`'s zeros. */
    readonly ismMapSeeding: IsmMapSeedingLanes;
  };
};
