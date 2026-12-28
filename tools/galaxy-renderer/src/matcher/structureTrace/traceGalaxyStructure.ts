import type { ArmNetLayer } from '../../../@types/matcher/ArmNetLayer';
import type { DustScoreImage } from '../../../@types/matcher/DustScoreImage';
import type { GalaxyCurve } from '../../../../../src/@types/galaxy/GalaxyCurve';
import type { TracedRun } from '../../../@types/matcher/TracedRun';
import type { GalaxyStructureTraceOptions } from '../../../@types/matcher/GalaxyStructureTraceOptions';
import { joinRuns } from './curve/joinRuns';
import { networkWidths } from './curve/networkWidths';
import { selectRuns } from './curve/selectRuns';
import { gridToDisc } from './grid/gridToDisc';
import { sampleGrid } from './grid/sampleGrid';
import { nodeProbability } from './judge/nodeProbability';
import { smooth1d } from './smooth1d';
import { judgeProposals } from './judgeProposals';
import {
  TRACE_COLUMNS,
  TRACE_ROWS,
  TRACE_STEP,
  TRACE_THRESHOLDS,
} from './structureTrace.constants';

/**
 * Arms and spurs of a galaxy image, in its disc plane. Pure and synchronous (tens of seconds),
 * so it can run in a worker. `image.radius` marks disc radius 1; `column` is any linear
 * brightness; `layers` come from parseArmNetWeights on learnedTrace/weights/armNet.f16.bin.
 *
 * A network and ridge filters propose curves on a log-polar grid; a small model fitted on
 * marked galaxies keeps the stretches that look like arms.
 */
export function traceGalaxyStructure(
  image: DustScoreImage,
  layers: readonly ArmNetLayer[],
  options: GalaxyStructureTraceOptions = {},
): GalaxyCurve[] {
  const { innerRadius } = options;
  const { side, evidence, proposals, features, minRow } = judgeProposals(image, layers, options);
  const probabilities = features.map((nodes, c) =>
    nodes.map((node, n) =>
      innerRadius !== undefined && proposals[c]!.rows[n]! < minRow ? 0 : nodeProbability(node),
    ),
  );
  let runs: TracedRun[] = [];
  for (const thresholds of options.dustMap ? TRACE_THRESHOLDS : TRACE_THRESHOLDS.slice(0, 1)) {
    runs = joinRuns(selectRuns(proposals, probabilities, thresholds));
    if (runs.length > 0) break;
  }

  // Azimuthal mean of the observed cells, for each node's contrast.
  const ringMean = Float64Array.from({ length: TRACE_ROWS }, (_, row) => {
    let sum = 0;
    let n = 0;
    for (let i = row * TRACE_COLUMNS; i < (row + 1) * TRACE_COLUMNS; i++)
      if (!side.excluded[i]) {
        sum += side.clean[i]!;
        n++;
      }
    return n > 0 ? sum / n : 0;
  });

  return runs.map(({ points, probability, parent }) => {
    // A spur's first node lies on its parent.
    const joined = [...points];
    if (parent !== null) {
      const [x, y] = gridToDisc(points[0]!);
      const gap = (p: { column: number; row: number }) => {
        const [u, v] = gridToDisc(p);
        return Math.hypot(u - x, v - y);
      };
      const foot = runs[parent]!.points.reduce((a, b) => (gap(b) < gap(a) ? b : a));
      const turns = Math.round((points[0]!.column - foot.column) / TRACE_COLUMNS);
      joined.unshift({ column: foot.column + turns * TRACE_COLUMNS, row: foot.row });
    }
    const positions = joined.map(({ column, row }) => ({
      angle: side.sense * column * TRACE_STEP,
      radius: Math.exp((row - (TRACE_ROWS - 1)) * TRACE_STEP),
    }));
    const widths = networkWidths(evidence, positions);
    const excess = smooth1d(
      joined.map(
        ({ column, row }) =>
          sampleGrid(side.clean, row, column) / (ringMean[Math.round(row)]! + 1e-9) - 1,
      ),
      3,
    );
    return {
      kind: parent === null ? 'arm' : 'spur',
      parent,
      significance: probability,
      nodes: positions.map((position, n) => ({
        ...position,
        width: widths[n]!,
        contrast: excess[n]!,
      })),
    };
  });
}
