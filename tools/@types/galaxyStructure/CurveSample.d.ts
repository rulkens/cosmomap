import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';

/** A point along a densified curve with its disc-plane position. */
export type CurveSample = GalaxyCurveNode & { readonly x: number; readonly y: number };
