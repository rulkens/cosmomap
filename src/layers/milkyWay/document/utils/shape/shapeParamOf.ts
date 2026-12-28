import type { ShapeValueName } from '../../@types/ShapeValueName';
import { SHAPE_UNITS } from '../../data/shapeUnits.constants';
import { warpFromAngle } from './warpFromAngle';
import { shapeRealOf } from './shapeRealOf';

/** The inverse of `shapeRealOf`: the param value that draws `real`. */
export function shapeParamOf(name: ShapeValueName, real: number, radiusKpc: number): number {
  switch (name) {
    case 'bulge.lightShare':
      return (real / 0.33) ** (1 / 1.6);
    case 'arms.pitch':
      return (real - SHAPE_UNITS.pitchAtZero) / SHAPE_UNITS.pitchSpan;
    case 'disc.warp.angle':
      return warpFromAngle(real);
    case 'arms.count':
    case 'globulars.count':
      return real;
    default:
      // The lengths are all proportional to their param.
      return real / shapeRealOf(name, 1, radiusKpc);
  }
}
