import { DUST_GUIDE_FLOOR } from '../data/dustGuideFloor.constants';
import { DUST_LIBRARY_STEP } from '../data/dustLibraryStep.constants';
import { DUST_LIBRARY_UNKNOWN } from '../data/dustLibraryUnknown.constants';
import type { GalaxyDustPatchSource } from '../@types/GalaxyDustPatchSource';
import type { GalaxyDustExemplar } from '../@types/GalaxyDustExemplar';
import type { GalaxyDustGuide } from '../../../src/layers/milkyWay/field/dustGen/@types/GalaxyDustGuide';
import type { GalaxyDustLibrary } from '../@types/GalaxyDustLibrary';
import { dustRingExcess } from './dustRingExcess';
import { extendDustCurves } from './extendDustCurves';
import { quiltDustResidual } from './quiltDustResidual';
import { splitDustGuide } from './splitDustGuide';

/** Rings the outer slope is read from when a profile must run past the data. */
const SLOPE_RINGS = 8;
/**
 * Borrowed texture does not continue the lanes around it, so at full strength it reads as dark
 * blotches; the network adds the fine structure back.
 */
const FILL_TEXTURE = 0.5;
/** Measured cells a galaxy needs before its fill borrows only from itself. */
const OWN_SHARE = 0.35;

/**
 * A measured guide with every cell filled. Measured cells are kept; the rest follow the
 * structure's arms, the galaxy's ring profile and patches of measured residual (its own when
 * enough is measured, else the library's).
 */
export function completeDustGuide(
  target: GalaxyDustExemplar,
  library: GalaxyDustLibrary,
  rMin: number,
  seed: number,
): GalaxyDustGuide {
  const { az, rings, column, coverage } = target.guide;
  const structure = extendDustCurves(target.structure, target.guide, rMin);
  const own = splitDustGuide({ guide: target.guide, structure }, rMin);
  const patches = library.patches.map(
    (cells): GalaxyDustPatchSource => ({
      az: library.az,
      rings: library.rings,
      residual: Float32Array.from(cells, (step) => step * DUST_LIBRARY_STEP),
      known: Uint8Array.from(cells, (step) => (step === DUST_LIBRARY_UNKNOWN ? 0 : 1)),
    }),
  );
  const share = own.known.reduce((total, one) => total + one, 0) / (az * rings);
  const sources = share >= OWN_SHARE ? [own] : [...patches, own];

  const armGain = Number.isNaN(own.armGain) ? library.armGain : own.armGain;

  const profile = Float32Array.from(own.profile);
  const valid = [...profile.keys()].filter((ring) => !Number.isNaN(profile[ring]!));
  if (valid.length === 0) {
    profile.set(library.profile);
  } else {
    const first = valid[0]!;
    const last = valid[valid.length - 1]!;
    const from = valid[Math.max(0, valid.length - SLOPE_RINGS)]!;
    const slope = Math.min(0, (profile[last]! - profile[from]!) / Math.max(1, last - from));
    for (let ring = 0; ring < rings; ring++) {
      if (!Number.isNaN(profile[ring]!)) continue;
      if (ring > last) profile[ring] = profile[last]! + slope * (ring - last);
      else if (ring < first) profile[ring] = profile[first]!;
      else {
        const below = valid.filter((one) => one < ring).pop()!;
        const above = valid.find((one) => one > ring)!;
        const t = (ring - below) / (above - below);
        profile[ring] = profile[below]! + t * (profile[above]! - profile[below]!);
      }
    }
  }

  const residual = quiltDustResidual(own, sources, seed);
  // Arms and patches can stack: nothing made up is brighter than what its ring band measures.
  const excess = own.known.includes(1) ? dustRingExcess([own], rings) : library.excess;
  const ceiling = profile.map((level, ring) => level + excess[ring]!);
  const filled = column.map((value, cell) => {
    if (own.known[cell]) return value;
    const ring = Math.floor(cell / az);
    const level = profile[ring]! + armGain * own.arms[cell]! + FILL_TEXTURE * residual[cell]!;
    const synthetic =
      Math.max(Math.exp(Math.min(level, ceiling[ring]!)) - DUST_GUIDE_FLOOR, 0) * own.mean;
    // A partly measured cell keeps its measured part.
    return synthetic + coverage[cell]! * (value - synthetic);
  });
  return { az, rings, column: filled, coverage: new Float32Array(az * rings).fill(1) };
}
