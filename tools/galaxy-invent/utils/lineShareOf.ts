import {
  FULL_LINE_YOUNG_SHARE,
  LINE_SHARE,
} from '../../../src/layers/milkyWay/field/lightGuide/data/lineLight.constants';

/** H-alpha over starlight of a disc that has this young share and no measured line light. */
export function lineShareOf(youngShare: number): number {
  const share = LINE_SHARE * Math.min(1, youngShare / FULL_LINE_YOUNG_SHARE);
  return share / (1 - share);
}
