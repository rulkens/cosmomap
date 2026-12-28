import type { GalaxyDocument } from '../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import { fieldRandomParams } from '../../data/fieldRandomParams';
import { fieldTypeParams } from '../../data/fieldTypeParams';
import { applyGalaxyParams } from '../document/applyGalaxyParams';

/**
 * An invented document with the knobs Field and Sprites draw from: a spiral recipe and the
 * type's look. Opened in one of those, its sizes are theirs too, so the picture is origin/main's
 * for the type and seed. Opened in Map, it keeps the sizes drawn from the measured spreads.
 */
export function withFieldKnobs(document: GalaxyDocument, random?: true): GalaxyDocument {
  const { galaxy, look } = document;
  const map = look.model === 'map';
  const make = random && !map ? fieldRandomParams : fieldTypeParams;
  const { type, shared, legacy } = make(galaxy.hubbleType, galaxy.seed);
  const {
    seed: _seed,
    radius,
    diskThickness,
    bulgeSize,
    barStrength,
    barAngleDeg,
    warpStrength,
    warpTwist,
    warpStart,
    ...paint
  } = shared;
  const sizes = map
    ? {}
    : {
        radius,
        diskThickness,
        bulgeSize,
        barStrength,
        barAngleDeg,
        warpStrength,
        warpTwist,
        warpStart,
      };
  const written = applyGalaxyParams(galaxy, look, {
    type,
    shared: { ...paint, ...sizes },
    legacy,
  });
  // The type's own values, not a hand's edit.
  const source = { kind: 'typical' as const, from: `${type}, as Field draws it` };
  const sources = Object.fromEntries(
    Object.entries(written.galaxy.sources).map(([name, held]) => [
      name,
      held === galaxy.sources[name as keyof typeof galaxy.sources] ? held : source,
    ]),
  ) as typeof galaxy.sources;
  return { ...document, galaxy: { ...written.galaxy, sources }, look: written.look };
}
