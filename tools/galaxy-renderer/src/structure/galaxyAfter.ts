import type { StructureDrawing } from '../../../galaxy-editor/@types/StructureDrawing';
import type { StructureRecut } from '../../../../src/layers/milkyWay/@types/galaxy/structure/StructureRecut';
import type { GalaxyOutline } from '../../../../src/@types/galaxy/GalaxyOutline';
import { BAR_AXIS_RATIO } from '../../../../src/data/galaxy/centreOutline.constants';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { recutMapCurves } from '../../../../src/layers/milkyWay/document/utils/arms/recutMapCurves';
import { centreOutlinesOf } from '../../../../src/layers/milkyWay/document/utils/centre/centreOutlinesOf';
import { withCentreOutline } from '../../../../src/layers/milkyWay/document/utils/centre/withCentreOutline';
import { withCentrePart } from '../../../../src/layers/milkyWay/document/utils/centre/withCentrePart';
import { editGalaxy } from '../../../../src/layers/milkyWay/document/utils/editGalaxy';
import { generatesMaps } from '../../../../src/layers/milkyWay/field/mapModel/utils/generatesMaps';
import { normaliseOutline } from '../../../../src/utils/galaxy/structure/normaliseOutline';
import type { CentrePartName } from '../../../../src/layers/milkyWay/@types/galaxy/structure/CentrePartName';

const same = (a: GalaxyOutline, b: GalaxyOutline): boolean =>
  a.a === b.a && a.b === b.b && a.angle === b.angle;

/** `galaxy` with `part`'s outline drawn anew; a bulge stays round, whichever axis was pulled. */
function reshaped(galaxy: Galaxy, part: CentrePartName, outline: GalaxyOutline): Galaxy {
  if (part === 'bar') return withCentreOutline(galaxy, part, outline);
  const { a, b } = outline;
  // A lone outline squeezed this thin is a bar, and takes the light with it.
  if (galaxy.bar.light === 0 && Math.min(a, b) / Math.max(a, b) < BAR_AXIS_RATIO) {
    return withCentreOutline(galaxy, part, normaliseOutline(outline));
  }
  const radius = a !== galaxy.bulge.radius ? a : b;
  return withCentreOutline(galaxy, part, { a: radius, b: radius, angle: 0 });
}

/**
 * `drawn`, the outlines on screen, written to the stored bulge and bar. One more than the galaxy
 * shows adds the part it lacks, one fewer puts a part out, else each changed one is reshaped.
 */
function withCentre(galaxy: Galaxy, drawn: readonly GalaxyOutline[]): Galaxy {
  const present = Object.entries(centreOutlinesOf(galaxy)) as [CentrePartName, GalaxyOutline][];
  // The new outline's own size is not used: the part comes with its type's.
  if (drawn.length > present.length) {
    return withCentrePart(galaxy, present.some(([part]) => part === 'bulge') ? 'bar' : 'bulge');
  }
  if (drawn.length < present.length) {
    return present
      .filter(([, outline]) => !drawn.some((kept) => same(kept, outline)))
      .reduce((next, [part]) => editGalaxy(next, `${part}.light`, 0), galaxy);
  }
  return present.reduce(
    (next, [part, outline], i) =>
      same(drawn[i]!, outline) ? next : reshaped(next, part, drawn[i]!),
    galaxy,
  );
}

/** `galaxy` after its drawing was changed to `drawing`; `recut` is repeated on the maps' curves. */
export function galaxyAfter(
  galaxy: Galaxy,
  drawing: StructureDrawing,
  recut: StructureRecut | null,
): Galaxy {
  const next = withCentre(galaxy, drawing.centre);
  if (drawing.arms === galaxy.arms) return next;
  // A generated picture's curves are its recipe: cut there too, it would be made again.
  const curves =
    recut && !generatesMaps(galaxy) ? recutMapCurves(galaxy, recut) : galaxy.maps.curves;
  const cut = curves === galaxy.maps.curves ? next : { ...next, maps: { ...next.maps, curves } };
  // A split alone does not mark the arms edited: nothing drawn moved, and the painter goes by it.
  if (recut?.type === 'split') return { ...cut, arms: drawing.arms };
  // A copy borrows its light by id from the maps, which a join takes one from.
  const arms =
    recut?.type === 'join' && curves !== galaxy.maps.curves
      ? drawing.arms.map((c) => (c.look === recut.other ? { ...c, look: recut.keep } : c))
      : drawing.arms;
  return editGalaxy(cut, 'arms', arms);
}
