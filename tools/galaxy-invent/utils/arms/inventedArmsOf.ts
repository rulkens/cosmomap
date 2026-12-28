import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import { hubbleStageOf } from '../../../../src/services/engine/galaxyGenerator/shared/hubbleStageOf';
import { nameCurves } from '../../../../src/utils/galaxy/structure/curves/nameCurves';
import { keyedStream } from '../../../../src/layers/milkyWay/field/drawnArms/utils/keyedStream';
import { INVENTED_SHAPE_LIMITS } from '../../data/inventedShapeLimits.constants';
import { fadedArmEnd } from './fadedArmEnd';
import { inventArms } from './inventArms';
import { sparseNodes } from './sparseNodes';
import { swollenNodes } from './swollenNodes';

/** `inventArms` for a galaxy of a type: named, main arms swelling and faded past their ends, few points. */
export function inventedArmsOf({
  hubbleType,
  ...args
}: Omit<Parameters<typeof inventArms>[0], 'stage'> & {
  hubbleType: string;
}): readonly GalaxyArmCurve[] {
  const stage = hubbleStageOf(hubbleType);
  // A count asked for is met: a set that could not fit it is drawn over.
  let curves = inventArms({ ...args, stage });
  for (let again = 1; again <= 8 && args.armCount !== undefined; again++) {
    if (curves.filter((curve) => curve.kind === 'arm').length === args.armCount) break;
    curves = inventArms({ ...args, stage, seed: args.seed + again * 7919 });
  }
  const named = nameCurves(curves);
  return named.map((curve) => {
    let whole = curve;
    if (curve.kind === 'arm') {
      // A stream of the arm's own: no other draw of the seed moves.
      const nodes = swollenNodes(curve.nodes, keyedStream(args.seed, `${curve.id} width`));
      whole = fadedArmEnd({ ...curve, nodes }, INVENTED_SHAPE_LIMITS.armFadePastEnd);
    }
    const roots = named.filter((c) => c.parent === curve.id).map((c) => c.nodes[0]!);
    return { ...whole, nodes: sparseNodes(whole.nodes, roots) };
  });
}
