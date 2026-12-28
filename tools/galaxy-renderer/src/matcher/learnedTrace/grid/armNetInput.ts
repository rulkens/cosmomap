import type { ArmDisc } from '../../../../@types/matcher/ArmDisc';
import type { ArmNetPlanes } from '../../../../@types/matcher/ArmNetPlanes';
import { quantileOf } from '../../../../../utils/math/quantileOf';
import { smooth1d } from '../../structureTrace/smooth1d';
import { ARM_NET_COLUMNS, ARM_NET_ROWS } from '../learnedTrace.constants';

/**
 * The four input planes (features() in tools/arm-tracer-training/grid.py, then net.py): log
 * brightness over the ring median, once per global spread and once clipped, coverage, ln radius.
 * `polarity` -1 makes dust lanes read as arms.
 */
export function armNetInput({ value, covered }: ArmDisc, polarity: 1 | -1): ArmNetPlanes {
  const columns = ARM_NET_COLUMNS;
  const rows = ARM_NET_ROWS;
  const rings: number[] = [];
  const medians: number[] = [];
  for (let row = 0; row < rows; row++) {
    const ring: number[] = [];
    for (let at = row * columns; at < (row + 1) * columns; at++)
      if (covered[at]) ring.push(value[at]!);
    // A nearly unseen ring says nothing about its own level; it borrows its neighbours'.
    if (ring.length < 16) continue;
    rings.push(row);
    medians.push(quantileOf(ring, 0.5));
  }
  const filled = Float64Array.from({ length: rows }, (_, row) => {
    if (rings.length === 0) return 1;
    const next = rings.findIndex((r) => r >= row);
    if (next === 0) return medians[0]!;
    if (next < 0) return medians.at(-1)!;
    const t = (row - rings[next - 1]!) / (rings[next]! - rings[next - 1]!);
    return medians[next - 1]! + t * (medians[next]! - medians[next - 1]!);
  });
  const level = smooth1d(filled, 3);
  const floor = 1e-3 * level.reduce((a, b) => Math.max(a, b), 1e-9);

  const log = new Float32Array(rows * columns);
  let squares = 0;
  let seen = 0;
  for (let at = 0; at < log.length; at++) {
    if (!covered[at]) continue;
    const median = Math.max(level[Math.floor(at / columns)]!, floor);
    log[at] = Math.log((Math.max(value[at]!, 0) + 0.1 * median) / (1.1 * median));
    squares += log[at]! ** 2;
    seen++;
  }
  const spread = Math.sqrt(squares / Math.max(seen, 1)) + 1e-3;

  const data = new Float32Array(4 * rows * columns);
  const size = rows * columns;
  for (let at = 0; at < size; at++) {
    const row = Math.floor(at / columns);
    data[at] = (polarity * Math.min(4, Math.max(-4, log[at]! / spread))) / 2;
    data[size + at] = covered[at] ? (polarity * Math.min(3, Math.max(-3, log[at]!))) / 1.5 : 0;
    data[2 * size + at] = covered[at]!;
    data[3 * size + at] = (2 * (row + 0.5)) / rows - 1;
  }
  return { channels: 4, height: rows, width: columns, data };
}
