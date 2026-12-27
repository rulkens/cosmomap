import { mulberry32 } from '../../../../../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyArmSpurTuning } from '../@types/GalaxyArmSpurTuning';
import type { GalaxyFieldArmRecord } from '../../../../../@types/galaxy/GalaxyFieldArmRecord';
import type { GalaxyDescription } from '../../../../../@types/galaxy/GalaxyDescription';
import { deriveArmSpurs } from './deriveArmSpurs';

/** "SPUR": this tier's own rng salt, the `deriveArmCloudCount.ts`/"ARMC" precedent. */
const ARM_SPUR_SEED_SALT = 0x53505552;

/**
 * Every arm's spurs, index-parallel to `pattern.arms`. One rng stream advances
 * across the arms in order (not re-salted per arm), as `describeGalaxy`'s clump
 * and wave streams do, so a change of arm count reruns a deterministic prefix.
 */
export function buildArmSpursByArm(
  geometry: GalaxyDescription,
  tuning: GalaxyArmSpurTuning,
  seed: number,
): readonly (readonly GalaxyFieldArmRecord[])[] {
  const { pattern } = geometry.structureSource;
  if (!tuning.enabled || pattern.numArms <= 0) return [];
  const rng = mulberry32((seed ^ ARM_SPUR_SEED_SALT) >>> 0);
  return pattern.arms.map((arm) => deriveArmSpurs(arm, geometry, tuning, rng));
}
