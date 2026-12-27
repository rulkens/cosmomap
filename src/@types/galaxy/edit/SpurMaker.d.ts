import type { GalaxyArmCurve } from '../GalaxyArmCurve';
import type { GalaxyCurveNode } from '../GalaxyCurveNode';
import type { SpurSeed } from './SpurSeed';

/** The galaxy generator's spur rules, passed in: the editor's core may not import a Layer. */
export type SpurMaker = {
  /** One spur leaving `arm` at `root`; under two points means no room. */
  readonly one: (
    arms: readonly GalaxyArmCurve[],
    arm: GalaxyArmCurve,
    root: GalaxyCurveNode,
  ) => readonly GalaxyCurveNode[];
  /** What brings arm `armId`, or every arm, to the usual number; null in a tool that invents none. */
  readonly missing:
    | ((arms: readonly GalaxyArmCurve[], armId: string | null) => readonly SpurSeed[])
    | null;
};
