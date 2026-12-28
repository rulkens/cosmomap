import type { TracePathStep } from './TracePathStep';

/** A path's segments, each with its response in row noise units. */
export type TraceCandidatePath = readonly (TracePathStep & { readonly response: number })[];
