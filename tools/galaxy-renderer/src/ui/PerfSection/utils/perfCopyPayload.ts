import type { GalaxyLook } from '../../../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import type { DebugState } from '../../../../@types/state/DebugState';
import { PERF_SLIDER_GROUPS } from '../../../data/perfSliderGroups';
import { heldBy } from '../../RenderSliderGroups/utils/heldBy';

/** The section's copy payload: every table knob's current value, by bag. */
export function perfCopyPayload(
  look: GalaxyLook,
  debug: DebugState,
): Record<string, Record<string, number>> {
  const payload: Record<string, Record<string, number>> = {};
  for (const { sliders } of PERF_SLIDER_GROUPS[look.model]) {
    for (const spec of sliders) (payload[spec.bag] ??= {})[spec.key] = heldBy(spec, look, debug);
  }
  return payload;
}
