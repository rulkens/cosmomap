import type { GalaxyOutline } from '../../../../../@types/galaxy/GalaxyOutline';
import type { Galaxy } from '../../../@types/galaxy/Galaxy';
import type { CentrePartName } from '../../../@types/galaxy/structure/CentrePartName';

/** The outline of each part of the centre that has light, in disc radii. A bulge is round. */
export function centreOutlinesOf({
  bulge,
  bar,
}: Galaxy): Partial<Record<CentrePartName, GalaxyOutline>> {
  return {
    ...(bulge.light > 0 && { bulge: { a: bulge.radius, b: bulge.radius, angle: 0 } }),
    ...(bar.light > 0 && { bar: { a: bar.length, b: bar.width, angle: bar.angle } }),
  };
}
