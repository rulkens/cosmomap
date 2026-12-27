import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';

/** Whether curve `id` leaves `ancestor`, directly or by way of other spurs. */
export function descendsFrom(
  arms: readonly GalaxyArmCurve[],
  id: string,
  ancestor: string,
): boolean {
  const seen = new Set<string>();
  let parent = arms.find((c) => c.id === id)?.parent ?? null;
  while (parent !== null && !seen.has(parent)) {
    if (parent === ancestor) return true;
    seen.add(parent);
    parent = arms.find((c) => c.id === parent)?.parent ?? null;
  }
  return false;
}
