import type { RawDataKey } from '../../utils/io/rawDataRegistry';
import type { VolumeCodeCurve } from '../../../src/@types/data/volume/VolumeCodeCurve';

/** The files and the coding of one channel of a volume the builders read. */
export type VolumeChannelSource = {
  /** `<rawDataPath(dir)>/<stem>_d{2,4,8}.npy` for the pyramid, `_d1.npy` for the bricks; C-order (x slowest). */
  readonly npy: { readonly dir: RawDataKey; readonly stem: string };
  /** The `_d1` file's peak. A d2 file cannot know it, so the brick build checks it. */
  readonly nativePeak: number;
  /** Code 255's raw value: the `quantile` of the native grid's positive voxels (1 = the peak, or
   *  a top the bake has already clipped to), so a few dense voxels need not starve the codes. The
   *  brick build checks that exactly the voxels past the quantile's rank lie above `value`. */
  readonly codeTop: { readonly value: number; readonly quantile: number };
  /** Copied to the sidecar, which is how a reader learns it. */
  readonly codeCurve: VolumeCodeCurve;
  readonly zeroBelowRaw: number;
};
