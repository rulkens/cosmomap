import type { ShapeValueName } from '../../@types/ShapeValueName';
import { SHAPE_UNITS } from '../../data/shapeUnits.constants';
import { warpDegrees } from './warpDegrees';

/** A param's value in its value name's real unit, for a galaxy of `radiusKpc`. */
export function shapeRealOf(name: ShapeValueName, param: number, radiusKpc: number): number {
  switch (name) {
    case 'radiusKpc':
      return param * SHAPE_UNITS.kpcPerRadius;
    case 'disc.scaleLength':
      return (param / SHAPE_UNITS.densityPerLightScale) * radiusKpc;
    case 'disc.height':
      return param * SHAPE_UNITS.sigmaZPerThickness * radiusKpc;
    case 'bulge.radius':
      return param * SHAPE_UNITS.bulgeRadiusPerSize * SHAPE_UNITS.bulgeReffPerRadius * radiusKpc;
    case 'bulge.lightShare':
      // `galaxyLightDecomposition`'s lenticular row.
      return Math.min(0.7, 0.33 * param ** 1.6);
    case 'bar.length':
      return param * SHAPE_UNITS.barPerStrength * radiusKpc;
    case 'arms.pitch':
      return SHAPE_UNITS.pitchAtZero + SHAPE_UNITS.pitchSpan * param;
    case 'disc.warp.angle':
      return warpDegrees(param);
    default:
      return param;
  }
}
