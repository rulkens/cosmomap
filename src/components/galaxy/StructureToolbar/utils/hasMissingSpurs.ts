import type { SpurMaker } from '../../../../@types/galaxy/edit/SpurMaker';
import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';

const known = new WeakMap<readonly GalaxyArmCurve[], Map<string | null, boolean>>();

/**
 * Whether generating would add a spur. The generator runs once for a list of arms and a target,
 * not on every render that asks.
 */
export function hasMissingSpurs(
  missing: NonNullable<SpurMaker['missing']>,
  arms: readonly GalaxyArmCurve[],
  armId: string | null,
): boolean {
  const of = known.get(arms) ?? new Map<string | null, boolean>();
  known.set(arms, of);
  const answer = of.get(armId) ?? missing(arms, armId).length > 0;
  of.set(armId, answer);
  return answer;
}
