import type { TraceEvidenceGrid } from '../../../../@types/matcher/TraceEvidenceGrid';
import type { TraceProposal } from '../../../../@types/matcher/TraceProposal';
import type { TraceSide } from '../../../../@types/matcher/TraceSide';
import { gaussianBlur } from '../filter/gaussianBlur';
import { gridToDisc } from '../grid/gridToDisc';
import { sampleGrid } from '../grid/sampleGrid';
import { movingMean } from '../movingMean';
import {
  TRACE_COLUMNS,
  TRACE_ROWS,
  TRACE_SLOPES,
  TRACE_STEP,
  TRACE_STRIDE,
} from '../structureTrace.constants';

/** Disc radii across the curve at which the flanks are read. */
const FLANK = 0.1;
/** A linked curve this near (disc radii) lends a node its significance. */
const LINKED_NEAR = 0.04;
const LINKED_FAR = 0.2;
/** From this feature on (log radius, the linked curve) values are read node by node. */
const UNSMOOTHED = 11;

/**
 * The node model's inputs, one row per node of each proposal; the order is the model's.
 * `linked` holds every linked curve's points in the disc plane, with its significance.
 */
export function nodeFeatures(
  proposals: readonly TraceProposal[],
  side: TraceSide,
  evidence: TraceEvidenceGrid,
  linked: readonly (readonly [number, number, number])[],
  image: { readonly reference: number; readonly features: readonly number[] },
): number[][][] {
  const { reference } = image;
  const soft = gaussianBlur(side.contrast, 4);
  const broad = gaussianBlur(side.contrast, 8);
  const heat = gaussianBlur(evidence.arm, 1.5);
  return proposals.map(({ source, columns, rows, significance }) => {
    const size = Math.min(17, rows.length);
    const tilt = movingMean(
      rows.map((row, n) => {
        const a = Math.max(0, n - 1);
        const b = Math.min(rows.length - 1, n + 1);
        return b === a ? 0 : Math.atan((rows[b]! - row) / (columns[b]! - columns[n]! || 1));
      }),
      5,
    );
    const raw = rows.map((row, n) => {
      const column = columns[n]!;
      const radius = Math.exp((row - (TRACE_ROWS - 1)) * TRACE_STEP);
      const reach = FLANK / (radius * TRACE_STEP);
      const dy = reach * Math.cos(tilt[n]!);
      const dx = reach * Math.sin(tilt[n]!);
      const flanks = (grid: Float32Array) =>
        (sampleGrid(grid, row + dy, column - dx) + sampleGrid(grid, row - dy, column + dx)) / 2;
      const want = Math.tan(tilt[n]!) * TRACE_STRIDE;
      let slope = 0;
      TRACE_SLOPES.forEach((v, j) => {
        if (Math.abs(v - want) < Math.abs(TRACE_SLOPES[slope]! - want)) slope = j;
      });
      const y = Math.max(0, Math.min(TRACE_ROWS - 1, Math.round(row)));
      let ridge = 0;
      let response = 0;
      for (const { bank, noise } of side.sets) {
        const v = sampleGrid(bank[slope]!, y, column);
        ridge = Math.max(ridge, v);
        response = Math.max(response, v / noise[y]!);
      }
      const softHere = sampleGrid(soft, row, column);
      const excess = softHere - flanks(soft);
      const heatHere = sampleGrid(heat, row, column);
      const [x, z] = gridToDisc({ column: side.sense * column, row });
      let near = 1;
      let nearSignificance = 0;
      for (const [u, v, s] of linked) {
        const d = Math.hypot(u - x, v - z);
        if (d < near) [near, nearSignificance] = [d, s];
      }
      return [
        Math.log1p(Math.max(0, response)),
        ridge / reference,
        excess / reference,
        sampleGrid(soft, row, column + TRACE_COLUMNS / 2) / reference,
        sampleGrid(broad, row, column) / reference,
        heatHere,
        sampleGrid(evidence.spur, row, column),
        Math.cos(2 * tilt[n]!) * sampleGrid(evidence.cos2, row, column) +
          Math.sin(2 * tilt[n]!) * sampleGrid(evidence.sin2, row, column),
        heatHere - flanks(heat),
        excess,
        softHere,
        Math.log(radius),
        near < LINKED_NEAR ? nearSignificance : 0,
        Math.min(near, LINKED_FAR),
      ];
    });
    const smooth = raw[0]!.map((_, f) => {
      const values = raw.map((node) => node[f]!);
      return f >= UNSMOOTHED ? values : movingMean(values, size);
    });
    const mean = (f: number) => raw.reduce((sum, node) => sum + node[f]!, 0) / raw.length;
    const whole = [mean(5), mean(7), source === 'heat' ? 1 : 0, significance, ...image.features];
    return rows.map((_, n) => [...smooth.map((values) => values[n]!), ...whole]);
  });
}
