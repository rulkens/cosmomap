import type { GalaxyArmCurve } from '../../../../../../@types/galaxy/GalaxyArmCurve';

/** Which class's spur rates a drawn set of arms takes: two main arms or fewer is a grand design. */
export function armClassOf(arms: readonly GalaxyArmCurve[]): 'grand' | 'multi' {
  return arms.filter((curve) => curve.kind === 'arm').length <= 2 ? 'grand' : 'multi';
}
