import type { GalaxyDescription } from '../../../../../@types/galaxy/GalaxyDescription';
import { spheroidEmissionSigma } from './spheroidEmissionSigma';

/** Sigma of a disc galaxy's bulge as a whole, after `buildBulge`'s radial branches. */
export function bulgeSigma({
  bulgeRadius,
  bulgeConcentration,
}: Pick<GalaxyDescription, 'bulgeRadius' | 'bulgeConcentration'>): number {
  return spheroidEmissionSigma({
    scale: bulgeRadius * 0.55,
    exponent: 1.25,
    uClamp: 0.997,
    maxRadius: bulgeRadius * 2.8,
    falloffLength: bulgeRadius * (1.5 - bulgeConcentration),
  });
}
