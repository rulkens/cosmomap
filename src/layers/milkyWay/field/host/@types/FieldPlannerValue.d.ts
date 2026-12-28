import type { FieldFramePlan } from '../../@types/FieldFramePlan';
import type { GalaxyHostTuning } from './GalaxyHostTuning';

/**
 * `milkyWayPlanner`'s value: the tuning, whose `model` names the row (`fieldModelRowOf`) that draws
 * it, and the one plan this frame encodes and composites; null while the field is off or not yet
 * drawable. The compute and the composite read it from `ctx.snapshot.plans`, never the state.
 */
export type FieldPlannerValue = {
  readonly tuning: GalaxyHostTuning;
  readonly plan: FieldFramePlan;
} | null;
