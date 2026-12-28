import type { GalaxyMap } from '../../../../../@types/galaxy/GalaxyMap';
import type { GalaxyMapGrid } from '../../../../../@types/galaxy/GalaxyMapGrid';
import { galaxyMapSizeOf } from '../../../../../utils/galaxy/galaxyMapSizeOf';
import type { GalaxyMapName } from '../../../@types/galaxy/maps/GalaxyMapName';
import { GALAXY_MAP_NAMES } from '../../data/maps/galaxyMapNames.constants';
import { unpackMapCells } from './unpackMapCells';

/** A maps file's five maps; `entries` is what the document says of each. */
export async function unpackGalaxyMaps(
  packed: Uint8Array,
  entries: Readonly<Record<GalaxyMapName, { grid: GalaxyMapGrid; bits: number }>>,
): Promise<Record<GalaxyMapName, GalaxyMap>> {
  const stream = new Response(packed as BufferSource).body!.pipeThrough(
    new DecompressionStream('gzip'),
  );
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const lengths = GALAXY_MAP_NAMES.map((name) => {
    const { grid, bits } = entries[name];
    const { width, height } = galaxyMapSizeOf(grid);
    return width * height * (bits > 8 ? 2 : 1);
  });
  const expected = lengths.reduce((sum, length) => sum + length, 0);
  if (bytes.length !== expected) {
    throw new Error(`maps file: ${expected} bytes expected, ${bytes.length} found`);
  }
  let at = 0;
  return Object.fromEntries(
    GALAXY_MAP_NAMES.map((name, i) => {
      const { grid, bits } = entries[name];
      const part = bytes.subarray(at, (at += lengths[i]!));
      return [name, { grid, codes: unpackMapCells(part, galaxyMapSizeOf(grid).width, bits) }];
    }),
  ) as Record<GalaxyMapName, GalaxyMap>;
}
