import type { ArmField } from '../../@types/ArmField';
import { REDRAW_MOST_STRENGTH } from '../../data/redraw.constants';

/** A place's arm as two numbers, how much on one and on which side of it, into `out`. */
export function armLookOf(
  field: ArmField,
  usual: number,
  x: number,
  z: number,
  out: [number, number],
): void {
  const offset = field.offset(x, z);
  const on = Math.min(REDRAW_MOST_STRENGTH, Math.max(0, field.strength(x, z) / usual));
  out[0] = on * Math.exp(-offset * offset);
  out[1] = out[0] * offset;
}
