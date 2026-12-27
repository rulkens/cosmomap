import type { SpurSeed } from '../../../src/layers/milkyWay/@types/galaxy/structure/SpurSeed';
import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import { sampleCurve } from '../../../src/utils/galaxy/structure/curves/nodes/sampleCurve';
import { normalDraw } from '../../../src/utils/random/normalDraw';
import { INVENTED_ARMS } from '../../../src/layers/milkyWay/document/data/inventedArms.constants';
import { armClassOf } from './armClassOf';
import { armWindingOf } from './armWindingOf';
import { branchSpur } from '../../../src/layers/milkyWay/document/utils/invent/spurs/branchSpur';
import { curveFits } from '../../../src/layers/milkyWay/document/utils/invent/arms/curveFits';
import { featherSpur } from '../../../src/layers/milkyWay/document/utils/invent/spurs/featherSpur';
import { nodeOfArms } from '../../../src/layers/milkyWay/document/utils/invent/spurs/nodeOfArms';
import { runOf } from '../../../src/layers/milkyWay/document/utils/invent/arms/runOf';
import { shadedNodes } from '../../../src/layers/milkyWay/document/utils/invent/arms/shadedNodes';
import { sparseNodes } from '../../../src/layers/milkyWay/document/utils/invent/arms/sparseNodes';
import { spurStream } from './spurStream';

/** Candidates tried for each spur an arm should have. */
const TRIES = 8;

/**
 * The branches and feathers that bring arm `armId`, or every arm, to the number such arms have.
 * An arm's candidates depend on the arm alone and are refused only for crossing a curve, so with
 * its own result added a second call gives nothing.
 */
export function inventedMissingSpurs(
  arms: readonly GalaxyArmCurve[],
  armId: string | null,
): SpurSeed[] {
  const { branches, segments, feathers, contrast, secondaryContrast } = INVENTED_ARMS;
  const kind = armClassOf(arms);
  // Feathers are drawn from -0.6 to 1 times the most: this is the middle.
  const ticks = 0.2 * feathers.mostPerR[kind];
  // Sampled: points stand too far apart to test a crossing on.
  const sampled = (nodes: GalaxyArmCurve['nodes']) => ({ nodes: sampleCurve(nodes) });
  const curves = arms.map((curve) => sampled(curve.nodes));
  const added: SpurSeed[] = [];
  arms.forEach((arm, parent) => {
    if (arm.kind !== 'arm' || (armId !== null && arm.id !== armId)) return;
    const along = [sampled(arm.nodes)];
    const run = runOf(along[0]!.nodes);
    const usual = Math.round((branches[kind] + segments[kind] + ticks) * run);
    let wanted = usual - arms.filter((c) => c.parent === arm.id).length;
    const random = spurStream(arm);
    const spread = (by: number) => Math.exp(by * normalDraw(random));
    const { pitch, hand } = armWindingOf(arm);
    for (let i = 0; i < usual * TRIES && wanted > 0; i++) {
      const feather = random() * (branches[kind] + ticks) < ticks;
      const at = feather
        ? nodeOfArms(random, along, 0.2, 0.65)
        : nodeOfArms(random, along, 0.18, 0.62);
      if (!at) continue;
      const strength = feather
        ? contrast.feather * spread(0.35)
        : contrast.branch * secondaryContrast[kind] * spread(0.3);
      const nodes = feather
        ? featherSpur(random, at.node, hand)
        : branchSpur({ random, node: at.node, pitch, hand, inwards: random() < 0.2 });
      if (!curveFits(curves, nodes, parent)) continue;
      const seed = {
        parent: arm.id,
        nodes: sparseNodes(shadedNodes(nodes, 'spur', strength)),
      };
      curves.push(sampled(seed.nodes));
      added.push(seed);
      wanted--;
    }
  });
  return added;
}
