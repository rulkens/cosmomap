import type { StructureRules } from '../../../../src/@types/galaxy/edit/StructureRules';
import { CURVE_RADIUS_LIMITS } from '../../../../src/data/galaxy/curveLimits.constants';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { armStrengthOf } from '../../../../src/layers/milkyWay/document/utils/armStrengthOf';
import { armWidthOf } from '../../../../src/layers/milkyWay/document/utils/armWidthOf';
import { inventedMissingSpurs } from '../../../../src/layers/milkyWay/document/utils/invent/spurs/inventedMissingSpurs';
import { inventedSpur } from '../../../../src/layers/milkyWay/document/utils/invent/spurs/inventedSpur';
import { DRAWN_ARMS_USUAL_CONTRAST } from '../../../../src/layers/milkyWay/field/drawnArms/data/drawnArms.constants';

/** An arm's width, outer radii, on a galaxy with none to copy it from. */
const WIDTH = 0.06;

/**
 * How `galaxy` is edited. A drawn arm takes the other arms' width and strength, and on a measured
 * galaxy the first mapped arm's strength as read off its light.
 */
export function structureRulesOf({ arms, maps }: Galaxy): StructureRules {
  return {
    spursFollow: true,
    radius: CURVE_RADIUS_LIMITS,
    outlineAxis: [0.01, 1],
    mapCurveIds: maps.curves.map((curve) => curve.id),
    newArm: {
      width: armWidthOf(arms) ?? WIDTH,
      contrast: armStrengthOf(arms) ?? DRAWN_ARMS_USUAL_CONTRAST,
      look: maps.curves.find((curve) => curve.kind === 'arm')?.id ?? null,
    },
    spurs: { one: inventedSpur, missing: inventedMissingSpurs },
  };
}
