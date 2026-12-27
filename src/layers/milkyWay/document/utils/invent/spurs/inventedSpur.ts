import type { GalaxyArmCurve } from '../../../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';
import { INVENTED_ARMS } from '../../../data/inventedArms.constants';
import { armClassOf } from './armClassOf';
import { armWindingOf } from './armWindingOf';
import { shadedNodes } from '../arms/shadedNodes';
import { sparseNodes } from '../arms/sparseNodes';
import { spiralCurve } from '../arms/spiralCurve';
import { spurStream } from './spurStream';

/** One branch off `arm` at `root`, outwards, with the middle of the generator's opening and length. */
export function inventedSpur(
  arms: readonly GalaxyArmCurve[],
  arm: GalaxyArmCurve,
  root: GalaxyCurveNode,
): GalaxyCurveNode[] {
  const { opening, length, end, contrast, secondaryContrast } = INVENTED_ARMS;
  const { pitch, hand } = armWindingOf(arm);
  const nodes = spiralCurve({
    random: spurStream(arm),
    radius: root.radius,
    angle: root.angle,
    pitch: pitch + (opening.least + opening.most) / 2,
    hand,
    width: 0.8,
    contrast: 1,
    end: end.most,
    length: (length.least + length.most) / 2,
  });
  const strength = contrast.branch * secondaryContrast[armClassOf(arms)];
  return sparseNodes(shadedNodes(nodes, 'spur', strength));
}
