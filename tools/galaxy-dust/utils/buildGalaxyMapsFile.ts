import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { GALAXY_MAP_NAMES } from '../../../src/layers/milkyWay/document/data/maps/galaxyMapNames.constants';
import type { GalaxyDocument } from '../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import { galaxyMapsFileNameOf } from '../../../src/layers/milkyWay/document/utils/maps/galaxyMapsFileNameOf';
import { packGalaxyMaps } from '../../../src/layers/milkyWay/document/utils/maps/packGalaxyMaps';
import { parseGalaxyDocument } from '../../../src/layers/milkyWay/document/utils/parseGalaxyDocument';
import type { GalaxyMap } from '../../../src/@types/galaxy/GalaxyMap';
import type { GalaxyMapGrid } from '../../../src/@types/galaxy/GalaxyMapGrid';
import type { GalaxyMapName } from '../../../src/layers/milkyWay/@types/galaxy/maps/GalaxyMapName';
import { galaxyMapSizeOf } from '../../../src/utils/galaxy/galaxyMapSizeOf';
import { readMapPicture } from './readMapPicture';

/**
 * Writes the maps file the document at `path` names, beside it, from the pictures in `folder`, at
 * the document's bits. False for a document without one.
 */
export async function buildGalaxyMapsFile(path: string, folder: string): Promise<boolean> {
  const text = readFileSync(path, 'utf8');
  const name = galaxyMapsFileNameOf(text);
  if (name === null) return false;
  const { galaxy } = JSON.parse(text) as { galaxy: GalaxyDocument['galaxy'] };
  const pictures: Partial<Record<GalaxyMapName, GalaxyMap>> = {};
  let wideBits = 16;
  for (const map of GALAXY_MAP_NAMES) {
    // As the JSON has it: a grid and its bits, no codes.
    const { grid, bits } = galaxy.maps[map] as unknown as { grid: GalaxyMapGrid; bits: number };
    const { width, height } = galaxyMapSizeOf(grid);
    if (bits > 8) wideBits = bits;
    const codes = await readMapPicture(join(folder, `${map}.png`), width, height, bits > 8);
    pictures[map] = { grid, codes };
  }
  const maps = { ...galaxy.maps, ...pictures, file: { name, wideBits } };
  const packed = await packGalaxyMaps(maps);
  // The document and its new maps file are read back as the app reads them.
  await parseGalaxyDocument(text, packed);
  writeFileSync(join(dirname(path), name), packed);
  return true;
}
