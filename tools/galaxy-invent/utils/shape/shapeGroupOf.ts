import type { ShapeGroup } from '../../@types/ShapeGroup';
import { hubbleStageOf } from '../../../../src/services/engine/galaxyGenerator/shared/hubbleStageOf';

/** The statistics group of a type string; 'Irr', 'Im' and 'Sm' are all irregulars. */
export function shapeGroupOf(type: string): ShapeGroup {
  const stage = hubbleStageOf(type);
  if (stage < -3) return 'E';
  if (stage <= 0) return 'S0';
  if (stage <= 2) return 'Sa';
  if (stage <= 4) return 'Sb';
  return stage <= 8 ? 'Sc' : 'Irr';
}
