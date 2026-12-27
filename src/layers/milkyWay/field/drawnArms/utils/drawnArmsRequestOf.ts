import { DRAWN_ARMS_USUAL_CONTRAST } from '../../../document/data/usualArmContrast.constants';
import { DRAWN_ARMS_MEASURED_CONTRAST } from '../data/drawnArms.constants';
import type { Galaxy } from '../../../@types/galaxy/Galaxy';
import type { DrawnArmsRequest } from '../@types/DrawnArmsRequest';
import { galaxyRingsOf } from './galaxyRingsOf';
import { generatesMaps } from '../../mapModel/utils/generatesMaps';

/**
 * What to generate a galaxy's picture from: its recipe (`generatesMaps`), or null for one that has
 * none. Hand edits of its arms are not in it, so they are redrawn over the same picture.
 */
export function drawnArmsRequestOf(galaxy: Galaxy): DrawnArmsRequest | null {
  if (!generatesMaps(galaxy)) return null;
  const { id, maps, bar, radiusKpc, seed } = galaxy;
  const rings = galaxyRingsOf(maps);
  return {
    arms: maps.curves.map(({ id, kind, nodes }) => ({
      id,
      kind,
      nodes: nodes.map(({ angle, radius, width, contrast }) => ({
        angle,
        radius,
        width,
        contrast,
      })),
    })),
    galaxy: id,
    radiusKpc,
    seed,
    // Rings hold no arm to read a strength off: the curves' own contrasts stand, on the scale they
    // were made on, the trace's or the inventor's.
    usualContrast:
      rings && galaxy.sources.arms?.kind !== 'invented'
        ? DRAWN_ARMS_MEASURED_CONTRAST
        : DRAWN_ARMS_USUAL_CONTRAST,
    rings,
    armOld: galaxy.disc.armOld ?? null,
    // Over rings a bar stands in their light; painting it too would draw an edged ellipse.
    bar:
      bar.light > 0 && !rings
        ? { angle: bar.angle, length: bar.length, ratio: bar.width / bar.length }
        : null,
  };
}
