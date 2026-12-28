import { galaxyMapSizeOf } from '../../../../src/utils/galaxy/galaxyMapSizeOf';
import type { GalaxyMaps } from '../../../../src/layers/milkyWay/@types/galaxy/GalaxyMaps';
import { GALAXY_MAP_NAMES } from '../../../../src/layers/milkyWay/document/data/maps/galaxyMapNames.constants';
import { packMapCells } from './packMapCells';

/** The bytes of the maps file `maps.file` names: the five maps, gzipped. */
export async function packGalaxyMaps(maps: GalaxyMaps): Promise<Uint8Array> {
  const { wideBits } = maps.file!;
  const parts = GALAXY_MAP_NAMES.map((name) => {
    const { codes, grid } = maps[name];
    return packMapCells(codes, galaxyMapSizeOf(grid).width, wideBits);
  });
  const whole = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  const stream = new Response(whole).body!.pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
