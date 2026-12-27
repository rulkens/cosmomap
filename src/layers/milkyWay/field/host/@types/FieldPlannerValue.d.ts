import type { GalaxyModelName } from '../../../@types/GalaxyModelName';
import type { FieldFramePlan } from '../../@types/FieldFramePlan';
import type { FieldHostTuning } from './FieldHostTuning';

/**
 * `milkyWayPlanner`'s value: the tuning, the row of `FIELD_MODELS` that draws it and the one plan
 * this frame encodes and composites, or null while the field is off or not yet drawable. The
 * compute and the composite read it from `ctx.snapshot.plans`, never the state.
 */
export type FieldPlannerValue = {
  readonly tuning: FieldHostTuning;
  readonly model: Exclude<GalaxyModelName, 'sprites'>;
  readonly plan: FieldFramePlan;
} | null;
