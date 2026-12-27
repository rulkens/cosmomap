import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { VOLUME_PYRAMID_DATA_PREFIX } from '../../../src/data/volume/volumePyramidDataPrefix';

/** Removes every level-0 archive file of one volume, all formats, hashed names included. */
export function deleteBrickFiles(dataDir: string, id: string): void {
  const dir = join(dataDir, VOLUME_PYRAMID_DATA_PREFIX);
  const old = readdirSync(dir).filter((name) => name.startsWith(`${id}.`) && name.includes('.L0.'));
  for (const name of old) rmSync(join(dir, name));
  if (old.length > 0) {
    console.log(`[deleteBrickFiles] ${id}: removed ${old.length} files; build its bricks again`);
  }
}
