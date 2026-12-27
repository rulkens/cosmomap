import type { RawDataKey } from '../../utils/io/rawDataRegistry';
import type { VolumeCodeCurve } from '../../../src/@types/data/volume/VolumeCodeCurve';

/** The files and the coding of one channel of a volume the builders read. */
export type VolumeChannelSource = {
  /** `<rawDataPath(dir)>/<stem>_d{2,4,8}.npy` for the pyramid, `_d1.npy` for the bricks; C-order (x slowest). */
  readonly npy: { readonly dir: RawDataKey; readonly stem: string };
  /** The `_d1` file's peak. A d2 file cannot know it, so the brick build checks it. */
  readonly nativePeak: number;
  /** Code 255's raw value: this `quantile` of the native grid's positive voxels (1 = the peak or a
   *  clipped top). The brick build checks it against the voxel count above `value`. */
  readonly codeTop: { readonly value: number; readonly quantile: number };
  readonly codeCurve: VolumeCodeCurve;
  readonly zeroBelowRaw: number;
};
