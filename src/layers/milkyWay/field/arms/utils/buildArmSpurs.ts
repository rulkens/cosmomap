/**
 * buildArmSpurs — interarm spurs ("feathers"): short `GalaxyFieldArmRecord`s
 * rooted along each parent arm, rendered by the shared ridge vocabulary like
 * an ordinary arm (`deriveArmSpurs` derives one arm's; the particle cloud
 * is `deriveArmSpurCloudCount`'s side). Pure, no engine state.
 */
import type { GalaxyArmSpurTuning } from '../@types/GalaxyArmSpurTuning';
import type { GalaxyFieldArmRecord } from '../../../../../@types/galaxy/GalaxyFieldArmRecord';
import type { GalaxyDescription } from '../../../../../@types/galaxy/GalaxyDescription';
import { buildArmSpursByArm } from './buildArmSpursByArm';

export function buildArmSpurs(
  geometry: GalaxyDescription,
  tuning: GalaxyArmSpurTuning,
  seed: number,
): readonly GalaxyFieldArmRecord[] {
  return buildArmSpursByArm(geometry, tuning, seed).flat();
}
