import type { VolumeChannelCoding } from './VolumeChannelCoding';
import type { VolumePyramidGeometry } from '../../../@types/data/volume/VolumePyramidGeometry';

/** A nebula pyramid's JSON file: rgb is glowing gas, alpha is dust. */
export type NebulaVolumeSidecar = VolumePyramidGeometry & {
  /** Linear radiance per pc, one top for r, g and b so a code triple keeps its hue. */
  readonly emission: VolumeChannelCoding;
  /** Per pc, in alpha. */
  readonly extinction: VolumeChannelCoding;
};
