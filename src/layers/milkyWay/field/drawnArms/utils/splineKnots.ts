import { DRAWN_ARMS_KNOT_STEP, DRAWN_ARMS_RMIN } from '../data/drawnArms.constants';
import type { DrawnArmsRequest } from '../@types/DrawnArmsRequest';

/**
 * A curve's nodes as knots evenly spaced in (ln r, unwrapped angle), from the inner end out; null
 * for a curve of one node. The curve ends where drawn.
 */
export function splineKnots(
  nodes: DrawnArmsRequest['arms'][number]['nodes'],
): { a: number[]; u: number[]; w: number[]; c: number[] } | null {
  if (nodes.length < 2) return null;
  const a = nodes.map((node) => node.angle);
  for (let i = 1; i < a.length; i++) {
    a[i] = a[i]! - 2 * Math.PI * Math.round((a[i]! - a[i - 1]!) / (2 * Math.PI));
  }
  const u = nodes.map((node) => Math.log(Math.max(node.radius, DRAWN_ARMS_RMIN)));
  const w = nodes.map((node) => node.width);
  const c = nodes.map((node) => node.contrast);
  if (u.at(-1)! < u[0]!) for (const column of [a, u, w, c]) column.reverse();

  const s = [0];
  for (let i = 1; i < a.length; i++) {
    s.push(s[i - 1]! + Math.hypot(a[i]! - a[i - 1]!, u[i]! - u[i - 1]!));
  }
  const length = s.at(-1)!;
  const count = Math.max(3, Math.round(length / DRAWN_ARMS_KNOT_STEP) + 1);
  const knots = { a: [] as number[], u: [] as number[], w: [] as number[], c: [] as number[] };
  for (let k = 0, i = 0; k < count; k++) {
    const q = (length * k) / (count - 1);
    while (i < s.length - 2 && s[i + 1]! < q) i++;
    const part = Math.min(1, (q - s[i]!) / (s[i + 1]! - s[i]! || 1));
    const at = (column: number[]) => column[i]! + (column[i + 1]! - column[i]!) * part;
    knots.a.push(at(a));
    knots.u.push(at(u));
    knots.w.push(at(w));
    knots.c.push(at(c));
  }
  return knots;
}
