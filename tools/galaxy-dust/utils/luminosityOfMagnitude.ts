import type { GalaxyMagnitudeSeedEntry } from '../@types/GalaxyMagnitudeSeedEntry';

/**
 * The Milky Way's M_r: Licquia+2015 (arXiv:1508.04446) state M_r - 5 log h = -21.00, taken at
 * h = 0.7, the scale the galaxies' redshift-independent distances are on to within 0.1 mag.
 */
const MILKY_WAY_M_R = -21.77;

/**
 * A galaxy's r-band light seen face on, in Milky Way = 1. A B magnitude goes through Lupton's
 * B = g + 0.313 (g-r) + 0.227, its g-r from the entry's B-V (Jester+2005) where it has one, else
 * `gr`. No k-correction: every seeded galaxy is within z = 0.04.
 */
export function luminosityOfMagnitude(entry: GalaxyMagnitudeSeedEntry, gr: number): number {
  const faceOn = entry.magnitude - entry.foreground - entry.inclination;
  const colour = entry.bv === undefined ? gr : 1.02 * entry.bv - 0.22;
  const r = entry.band === 'B' ? faceOn - 1.313 * colour - 0.227 : faceOn;
  const absolute = r - 5 * Math.log10(entry.distanceMpc * 1e5);
  return 10 ** (-0.4 * (absolute - MILKY_WAY_M_R));
}
