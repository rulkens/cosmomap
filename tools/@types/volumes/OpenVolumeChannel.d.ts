import type { NpyHeader } from '../parsers/NpyHeader';
import type { VolumeChannelSource } from './VolumeChannelSource';

/** A channel whose `_d1.npy` is open for slab reads. */
export type OpenVolumeChannel = VolumeChannelSource & {
  readonly fd: number;
  readonly header: NpyHeader;
};
