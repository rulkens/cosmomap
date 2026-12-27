import type { StructureRules } from '../../../../../src/@types/galaxy/edit/StructureRules';
import { inventedSpur } from '../../../../../src/layers/milkyWay/document/utils/invent/spurs/inventedSpur';

/** A photo's lines are traced one by one, so a spur stays put when its arm's point moves. */
export const CURATOR_STRUCTURE_RULES: StructureRules = {
  spursFollow: false,
  radius: [0.005, Infinity],
  outlineAxis: [0.01, Infinity],
  mapCurveIds: [],
  newArm: { width: 0.06, contrast: 0.5, look: null },
  // A photo's spurs are traced, never generated.
  spurs: { one: inventedSpur, missing: null },
};
