import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { codeVolumeLevel } from '../volumes/utils/codeVolumeLevel';
import { nebulaVolumeSidecar } from '../volumes/utils/nebulaVolumeSidecar';
import { readVolumeLevel } from '../volumes/utils/readVolumeLevel';
import { WHOLE_LEVELS_BY_CHANNELS } from '../volumes/data/wholeLevelsByChannels';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { Vec3 } from '../../packages/shared/src/@types/math/Vec3';
import { nebulaFieldRow } from './utils/nebulaFieldRow';

/**
 * buildNebulaDraft: a draft bake's levels as the workbench uploads them, rgba8 with no
 * compression, so it needs no basisu and takes seconds. Written beside the bake in `draft/`.
 */
export function buildNebulaDraft(id: string): void {
  const row = nebulaFieldRow(id, true);
  if (row.channels !== 'rgba') throw new Error(`buildNebulaDraft: ${id} is not four-channel`);
  const dir = join(rawDataPath('nebula.cache-dir'), id, 'draft');
  const { originVox, dims } = row.dataBox;
  for (const k of WHOLE_LEVELS_BY_CHANNELS.rgba) {
    const values = row.sources.map((source) => readVolumeLevel(source, row.gridDims, k));
    const box: { originVox: Vec3; dims: Vec3 } = {
      originVox: [originVox[0] >> k, originVox[1] >> k, originVox[2] >> k],
      dims: [dims[0] >> k, dims[1] >> k, dims[2] >> k],
    };
    writeFileSync(join(dir, `L${k}.bin`), codeVolumeLevel(row, values, k, box));
  }
  writeFileSync(join(dir, 'sidecar.json'), JSON.stringify(nebulaVolumeSidecar(row)));
}
