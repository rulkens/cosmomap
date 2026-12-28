import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyDocument } from '../@types/GalaxyDocument';
import { DEFAULT_GALAXY_LOOK } from '../data/defaultGalaxyLook.constants';
import { GALAXY_MAP_NAMES } from '../data/maps/galaxyMapNames.constants';
import { GALAXY_MAP_WIDE_BITS } from '../data/maps/galaxyMapWideBits.constants';
import { checkMapGrid } from './check/checkMapGrid';
import { checkValue } from './check/checkValue';
import { failCheck } from './check/failCheck';
import { oneOf } from './check/oneOf';
import { checkGalaxyDocument } from './checkGalaxyDocument';
import { unpaintedMaps } from './invent/unpaintedMaps';
import { galaxyMapsFileNameOf } from './maps/galaxyMapsFileNameOf';
import { unpackGalaxyMaps } from './maps/unpackGalaxyMaps';

/** A curve written as an id is the arm of that id. */
function curvesOf(written: readonly unknown[], arms: unknown): GalaxyArmCurve[] {
  return written.map((entry, i) => {
    if (typeof entry !== 'string') return entry as GalaxyArmCurve;
    const arm = Array.isArray(arms)
      ? (arms as GalaxyArmCurve[]).find((curve) => curve?.id === entry)
      : undefined;
    if (!arm) failCheck(`maps.curves[${i}]`, `${entry} is not in arms`);
    return structuredClone(arm);
  });
}

/**
 * A document's JSON and the bytes of the maps file it names (`galaxyMapsFileNameOf`), or null when
 * it names none. It fills in only a missing `look.map.stars`; else an Error names the first value
 * that is missing or wrong.
 */
export async function parseGalaxyDocument(
  text: string,
  packed: Uint8Array | null,
): Promise<GalaxyDocument> {
  const parsed = JSON.parse(text) as { version?: unknown; galaxy?: any; look?: any };
  if (parsed?.version !== 7)
    failCheck('version', `${String(parsed?.version)} found, only 7 is read`);
  const name = galaxyMapsFileNameOf(text);
  checkValue(parsed.galaxy?.maps, { curves: [] }, 'maps');
  const { file, curves: written, regions, edge, ...entries } = parsed.galaxy.maps;
  const curves = curvesOf(written, parsed.galaxy.arms);

  if (name === null) {
    checkValue(file, oneOf(null), 'maps.file');
    parsed.galaxy.maps = { ...unpaintedMaps(curves), regions, edge };
  } else {
    for (const map of GALAXY_MAP_NAMES) {
      checkValue(entries[map], { bits: oneOf(8, 10, 12) }, `maps.${map}`);
      checkMapGrid(entries[map].grid, `maps.${map}.grid`);
    }
    const wide = new Set<number>(
      GALAXY_MAP_NAMES.map((map) => entries[map].bits).filter((bits) => bits > 8),
    );
    if (wide.size > 1) failCheck('maps', `one width of bits expected, ${[...wide]} found`);
    if (!packed) failCheck('maps.file', `needs ${name}`);
    const maps = await unpackGalaxyMaps(packed, entries);
    const wideBits = [...wide][0] ?? GALAXY_MAP_WIDE_BITS;
    parsed.galaxy.maps = { ...maps, regions, edge, curves, file: { name, wideBits } };
  }

  // Documents saved before the look had `stars` open with the default points.
  if (parsed.look?.map) parsed.look.map.stars ??= DEFAULT_GALAXY_LOOK.map.stars;
  const document = parsed as GalaxyDocument;
  checkGalaxyDocument(document);
  return document;
}
