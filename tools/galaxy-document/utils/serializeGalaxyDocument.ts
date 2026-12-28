import type { GalaxyDocument } from '../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import { GALAXY_MAP_NAMES } from '../../../src/layers/milkyWay/document/data/maps/galaxyMapNames.constants';

/** An object of numbers only, a curve's node for one, as `JSON.stringify` indents it. */
const NUMBERS_ONLY = /\{(?:\s*"\w+": -?[\d.]+(?:e[+-]?\d+)?,?)+\s*\}/g;

/**
 * A document's JSON; `parseGalaxyDocument` reads it back with the maps file `maps.file` names, which
 * this does not write (`packGalaxyMaps`). With `file` null the five maps are left out, so they must
 * be the unpainted ones (`areUnpaintedMaps`).
 */
export function serializeGalaxyDocument(document: GalaxyDocument): string {
  const { galaxy } = document;
  const { file, curves, regions, edge } = galaxy.maps;
  const arms = new Map(galaxy.arms.map((arm) => [arm.id, JSON.stringify(arm)]));
  const maps = {
    file: file?.name ?? null,
    ...(file &&
      Object.fromEntries(
        GALAXY_MAP_NAMES.map((name) => {
          const { grid, codes } = galaxy.maps[name];
          return [name, { grid, bits: codes instanceof Uint16Array ? file.wideBits : 8 }];
        }),
      )),
    regions,
    edge,
    // A curve the maps agree with the arms about is that arm's id: each line is written once.
    curves: curves.map((curve) =>
      arms.get(curve.id) === JSON.stringify(curve) ? curve.id : curve,
    ),
  };
  const json = JSON.stringify({ ...document, galaxy: { ...galaxy, maps } }, null, 1);
  return `${json.replace(NUMBERS_ONLY, (object) => object.replace(/\s+/g, ' '))}\n`;
}
