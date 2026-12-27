import type { SourceEntryBase } from '../SourceEntryBase';
import type { NebulaLook } from '../nebula/NebulaLook';
import type { PlaceId } from '../../scene/PlaceId';

/** A baked nebula's row of the APP_SOURCE_REGISTRY. */
export type NebulaVolumeSourceEntry = SourceEntryBase & {
  readonly type: 'nebulaVolume';
  /** Stem of the pyramid's files: the sidecar `<stem>.json`, its levels and its brick archives. */
  readonly binBaseName: string;
  /** The place its distance band is measured from. */
  readonly place: PlaceId;
  readonly look: NebulaLook;
};
