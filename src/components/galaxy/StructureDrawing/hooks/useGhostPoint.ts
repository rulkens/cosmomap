import { useEffect, useRef } from 'react';
import type { DiscProjection } from '../../../../@types/galaxy/edit/DiscProjection';
import type { GalaxyCurveNode } from '../../../../@types/galaxy/GalaxyCurveNode';
import { ghostOnCurve } from '../../../../utils/galaxy/structure/curves/ghostOnCurve';
import { curveSegment } from '../../../../utils/galaxy/structure/curves/nodes/curveSegment';

/**
 * The point a press would add to the picked line, drawn by writing the circle's attributes:
 * it follows the pointer without a React render.
 */
export function useGhostPoint(
  nodes: readonly GalaxyCurveNode[] | null,
  projection: DiscProjection,
  px: number,
) {
  const circle = useRef<SVGCircleElement>(null);

  const hide = (): void => circle.current?.setAttribute('visibility', 'hidden');
  useEffect(() => {
    hide();
  }, [nodes, projection, px]);

  /** Where on the line a press at `(x, y)` would add, showing or hiding the ghost. */
  const track = (x: number, y: number, target: EventTarget): number | null => {
    hide();
    if (!nodes || (target as Element).closest('[data-handle]')) return null;
    const { wrap } = projection;
    // A picture that runs angle across repeats the line a turn to either side.
    const shifts = wrap ? [-2, -1, 0, 1, 2].map((turn) => turn * wrap) : [0];
    const place = (n: { angle: number; radius: number }): readonly [number, number] =>
      projection.toScreen(n.angle, n.radius) ?? [Infinity, Infinity];
    const best = ghostOnCurve(nodes, [x, y], place, px, shifts);
    if (!best) return null;
    const segment = Math.floor(best.at);
    const [gx, gy] = place(curveSegment(nodes, segment)(best.at - segment));
    circle.current?.setAttribute('cx', String(gx + best.shift));
    circle.current?.setAttribute('cy', String(gy));
    circle.current?.setAttribute('visibility', 'visible');
    return best.at;
  };

  return { circle, track, hide };
}
