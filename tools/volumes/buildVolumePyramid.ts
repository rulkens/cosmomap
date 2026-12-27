/**
 * buildVolumePyramid.ts <field | nebula id> — one volume's `volume-pyramid/v2/` files from its
 * whole-grid block-mean `.npy` levels: a sidecar plus each whole level in every format of its channel
 * kind (spec §4–§5). Mean first, code second: the extractors average in linear units and
 * `codeVolumeLevel` codes each channel against its `codeTop` on its `codeCurve`; interleaving four
 * channels just before compression. The level files are checked against `volumePyramidLevels`,
 * the loader's own sizes.
 *
 * Needs basisu v2.50.0 (`brew install basis_universal`). CLI: `npm run build-mcpm` / `build-nebula`.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { readVolumeLevel } from './utils/readVolumeLevel';
import { codeVolumeLevel } from './utils/codeVolumeLevel';
import { nebulaVolumeSidecar } from './utils/nebulaVolumeSidecar';
import { volumeRowGeometry } from './utils/volumeRowGeometry';
import { basisuEncodeLevel } from './utils/basisuEncodeLevel';
import { basisuVersionLine } from './utils/basisuVersionLine';
import { volumePyramidFieldRow } from './utils/volumePyramidFieldRow';
import { CROP_RULE_MULTIPLE } from './data/cropRuleMultiple';
import { MAX_CROP_LOSS } from './data/maxCropLoss';
import { VISIBLE_CODE } from './data/visibleCode';
import { WHOLE_LEVELS_BY_CHANNELS } from './data/wholeLevelsByChannels';
import { deleteBrickFiles } from './utils/deleteBrickFiles';
import { VOLUME_PYRAMID_FORMATS } from '../../src/data/volume/volumePyramidFormats';
import { VOLUME_PYRAMID_DATA_PREFIX } from '../../src/data/volume/volumePyramidDataPrefix';
import { volumePyramidLevelPath } from '../../src/utils/volume/volumePyramidLevelPath';
import { volumePyramidLevels } from '../../src/utils/volume/volumePyramidLevels';
import type { VolumePyramidFieldRow } from '../@types/volumes/VolumePyramidFieldRow';
import type { NebulaVolumeSidecar } from '../../src/layers/nebulae/@types/NebulaVolumeSidecar';
import type { VolumePyramidSidecar } from '../../src/@types/data/volume/VolumePyramidSidecar';
import type { Vec3 } from '../../packages/shared/src/@types/math/Vec3';

const shift = (v: Vec3, k: number): Vec3 => [v[0] >> k, v[1] >> k, v[2] >> k];

function peakOf(values: Float32Array | Float64Array): number {
  let peak = -Infinity;
  for (const v of values) if (v > peak) peak = v;
  return peak;
}

function visibleCount(codes: Uint8Array): number {
  let count = 0;
  for (const c of codes) if (c > VISIBLE_CODE) count++;
  return count;
}

// The crop rule (spec §4) makes every level a whole number of 6×6 and 4×4 blocks with integer dims.
function checkCropRule({ gridDims, dataBox: { originVox, dims } }: VolumePyramidFieldRow): void {
  const broken = [
    originVox.some((o) => o % 8 !== 0) && `origin ${originVox.join(',')} is not on the 8-grid`,
    dims.some((d, a) => d % CROP_RULE_MULTIPLE[a]! !== 0) &&
      `dims ${dims.join('x')} are not ${CROP_RULE_MULTIPLE.join(' × ')} multiples`,
    originVox.some((o, a) => o < 0 || o + dims[a]! > gridDims[a]!) &&
      `box leaves the ${gridDims.join('x')} grid`,
  ].filter(Boolean);
  if (broken.length > 0) throw new Error(`crop rule: ${broken.join('; ')}`);
}

async function buildVolumePyramid(row: VolumePyramidFieldRow): Promise<void> {
  checkCropRule(row);
  const geometry = volumeRowGeometry(row);
  const boxAt = (k: number) => ({
    originVox: shift(row.dataBox.originVox, k),
    dims: shift(row.dataBox.dims, k),
  });
  const wholeLevels = WHOLE_LEVELS_BY_CHANNELS[row.channels];
  const cropped = row.dataBox.dims.some((d, a) => d !== row.gridDims[a]);

  // Per level: the box's codes and the first channel's raw peak.
  const coded = wholeLevels.map((k) => {
    const values = row.sources.map((source) => readVolumeLevel(source, row.gridDims, k));
    const encode = (box: VolumePyramidFieldRow['dataBox']): Uint8Array =>
      codeVolumeLevel(row, values, k, box);
    const codes = encode(boxAt(k));
    if (cropped && k === wholeLevels[0]) {
      const visible = visibleCount(encode({ originVox: [0, 0, 0], dims: shift(row.gridDims, k) }));
      const loss = (visible - visibleCount(codes)) / visible;
      console.log(
        `[buildVolumePyramid] ${row.id}: ${(loss * 100).toFixed(3)}% of L${k}'s visible voxels outside the box`,
      );
      // `!(<=)` also refuses a NaN loss: a field with no visible voxel is broken input.
      if (!(loss <= MAX_CROP_LOSS))
        throw new Error(`crop loss ${(loss * 100).toFixed(3)}% > ${MAX_CROP_LOSS * 100}%`);
    }
    return { k, codes, peak: peakOf(values[0]!) };
  });

  const sidecar: VolumePyramidSidecar | NebulaVolumeSidecar =
    row.channels === 'r'
      ? {
          ...geometry,
          levelMax: [row.sources[0].nativePeak, ...coded.map((level) => level.peak)] as [
            number,
            number,
            number,
            number,
          ],
          codeCurve: row.sources[0].codeCurve,
          codeTop: row.sources[0].codeTop.value,
        }
      : nebulaVolumeSidecar(row);

  const rows: Record<string, string | number>[] = [];
  for (const { format, gpuFormat } of VOLUME_PYRAMID_FORMATS[row.channels]) {
    for (const level of volumePyramidLevels(geometry, wholeLevels[0]!, gpuFormat)) {
      const started = performance.now();
      const { codes } = coded.find(({ k }) => k === level.level)!;
      const bytes =
        format === 'r8' || format === 'rgba8'
          ? codes
          : await basisuEncodeLevel(codes, level.dims, format);
      if (bytes.length !== level.byteLength) {
        throw new Error(
          `${format} L${level.level}: ${bytes.length} B, expected ${level.byteLength}`,
        );
      }
      const out = `public/data/${volumePyramidLevelPath(row.id, format, level.level)}`;
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, bytes);
      rows.push({
        format,
        level: `L${level.level}`,
        dims: level.dims.join('x'),
        bytes: bytes.length,
        seconds: Number(((performance.now() - started) / 1000).toFixed(1)),
      });
    }
  }
  writeFileSync(
    `public/data/${VOLUME_PYRAMID_DATA_PREFIX}/${row.id}.json`,
    JSON.stringify(sidecar),
  );
  // A nebula's bricks decode with this sidecar's tops, which every bake moves.
  if (row.channels === 'rgba') deleteBrickFiles('public/data', row.id);
  console.table(rows);
  if ('levelMax' in sidecar) {
    console.log(`[buildVolumePyramid] ${row.id}: levelMax ${sidecar.levelMax.join(', ')}`);
  }
}

async function main(): Promise<void> {
  const row = volumePyramidFieldRow('buildVolumePyramid', process.argv[2]);
  console.log(`[buildVolumePyramid] ${basisuVersionLine()}`);
  await buildVolumePyramid(row);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
