import { encodeVolumeLevel } from './encodeVolumeLevel';
import { interleaveChannels } from './interleaveChannels';
import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';
import type { VolumePyramidFieldRow } from '../../@types/volumes/VolumePyramidFieldRow';

/** The codes of `box` in level `k`, every channel of `row` interleaved; `values` are the whole
 *  level's, one array per channel. */
export function codeVolumeLevel(
  row: VolumePyramidFieldRow,
  values: readonly (Float32Array | Float64Array)[],
  k: 1 | 2 | 3,
  box: { readonly originVox: Vec3; readonly dims: Vec3 },
): Uint8Array {
  const levelDims: Vec3 = [row.gridDims[0] >> k, row.gridDims[1] >> k, row.gridDims[2] >> k];
  return interleaveChannels(
    row.sources.map(({ codeTop, codeCurve, zeroBelowRaw }, c) =>
      encodeVolumeLevel(values[c]!, levelDims, box, codeTop.value, codeCurve, zeroBelowRaw),
    ),
  );
}
