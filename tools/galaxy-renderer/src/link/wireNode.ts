import type { GalaxyCurveNode } from '../../../../src/@types/galaxy/GalaxyCurveNode';
import { wireNumber } from './wireNumber';

/** A point as a link writes it, `angle radius width contrast`, to four decimals. */
export function wireNode({ angle, radius, width, contrast }: GalaxyCurveNode): string {
  return [angle, radius, width, contrast].map(wireNumber).join(' ');
}
