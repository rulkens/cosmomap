/**
 * buildVolumeBricks.ts <field | nebula id> — level 0 of a volume's `volume-pyramid/v2/` as 48³
 * bricks from its native `_d1.npy` files, one archive (index + parts) per format that has bricks
 * (spec §4–§5). The files are read in x-slabs one brick wide, never whole: they run past
 * `readFileSync`'s 2 GiB. Each slab is coded like the pyramid's levels (`encodeVolumeLevel`, channels
 * interleaved, then basisu as z-slices), so a brick is on the same scale as L1–L3 and exactly one
 * `writeTexture` box.
 *
 * Needs basisu v2.50.0 (`brew install basis_universal`). CLI: `npm run build-mcpm-bricks` /
 * `build-nebula-bricks`. Runs on the owner's machine: the d1 inputs are only there.
 */

import { closeSync, openSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { readNpyHeader } from '../parsers/readNpyHeader';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import { basisuEncodeLevel } from './utils/basisuEncodeLevel';
import { basisuVersionLine } from './utils/basisuVersionLine';
import { brickEntryBytes } from './utils/brickEntryBytes';
import { cutBrick } from './utils/cutBrick';
import { encodeVolumeLevel } from './utils/encodeVolumeLevel';
import { interleaveChannels } from './utils/interleaveChannels';
import { npyPeakAndTail } from './utils/npyPeakAndTail';
import { readNpySlab } from './utils/readNpySlab';
import { writeBrickArchive } from './utils/writeBrickArchive';
import { volumePyramidFieldRow } from './utils/volumePyramidFieldRow';
import { TEXTURE_BYTES_PER_TEXEL } from '../../src/data/gpu/textureBytesPerTexel';
import { VOLUME_BRICK_EDGE as E } from '../../src/data/volume/volumeBrickEdge';
import { VOLUME_PYRAMID_FORMATS } from '../../src/data/volume/volumePyramidFormats';
import { levelByteLength } from '../../src/utils/gpu/memory/levelByteLength';
import { brickId } from '../../src/utils/volume/brickId';
import type { OpenVolumeChannel } from '../@types/volumes/OpenVolumeChannel';
import type { VolumeChannelSource } from '../@types/volumes/VolumeChannelSource';
import type { VolumePyramidFieldRow } from '../@types/volumes/VolumePyramidFieldRow';
import type { Vec3 } from '../../packages/shared/src/@types/math/Vec3';

/** Opens a channel's `_d1.npy` and refuses one that does not match its row. */
function openChannel(source: VolumeChannelSource, gridDims: Vec3): OpenVolumeChannel {
  const path = join(rawDataPath(source.npy.dir), `${source.npy.stem}_d1.npy`);
  const fd = openSync(path, 'r');
  const lead = new Uint8Array(10 + 0xffff); // the largest v1 header
  const header = readNpyHeader(lead.subarray(0, readSync(fd, lead, 0, lead.length, 0)));
  if (header.dtype !== '<f4' || header.shape.join('x') !== gridDims.join('x')) {
    throw new Error(
      `${path}: ${header.dtype} ${header.shape.join('x')}, expected <f4 ${gridDims.join('x')}`,
    );
  }
  // The whole file, not the box: the grid's peak may sit outside it and still be the scale.
  const { value, quantile } = source.codeTop;
  const { peak, positive, above } = npyPeakAndTail(fd, header, value);
  if (peak !== source.nativePeak) {
    throw new Error(`${path}: peak ${peak}, the field row's nativePeak is ${source.nativePeak}`);
  }
  // codeTop.value is the quantile's value only if exactly the voxels past its rank lie above it.
  const pastRank = positive - Math.ceil(quantile * positive);
  if (above !== pastRank) {
    throw new Error(
      `${path}: ${above} voxels above codeTop ${value}, its quantile ${quantile} leaves ${pastRank}`,
    );
  }
  return { ...source, fd, header };
}

async function buildVolumeBricks(row: VolumePyramidFieldRow): Promise<void> {
  const { originVox, dims } = row.dataBox;
  if (dims[0] % E !== 0 || dims[1] % E !== 0) {
    throw new Error(`dataBox ${dims.join('x')}: x and y must be multiples of ${E}`);
  }
  const channels = row.sources.map((source) => openChannel(source, row.gridDims));
  const formats = VOLUME_PYRAMID_FORMATS[row.channels].filter((f) => f.bricks);
  try {
    const grid = dims.map((d) => Math.ceil(d / E)) as Vec3;
    const [nx, ny, nz] = grid;
    const [, dy, dz] = dims;
    const slabDims: Vec3 = [E, dy, nz * E];
    const layoutOf = (bpt: number) => ({
      sliceBytes: levelByteLength(E, dy, 1, bpt),
      brickSliceBytes: levelByteLength(E, E, 1, bpt),
    });
    // Per format, a brick's pack entry by its id; slabs run in x, the archive sorts by id.
    const bricks = new Map(formats.map((f) => [f.format, new Map<number, Uint8Array>()]));
    const seconds = new Map(formats.map((f) => [f.format, 0]));
    const texelBytes = channels.length;

    for (let bx = 0; bx < nx; bx++) {
      console.log(`[buildVolumeBricks] ${row.id}: slab ${bx + 1}/${nx}`);
      const codes = interleaveChannels(
        channels.map(({ fd, header, codeTop, codeCurve, zeroBelowRaw }) =>
          encodeVolumeLevel(
            readNpySlab(fd, header, originVox[0] + E * bx, E),
            [E, row.gridDims[1], row.gridDims[2]],
            { originVox: [0, originVox[1], originVox[2]], dims: [E, dy, dz] },
            codeTop.value,
            codeCurve,
            zeroBelowRaw,
          ),
        ),
      );
      const padded = new Uint8Array(E * dy * nz * E * texelBytes); // z padded with zero slices to the grid
      padded.set(codes);
      const codeBricks = Array.from({ length: ny * nz }, (_, i) =>
        cutBrick(padded, layoutOf(texelBytes), i % ny, Math.floor(i / ny)),
      );

      for (const { format, gpuFormat } of formats) {
        const started = performance.now();
        const bpt = TEXTURE_BYTES_PER_TEXEL[gpuFormat]!;
        const bytes =
          format === 'r8' || format === 'rgba8'
            ? padded
            : await basisuEncodeLevel(padded, slabDims, format);
        const slabBytes = levelByteLength(...slabDims, bpt);
        if (bytes.length !== slabBytes) {
          throw new Error(`${format} slab ${bx}: ${bytes.length} B, expected ${slabBytes}`);
        }
        codeBricks.forEach((codeBrick, i) => {
          const [by, bz] = [i % ny, Math.floor(i / ny)];
          const brick = cutBrick(bytes, layoutOf(bpt), by, bz);
          bricks.get(format)!.set(brickId([bx, by, bz], grid), brickEntryBytes(codeBrick, brick));
        });
        seconds.set(format, seconds.get(format)! + (performance.now() - started) / 1000);
      }
    }

    const rows: Record<string, string | number>[] = [];
    for (const [format, byId] of bricks) {
      const { entries, partCount } = writeBrickArchive('public/data', row.id, format, byId);
      rows.push({
        format,
        bricks: entries.length,
        occupied: entries.filter((e) => e.length > 0).length,
        packedBytes: entries.reduce((sum, e) => sum + e.length, 0),
        parts: partCount,
        seconds: Number(seconds.get(format)!.toFixed(1)),
      });
    }
    console.table(rows);
  } finally {
    for (const { fd } of channels) closeSync(fd);
  }
}

async function main(): Promise<void> {
  const row = volumePyramidFieldRow('buildVolumeBricks', process.argv[2]);
  console.log(`[buildVolumeBricks] ${basisuVersionLine()}`);
  await buildVolumeBricks(row);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
