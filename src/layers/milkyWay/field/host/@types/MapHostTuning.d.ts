import type { Galaxy } from '../../../@types/galaxy/Galaxy';
import type { MapLook } from '../../../document/@types/look/MapLook';
import type { FieldHostTuning } from './FieldHostTuning';

/** What a host builds Map from. `render` holds only the lanes Map reads. */
export type MapHostTuning = {
  readonly model: 'map';
  readonly galaxy: Galaxy;
  readonly look: MapLook;
  readonly render: Pick<
    FieldHostTuning['render'],
    | 'hiiNearFadeStart'
    | 'hiiNearFadeEnd'
    | 'cutFloor'
    | 'debugViews'
    | 'galaxyWeight'
    | 'ismMapChannels'
    | 'ismMapSeeding'
  > & {
    /** 1 = the measured colour; `colourStrength.wesl` has the law. */
    readonly colourStrength: number;
    /** The map-read layer's camera window of near detail; absent = on. */
    readonly dustWindow?: boolean;
    /** Columns per side of the layer's cloud shape volume: 256, 512 or 1024. */
    readonly dustShapeSize: number;
    /** Voxels per side of the camera window: 128, 256 or 512. */
    readonly dustWindowSize: number;
  };
};
