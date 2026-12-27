import type { VolumePyramidGeometry } from '../../../src/@types/data/volume/VolumePyramidGeometry';
import type { VolumeChannelSource } from './VolumeChannelSource';

/** One volume `buildVolumePyramid.ts` builds; the geometry members become its sidecar. */
export type VolumePyramidFieldRow = VolumePyramidGeometry & {
  /** The source row's `binBaseName`, never retyped where a source row can be read. */
  readonly id: string;
  /** The block-mean levels built whole. */
  readonly wholeLevels: readonly (1 | 2 | 3)[];
} & (
    | { readonly channels: 'r'; readonly sources: readonly [VolumeChannelSource] }
    | {
        readonly channels: 'rgba';
        /** r, g and b are emission on one top; alpha is extinction. */
        readonly sources: readonly [
          VolumeChannelSource,
          VolumeChannelSource,
          VolumeChannelSource,
          VolumeChannelSource,
        ];
      }
  );
