import type { SourceEntryBase } from '../SourceEntryBase';
import type { NebulaLook } from '../nebula/NebulaLook';

/** A baked nebula's row of the APP_SOURCE_REGISTRY. */
export type NebulaVolumeSourceEntry = SourceEntryBase & {
  readonly type: 'nebulaVolume';
  /** Stem of the pyramid's files: the sidecar `<stem>.json`, its levels and its brick archives. */
  readonly binBaseName: string;
  readonly look: NebulaLook;
};
