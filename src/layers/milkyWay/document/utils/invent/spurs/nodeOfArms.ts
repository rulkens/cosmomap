import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';

/** A node of some arm between the two radii, its ends aside, with the arm's index; null if none. */
export function nodeOfArms(
  random: () => number,
  arms: readonly { readonly nodes: readonly GalaxyCurveNode[] }[],
  least: number,
  most: number,
): { node: GalaxyCurveNode; parent: number } | null {
  const at = arms.flatMap((arm, parent) =>
    arm.nodes
      .slice(1, -1)
      .filter((node) => node.radius > least && node.radius < most)
      .map((node) => ({ node, parent })),
  );
  return at[Math.floor(random() * at.length)] ?? null;
}
