import { useState, type PointerEvent } from 'react';
import type { DiscProjection } from '../../../@types/galaxy/edit/DiscProjection';
import type { StructureGrab } from '../../../@types/galaxy/edit/StructureGrab';
import type { GalaxyArmCurve } from '../../../@types/galaxy/GalaxyArmCurve';
import { moveHandleAt } from '../../../utils/galaxy/structure/draw/moveHandleAt';
import { pointerOnSvg } from '../../../utils/galaxy/structure/draw/pointerOnSvg';
import { widthEnds } from '../../../utils/galaxy/structure/draw/widthEnds';
import ArmMoveIcon from '../../../../packages/shared/src/components/icons/ArmMoveIcon/ArmMoveIcon';
import TurnCopies from '../TurnCopies/TurnCopies';
import {
  MOVE_HANDLE_GAP_PX,
  MOVE_HANDLE_RADIUS_PX,
  WIDTH_SQUARE_CLEARANCE_PX,
} from './data/pointHandleSizes.constants';

export type PointHandlesProps = {
  readonly curve: GalaxyArmCurve;
  readonly node: number | null;
  readonly projection: DiscProjection;
  /** Drawing units per screen pixel. */
  readonly px: number;
  readonly onGrab: (grab: StructureGrab, e: PointerEvent<SVGElement>) => void;
};

/** The picked curve's handles: its points, the width at the held one, and the move handle. */
function PointHandles({ curve, node, projection, px, onGrab }: PointHandlesProps) {
  const held = node !== null && curve.nodes[node] ? node : null;
  // The point under the pointer is what the wheel will widen; its squares only preview that.
  const [over, setOver] = useState<number | null>(null);
  const preview = over !== held && over !== null && curve.nodes[over] ? over : null;
  const move = moveHandleAt(curve.nodes, projection, MOVE_HANDLE_GAP_PX * px);
  const middle = curve.nodes[Math.floor(curve.nodes.length / 2)]!;
  return (
    <TurnCopies wrap={projection.wrap}>
      {/* The squares come first: where they overlap a point, the point wins the press. */}
      {[preview, held].map(
        (at) =>
          at !== null &&
          widthEnds(curve.nodes, at).map((end, side) => {
            const n = curve.nodes[at]!;
            const centre = projection.toScreen(n.angle, n.radius);
            const square = projection.toScreen(end.angle, end.radius);
            if (!centre || !square) return null;
            const [cx, cy] = centre;
            let [x, y] = square;
            let slack = 0;
            // Out from under the point on a band narrower than the handles.
            const reach = Math.hypot(x - cx, y - cy);
            if (reach < WIDTH_SQUARE_CLEARANCE_PX * px && reach > 0) {
              x = cx + ((x - cx) * WIDTH_SQUARE_CLEARANCE_PX * px) / reach;
              y = cy + ((y - cy) * WIDTH_SQUARE_CLEARANCE_PX * px) / reach;
              const mark = projection.fromScreen(x, y, n);
              if (mark) {
                slack =
                  Math.hypot(
                    mark.radius * Math.cos(mark.angle) - n.radius * Math.cos(n.angle),
                    mark.radius * Math.sin(mark.angle) - n.radius * Math.sin(n.angle),
                  ) -
                  n.width / 2;
              }
            }
            return (
              <rect
                key={`${at}-${side}`}
                data-handle={at === held ? 'width' : undefined}
                pointerEvents={at === held ? 'all' : 'none'}
                x={x - 4 * px}
                y={y - 4 * px}
                width={8 * px}
                height={8 * px}
                fill="var(--structure-width)"
                stroke="var(--structure-shade)"
                vectorEffect="non-scaling-stroke"
                onPointerDown={(e) => onGrab({ type: 'width', node: at, slack }, e)}
              />
            );
          }),
      )}
      {move && (
        <g
          data-handle="move"
          transform={`translate(${move[0]} ${move[1]}) scale(${px})`}
          pointerEvents="all"
          cursor="move"
          color="var(--structure-line)"
          onPointerDown={(e) => {
            const from = projection.fromScreen(...pointerOnSvg(e), middle);
            if (from) onGrab({ type: 'arm', from }, e);
          }}
        >
          <title>Move the whole arm</title>
          <circle
            r={MOVE_HANDLE_RADIUS_PX}
            fill="var(--structure-point)"
            stroke="var(--structure-line)"
          />
          <g transform="translate(-7 -7)">
            <ArmMoveIcon size={14} />
          </g>
        </g>
      )}
      {curve.nodes.map((n, i) => {
        const at = projection.toScreen(n.angle, n.radius);
        if (!at) return null;
        return (
          <circle
            key={i}
            data-handle={`node-${i}`}
            data-point={i}
            data-curve-id={curve.id}
            onPointerEnter={() => setOver(i)}
            onPointerLeave={() => setOver(null)}
            cx={at[0]}
            cy={at[1]}
            r={(held === i ? 7 : over === i ? 6.5 : 5) * px}
            fill={held === i ? 'var(--structure-line)' : 'var(--structure-point)'}
            stroke="var(--structure-line)"
            vectorEffect="non-scaling-stroke"
            pointerEvents="all"
            onPointerDown={(e) => onGrab({ type: 'node', node: i }, e)}
          />
        );
      })}
    </TurnCopies>
  );
}

export default PointHandles;
