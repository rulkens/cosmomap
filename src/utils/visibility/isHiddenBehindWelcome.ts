import type { VisibilityEntry } from '../../@types/engine/layer/VisibilityEntry';

/** Whether the welcome screen keeps `entry` out of its backdrop: names and structure rings. */
export function isHiddenBehindWelcome(entry: VisibilityEntry): boolean {
  return 'label' in entry || entry.key === 'cosmicStructure' || entry.key === 'milkyWayStructure';
}
