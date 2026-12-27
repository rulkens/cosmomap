import { mulberry32 } from '../../../../../../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyArmCurve } from '../../../../../../@types/galaxy/GalaxyArmCurve';

/** A drawn arm's own random stream: the same arm in the same place draws the same spurs. */
export function spurStream({ nodes }: GalaxyArmCurve): () => number {
  const ends = [nodes[0]!, nodes.at(-1)!].flatMap((n) => [n.angle, n.radius]);
  return mulberry32(ends.reduce((seed, v) => Math.imul(seed, 31) + Math.round(v * 1e4), 0));
}
