import type { TracePathStep } from '../../../../@types/matcher/TracePathStep';
import {
  TRACE_BASELINE,
  TRACE_MASK_HALF_ROWS,
  TRACE_MASK_PITCH_RANGE,
  TRACE_ROWS,
  TRACE_SEGMENTS,
  TRACE_SLOPES,
  TRACE_STRIDE,
} from '../structureTrace.constants';

const PITCHES = TRACE_SLOPES.map((slope) => Math.atan(slope / TRACE_STRIDE));

/** Removes, in place, every segment running near a path so the next search finds another. */
export function maskPath(rewards: Float32Array, steps: readonly TracePathStep[]): void {
  for (const { segment, row, slope } of steps) {
    const rise = TRACE_SLOPES[slope]!;
    for (let offset = -1; offset <= 1; offset++) {
      const column = (segment + offset + TRACE_SEGMENTS) % TRACE_SEGMENTS;
      const middle = row + offset * rise + rise / 2;
      TRACE_SLOPES.forEach((other, s) => {
        // A much steeper or flatter segment is another curve (a branch): it stays.
        if (Math.abs(PITCHES[s]! - PITCHES[slope]!) > TRACE_MASK_PITCH_RANGE) return;
        const low = Math.max(0, Math.floor(middle - other / 2 - TRACE_MASK_HALF_ROWS));
        const high = Math.min(TRACE_ROWS - 1, Math.ceil(middle - other / 2 + TRACE_MASK_HALF_ROWS));
        for (let r = low; r <= high; r++) {
          if (Math.abs(r + other / 2 - middle) >= TRACE_MASK_HALF_ROWS) continue;
          const i = (s * TRACE_ROWS + r) * TRACE_SEGMENTS + column;
          rewards[i] = Math.min(rewards[i]!, -TRACE_BASELINE);
        }
      });
    }
  }
}
