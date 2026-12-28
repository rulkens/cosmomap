import type { GalaxyParamKey } from '../../src/data/paramSpec';

/** A param one slider can drive: every `PARAM_SPEC` key but the per-arm `armAges` array. */
export type GalaxySliderKey = Exclude<GalaxyParamKey, 'armAges'>;
