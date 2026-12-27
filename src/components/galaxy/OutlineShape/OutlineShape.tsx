import type { PointerEvent } from 'react';
import type { GalaxyOutline } from '../../../@types/galaxy/GalaxyOutline';
import { ellipsePoint } from '../../../utils/galaxy/structure/ellipsePoint';

export type OutlineShapeProps = {
  outline: GalaxyOutline;
  /** Null where the point cannot be drawn. */
  toScreen: (angle: number, radius: number) => readonly [number, number] | null;
  /** Drawing units per screen pixel. */
  px: number;
  colour: string;
  shade: string;
  selected: boolean;
  /** The handles' `data-handle`, with `-a` or `-b` after it. */
  name: string;
  onGrab: (part: 'a' | 'b', e: PointerEvent<SVGElement>) => void;
};

/**
 * A bulge or bar outline in the disc plane, with a handle at the end of each axis. The picture it
 * lies on supplies `toScreen`.
 */
function OutlineShape({ outline, toScreen, px, ...props }: OutlineShapeProps) {
  let near = 0;
  const points = Array.from({ length: 97 }, (_, i) => {
    const p = ellipsePoint(outline, i / 96, near);
    near = p.angle;
    return toScreen(p.angle, p.radius);
  });
  const path = points.map((p, i) => (p ? `${i && points[i - 1] ? 'L' : 'M'}${p.join(' ')}` : ''));
  const handles = [
    { part: 'a' as const, at: ellipsePoint(outline, 0) },
    { part: 'b' as const, at: ellipsePoint(outline, 0.25) },
  ];
  return (
    <g>
      <path
        d={path.join('')}
        fill="none"
        stroke={props.colour}
        strokeWidth={props.selected ? 3 : 1.8}
        vectorEffect="non-scaling-stroke"
      />
      {handles.map(({ part, at }) => {
        const centre = toScreen(at.angle, at.radius);
        if (!centre) return null;
        const [x, y] = centre;
        return (
          <circle
            key={part}
            data-handle={`${props.name}-${part}`}
            cx={x}
            cy={y}
            r={6 * px}
            fill={props.colour}
            stroke={props.shade}
            vectorEffect="non-scaling-stroke"
            // A host layer may take no pointer events; the handles must say they do.
            pointerEvents="all"
            onPointerDown={(e) => props.onGrab(part, e)}
          />
        );
      })}
    </g>
  );
}

export default OutlineShape;
