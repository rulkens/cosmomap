import type { StructureDrawing } from '../../../../src/@types/galaxy/edit/StructureDrawing';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { centreOutlinesOf } from '../../../../src/layers/milkyWay/document/utils/centre/centreOutlinesOf';

/** A galaxy's arms and the outlines of its lit centre parts, the bulge first. */
export function drawingOfGalaxy(galaxy: Galaxy): StructureDrawing {
  return { arms: galaxy.arms, centre: Object.values(centreOutlinesOf(galaxy)) };
}
