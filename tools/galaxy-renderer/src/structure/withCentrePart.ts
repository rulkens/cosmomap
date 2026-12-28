import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { CentrePartName } from '../../../../src/layers/milkyWay/@types/galaxy/structure/CentrePartName';
import { classifyHubbleType } from '../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import { editGalaxy } from '../../../galaxy-document/utils/editGalaxy';
import { typicalGalaxy } from '../../../galaxy-invent/utils/typicalGalaxy';

/**
 * `galaxy` with a new bulge or bar, shaped and lit as `typicalGalaxy` has its type (coordinator's
 * call): the total light grows by it. A type that has none of the part borrows an Sb's, or an
 * SBb's for a bar.
 */
export function withCentrePart(galaxy: Galaxy, part: CentrePartName): Galaxy {
  const { hubbleType, radiusKpc } = galaxy;
  const category = classifyHubbleType(hubbleType);
  const barred =
    category === 'barred'
      ? hubbleType
      : category === 'spiral'
        ? hubbleType.replace('S', 'SB')
        : 'SBb';
  const own = typicalGalaxy(part === 'bar' ? barred : hubbleType, radiusKpc);
  const typical = own[part].light > 0 ? own : typicalGalaxy('Sb', radiusKpc);
  if (part === 'bulge') {
    const { light, radius, flattening, gr, shells } = typical.bulge;
    let next = editGalaxy(galaxy, 'bulge.light', light);
    next = editGalaxy(next, 'bulge.radius', radius);
    next = editGalaxy(next, 'bulge.flattening', flattening);
    next = editGalaxy(next, 'bulge.gr', gr);
    return editGalaxy(next, 'bulge.shells', shells);
  }
  const { light, length, width, height, angle, gr, blobs } = typical.bar;
  let next = editGalaxy(galaxy, 'bar.light', light);
  next = editGalaxy(next, 'bar.length', length);
  next = editGalaxy(next, 'bar.width', width);
  next = editGalaxy(next, 'bar.height', height);
  next = editGalaxy(next, 'bar.angle', angle);
  next = editGalaxy(next, 'bar.gr', gr);
  return editGalaxy(next, 'bar.blobs', blobs);
}
