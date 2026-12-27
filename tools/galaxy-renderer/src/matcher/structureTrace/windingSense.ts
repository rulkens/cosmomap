import type { TraceEvidenceGrid } from '../../../@types/matcher/TraceEvidenceGrid';
import { TRACE_COLUMNS, TRACE_MIN_ROW } from './structureTrace.constants';

/** Heat below this says nothing about which way the arms wind. */
const MIN_HEAT = 0.2;

/**
 * Which way the arms wind, from the crest tangents the network saw, and how one-sided that
 * evidence is (0 = no preference, 1 = every crest agrees).
 *
 * The committed network's tangents are nearly flat (agreement a few thousandths), so both
 * values are close to noise; the node model was fitted on them as they are.
 */
export function windingSense({ arm, sin2 }: TraceEvidenceGrid): {
  sense: 1 | -1;
  agreement: number;
} {
  let twist = 0;
  let mass = 0;
  for (let i = TRACE_MIN_ROW * TRACE_COLUMNS; i < arm.length; i++) {
    const p = arm[i]!;
    if (p <= MIN_HEAT) continue;
    twist += p ** 2 * sin2[i]!;
    mass += p ** 2;
  }
  const sense = twist >= 0 ? 1 : -1;
  return { sense, agreement: mass > 0 ? (sense * twist) / mass : 0 };
}
