import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { parseStructureSeed } from '../../parsers/parseStructureSeed';
import { rawDataPath } from '../../utils/io/rawDataRegistry';
import { findByIdOrThrow } from '../../../src/utils/object/findByIdOrThrow';
import { lengthToMpc } from '../../../src/utils/math/lengthToMpc';
import { SCALE_UNITS } from '../../../src/data/scaleUnits';
import type { NebulaRecipe } from '../../../src/@types/data/nebula/NebulaRecipe';
import type { NebulaBake } from '../../@types/nebulae/NebulaBake';
import type { VolumeChannelSource } from '../../@types/volumes/VolumeChannelSource';
import type { VolumePyramidFieldRow } from '../../@types/volumes/VolumePyramidFieldRow';
import { nebulaRotation } from './nebulaRotation';

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

/** The builders' row for a baked nebula, from its recipe, its `bake.json` and the structure seed
 *  row of the same id, with the Sun at the origin. `draft` reads the draft bake's own three. */
export function nebulaFieldRow(id: string, draft = false): VolumePyramidFieldRow {
  const bakeStem = draft ? `${id}/draft` : id;
  const bakeDir = join(rawDataPath('nebula.cache-dir'), bakeStem);
  const recipeDir = draft ? bakeDir : resolve('data/nebulae', id);
  const recipe = readJson<NebulaRecipe>(join(recipeDir, 'recipe.json'));
  const bake = readJson<NebulaBake>(join(bakeDir, 'bake.json'));
  const seed = parseStructureSeed(readFileSync(rawDataPath('structures.seed'), 'utf8'));
  const place = findByIdOrThrow(seed, id, 'nebulaFieldRow: structure seed');
  const distancePc = lengthToMpc(place.distance) / SCALE_UNITS.PC_TO_MPC;
  const { gridDims, voxelPc, zLowPc, emission, extinction } = bake;

  const source = (channel: string, nativePeak: number, top: number): VolumeChannelSource => ({
    npy: { dir: 'nebula.cache-dir', stem: `${bakeStem}/${channel}` },
    nativePeak,
    codeTop: { value: top, quantile: 1 },
    codeCurve: 'cbrt',
    zeroBelowRaw: 0, // the bake zeroes small values before it averages
  });

  return {
    id,
    channels: 'rgba',
    sources: [
      source('r', emission.peaks[0], emission.top),
      source('g', emission.peaks[1], emission.top),
      source('b', emission.peaks[2], emission.top),
      source('ext', extinction.peak, extinction.top),
    ],
    gridDims,
    unit: 'pc',
    voxelSize: voxelPc,
    origin: [(-gridDims[0] * voxelPc) / 2, (-gridDims[1] * voxelPc) / 2, zLowPc - distancePc],
    frame: 'equatorial-cartesian',
    rotation: nebulaRotation(place.raHours * 15, place.decDeg, recipe.image.rollDeg),
    dataBox: { originVox: [0, 0, 0], dims: gridDims },
  };
}
