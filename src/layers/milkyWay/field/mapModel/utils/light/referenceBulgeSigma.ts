import { bulgeSigma } from '../../../mixture/utils/bulgeSigma';
import { REFERENCE_SPHEROID } from '../../data/referenceSpheroid.constants';

/** Sigma of the reference bulge in a disc of `outerRadius` model units. */
export function referenceBulgeSigma(outerRadius: number): number {
  return bulgeSigma({
    bulgeRadius: REFERENCE_SPHEROID.radius * outerRadius,
    bulgeConcentration: REFERENCE_SPHEROID.falloff,
  });
}
