import type { armsToWire } from './armsToWire';
import { contentHash } from './contentHash';

/**
 * Names the arms a link's edits are over: ids, parents, points and which maps' curves start where
 * another ends, so a file rebuilt with other maps and the same arms still takes them.
 */
export function armsHash({ a, m }: ReturnType<typeof armsToWire>): string {
  const arms = Object.entries(a).map(([id, { parent, nodes }]) => [id, parent, nodes]);
  const curves = Object.entries(m).map(([id, { nodes }]) => [id, nodes.split(' ')] as const);
  // The shape older links were hashed with.
  const splits = Object.fromEntries(
    curves.flatMap(([id, [angle, radius]]) => {
      const from = curves.find(
        ([other, nodes]) => other !== id && nodes.at(-4) === angle && nodes.at(-3) === radius,
      );
      return from ? [[id, [from[0], Number(angle), Number(radius)]]] : [];
    }),
  );
  return contentHash(JSON.stringify([arms, splits]));
}
