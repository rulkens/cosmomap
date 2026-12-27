import type { GalaxyCurveNode } from '../../../../../@types/galaxy/GalaxyCurveNode';

/** A spur to be added: the arm it leaves and its points. */
export type SpurSeed = { readonly parent: string; readonly nodes: readonly GalaxyCurveNode[] };
