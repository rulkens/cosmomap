import type { SpurMaker } from './SpurMaker';

/** The differences between the tools, as values. */
export type StructureRules = {
  /** Point edits carry spurs, and a spur's first point stays on its parent. */
  readonly spursFollow: boolean;
  /** What a point's radius stays within, in outer radii. */
  readonly radius: readonly [number, number];
  /** What an outline's half-axis stays within. */
  readonly outlineAxis: readonly [number, number];
  /** Ids taken outside the drawing: a new curve reuses none, a copy may name one as its `look`. */
  readonly mapCurveIds: readonly string[];
  readonly newArm: {
    readonly width: number;
    readonly contrast: number;
    readonly look: string | null;
  };
  readonly spurs: SpurMaker;
};
