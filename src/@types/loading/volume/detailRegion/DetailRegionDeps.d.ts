import type { VolumeChannels } from '../../../data/volume/VolumeChannels';

/** What one field's detail region is built from. */
export type DetailRegionDeps = {
  readonly device: GPUDevice;
  readonly channels: VolumeChannels;
  /** Where the region lends its texture; null before it frees it. */
  readonly attach: (texture: GPUTexture | null) => void;
  readonly requestRender: () => void;
  readonly id: string;
  readonly binBaseName: string;
  /** K, from the tier. */
  readonly bricksPerAxis: number;
};
