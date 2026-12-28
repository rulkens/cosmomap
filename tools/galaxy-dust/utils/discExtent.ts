import type { GalaxyMeasurement } from '../@types/GalaxyMeasurement';

/**
 * The radius of a galaxy whose maps end where its cutout's disc does, `arcsec` out: map radius 1
 * is that edge, so the document's radius has to be it. `keptExtent` reads `cutout at` in `from`.
 */
export function discExtent(arcsec: number, distanceMpc: number, survey: string): GalaxyMeasurement {
  const kpc = (arcsec / 206264.8) * distanceMpc * 1000;
  return {
    value: Number(kpc.toPrecision(4)),
    unit: 'kpc',
    source: {
      kind: 'measured',
      from: `${arcsec} arcsec of its ${survey} cutout at ${distanceMpc} Mpc`,
    },
  };
}
