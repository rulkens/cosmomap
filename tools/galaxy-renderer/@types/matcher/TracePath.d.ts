import type { TracePathStep } from './TracePathStep';

export type TracePath = {
  readonly score: number;
  readonly steps: readonly TracePathStep[];
};
