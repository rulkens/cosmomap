import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readNpy } from '../../parsers/npyReader';
import { rawDataPath } from '../../utils/io/rawDataRegistry';
import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';
import type { VolumeChannelSource } from '../../@types/volumes/VolumeChannelSource';

/** One channel's whole level `k` from its `_d{2^k}.npy`, its shape checked against the grid. */
export function readVolumeLevel(
  { npy: { dir, stem } }: VolumeChannelSource,
  gridDims: Vec3,
  k: 1 | 2 | 3,
): Float32Array | Float64Array {
  const path = join(rawDataPath(dir), `${stem}_d${2 ** k}.npy`);
  const buf = readFileSync(path);
  const npy = readNpy(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const want = gridDims.map((n) => n >> k);
  if (npy.shape.join('x') !== want.join('x')) {
    throw new Error(`${path}: shape ${npy.shape.join('x')}, expected ${want.join('x')}`);
  }
  if (npy.values instanceof Uint16Array) throw new Error(`${path}: f16, expected f32 or f64`);
  return npy.values;
}
