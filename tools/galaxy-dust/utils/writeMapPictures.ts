import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { GALAXY_MAP_NAMES } from '../../../src/layers/milkyWay/document/data/maps/galaxyMapNames.constants';
import type { GalaxyMaps } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyMaps';
import { galaxyMapSizeOf } from '../../../src/utils/galaxy/galaxyMapSizeOf';
import { writeMapPicture } from './writeMapPicture';

/** A galaxy's five maps as `<folder>/<name>.png`, the source of its maps file. */
export async function writeMapPictures(folder: string, maps: GalaxyMaps): Promise<void> {
  mkdirSync(folder, { recursive: true });
  for (const name of GALAXY_MAP_NAMES) {
    const { codes, grid } = maps[name];
    const { width, height } = galaxyMapSizeOf(grid);
    await writeMapPicture(join(folder, `${name}.png`), codes, width, height);
  }
}
