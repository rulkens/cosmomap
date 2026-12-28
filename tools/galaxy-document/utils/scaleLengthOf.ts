import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { generatesMaps } from '../../../src/layers/milkyWay/field/mapModel/utils/generatesMaps';
import { decodeGalaxyMap } from '../../../src/utils/galaxy/decodeGalaxyMap';
import { leastSquaresSlope } from '../../../src/utils/math/leastSquaresSlope';

/** Inside this share of the radius a disc's light is flat or still the centre's. */
const FIT_FROM = 0.2;

/**
 * Scale length of the disc's light in kpc: an exponential fitted to the ring means of the light
 * maps, out to where they were measured. Null without disc light, on a square map, or when the
 * light does not fall outwards, and where stored polar maps are painted over (`generatesMaps`).
 */
export function scaleLengthOf(galaxy: Galaxy): number | null {
  const { disc, maps, radiusKpc } = galaxy;
  const { grid } = maps.old;
  if (disc.light <= 0 || grid.kind !== 'polar') return null;
  // One column is the rings the painter follows; more is a picture it replaces.
  if (grid.columns > 1 && generatesMaps(galaxy)) return null;
  const old = decodeGalaxyMap(maps.old, 'light');
  const young = decodeGalaxyMap(maps.young, 'light');
  const fit: [radius: number, logLight: number][] = [];
  for (let ring = 0; ring < grid.rings; ring++) {
    const radius = grid.rMin ** (1 - (ring + 0.5) / grid.rings);
    if (radius < FIT_FROM || radius > maps.edge.radius) continue;
    let light = 0;
    for (let cell = ring * grid.columns; cell < (ring + 1) * grid.columns; cell++) {
      light += (1 - disc.youngShare) * old[cell]! + disc.youngShare * young[cell]!;
    }
    if (light > 0) fit.push([radius, Math.log(light / grid.columns)]);
  }
  const slope = leastSquaresSlope(fit);
  return slope !== null && slope < 0 ? -radiusKpc / slope : null;
}
