import type { PackedPainting } from '../@types/PackedPainting';
import type { PaintArm } from '../@types/PaintArm';
import type { PaintDescription } from '../@types/PaintDescription';
import { DRAWN_ARMS_LANE_OFFSET, DRAWN_ARMS_RINGS } from '../data/drawnArms.constants';
import { curvePoints } from './curvePoints';
import { ringPlace } from './ringPlace';
import { ringsOf } from './ringsOf';
import { stubTaper } from './stubTaper';
import { upsampleKnots } from './upsampleKnots';

/** An arm's strength along its knots: it trails in and out over a length, never stops on a line. */
const fade = (n: number): number[] =>
  Array.from({ length: n }, (_, i) => {
    const t = Math.min(1, Math.min(i, n - 1 - i) / Math.max(1, Math.min(3, (n - 1) / 2)));
    return t * t * (3 - 2 * t);
  });

/** The points drawn along one arm, twelve floats each as the shader's `Point` has them. */
function pointsOf(arm: PaintArm): number[] {
  const { px, py } = curvePoints(arm);
  const u = upsampleKnots(arm.u);
  const lw = upsampleKnots(Array.from(arm.lw, (w, i) => w + arm.dw[i]!));
  const taper = !arm.main || arm.a.length <= 6 ? stubTaper(arm) : upsampleKnots(fade(arm.a.length));
  const [ay, ao, ad, off] = [arm.ay, arm.ao, arm.ad, arm.off].map((v) => upsampleKnots(v));
  const last = px.length - 1;
  const out: number[] = [];
  for (let i = 0; i <= last; i++) {
    const [a, b] = [Math.max(0, i - 1), Math.min(last, i + 1)];
    const angle = 2 * Math.atan2(py[b]! - py[a]!, px[b]! - px[a]!);
    const width = Math.max(Math.exp(lw[i]!), 0.035 * Math.exp(u[i]!));
    out.push(px[i]!, py[i]!, lw[i]!, taper[i]!, ay![i]!, ao![i]!, ad![i]!, off![i]!);
    out.push(Math.cos(angle), Math.sin(angle), width, 0);
  }
  return out;
}

/** A description as the painting shader reads it: its points, ring tables, bar and disc's end. */
export function packPainting(d: PaintDescription, radiusKpc: number): PackedPainting {
  const points: number[] = [];
  const arms = new Float32Array(8 * d.arms.length);
  d.arms.forEach((arm, i) => {
    const own = pointsOf(arm);
    const xs = own.filter((_, at) => at % 12 === 0);
    const ys = own.filter((_, at) => at % 12 === 1);
    arms.set([points.length / 12, own.length / 12, 0, 0], 8 * i);
    arms.set([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], 8 * i + 4);
    points.push(...own);
  });

  const lop = Array.from({ length: 12 }, (_, i) => {
    const [part, harmonic] = [Math.floor(i / 4), i % 4];
    return ringsOf(Array.from({ length: 6 }, (_, k) => d.lop[part * 24 + k * 4 + harmonic]!));
  });
  const columns = [ringsOf(d.py), ringsOf(d.po), ringsOf(d.pd), ...lop];
  const rings = new Float32Array(columns.length * DRAWN_ARMS_RINGS);
  columns.forEach((column, c) =>
    column.forEach((value, ring) => (rings[ring * columns.length + c] = value)),
  );

  const { bar, end } = d;
  // A bar's lanes are on its leading side: against the way the arms wind outwards.
  const winding = d.arms.reduce(
    (sum, { a, u, main }) =>
      main ? sum + (a[a.length - 1]! - a[0]!) * (u[u.length - 1]! - u[0]!) : sum,
    0,
  );
  return {
    points: Float32Array.from(points),
    arms,
    rings,
    uniforms: {
      arms: d.arms.length,
      points: points.length / 12,
      radiusKpc,
      bar: bar
        ? [bar.angle, bar.length, bar.ratio, (winding < 0 ? 1 : -1) * DRAWN_ARMS_LANE_OFFSET]
        : [0, 0, 0, 0],
      end: [end[0]!, end[1]!, end[2]!, end[3]!],
      endRest: [end[4]!, end[5]!, end[6]!, 0],
      kc: d.kc,
      atBarEnd: bar ? Math.exp(columns[0]![ringPlace(1.2 * bar.length).low]! - 1.5) : 0,
    },
  };
}
