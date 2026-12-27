import type { ArmDisc } from '../../../../@types/matcher/ArmDisc';
import { ARM_NET_COLUMNS, ARM_NET_ROWS } from '../learnedTrace.constants';

/** Brightness over its ring's mean, minus 1; 0 where unseen. */
export function armContrast({ value, covered }: ArmDisc): Float32Array {
  const out = new Float32Array(value.length);
  for (let row = 0; row < ARM_NET_ROWS; row++) {
    let sum = 0;
    let count = 0;
    for (let at = row * ARM_NET_COLUMNS; at < (row + 1) * ARM_NET_COLUMNS; at++)
      if (covered[at]) {
        sum += value[at]!;
        count++;
      }
    const mean = sum / Math.max(count, 1);
    for (let at = row * ARM_NET_COLUMNS; at < (row + 1) * ARM_NET_COLUMNS; at++)
      out[at] = covered[at] ? value[at]! / (mean + 1e-9) - 1 : 0;
  }
  return out;
}
