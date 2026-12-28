import type { GalaxyOutline } from '../../../../src/@types/galaxy/GalaxyOutline';
import { BAR_AXIS_RATIO } from '../../../../src/data/galaxy/centreOutline.constants';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { CentrePartName } from '../../../../src/layers/milkyWay/@types/galaxy/structure/CentrePartName';
import { editGalaxy } from '../../../galaxy-document/utils/editGalaxy';
import { withCentrePart } from './withCentrePart';

/** Unchanged values write nothing, so a still handle makes no undo step. */
const set = (
  galaxy: Galaxy,
  name: 'bulge.radius' | 'bar.length' | 'bar.width' | 'bar.angle',
  now: number,
  next: number,
): Galaxy => (now === next ? galaxy : editGalaxy(galaxy, name, next));

/**
 * `galaxy` after `part`'s outline was drawn as `outline`. With one part only, its shape names it
 * (axis ratio under `BAR_AXIS_RATIO` is a bar) and its light moves with the name (coordinator's
 * call). Reckon a drag from the galaxy at pointer-down: there and back then returns it.
 */
export function withCentreOutline(
  galaxy: Galaxy,
  part: CentrePartName,
  { a, b, angle }: GalaxyOutline,
): Galaxy {
  const other = part === 'bar' ? 'bulge' : 'bar';
  const alone = galaxy[other].light === 0;
  const kind: CentrePartName = !alone ? part : b / a < BAR_AXIS_RATIO ? 'bar' : 'bulge';
  let next = galaxy;
  if (kind !== part) {
    const { light } = galaxy[part];
    next = withCentrePart(next, kind);
    next = editGalaxy(next, `${kind}.light`, light);
    next = editGalaxy(next, `${part}.light`, 0);
  }
  if (kind === 'bulge') return set(next, 'bulge.radius', next.bulge.radius, a);
  next = set(next, 'bar.length', next.bar.length, a);
  next = set(next, 'bar.width', next.bar.width, b);
  return set(next, 'bar.angle', next.bar.angle, angle);
}
