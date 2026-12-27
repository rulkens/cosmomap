import type { VolumeChannels } from './VolumeChannels';
import type { VolumePyramidGeometry } from './VolumePyramidGeometry';
import type { VolumePyramidRequest } from './VolumePyramidRequest';

/** A request plus the volume's channel kind and the box its caller read from the sidecar, which the loader does not fetch. */
export type VolumePyramidLoad = VolumePyramidRequest & {
  readonly channels: VolumeChannels;
  readonly geometry: VolumePyramidGeometry;
};
