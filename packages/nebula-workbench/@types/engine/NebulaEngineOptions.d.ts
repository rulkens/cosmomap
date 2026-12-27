import type { PerfReport } from '@cosmomap/shared/src/@types/engine/PerfReport';

export type NebulaEngineOptions = {
  readonly onPerf?: (report: PerfReport) => void;
  /** Width of the panel over the canvas's right edge, CSS px: the view centres beside it. */
  readonly insetRightPx?: number;
};
