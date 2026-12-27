import { memo, useMemo, type PointerEvent } from 'react';
import type { DiscProjection } from '../../../@types/galaxy/edit/DiscProjection';
import type { GalaxyArmCurve } from '../../../@types/galaxy/GalaxyArmCurve';
import { nearestOnCurve } from '../../../utils/galaxy/structure/curves/nearestOnCurve';
import { sampleCurve } from '../../../utils/galaxy/structure/curves/nodes/sampleCurve';
import { curveOutline } from '../../../utils/galaxy/structure/draw/curveOutline';
import TurnCopies from '../TurnCopies/TurnCopies';
import styles from './CurveShape.module.css';

export type CurveShapeProps = {
  readonly curve: GalaxyArmCurve;
  readonly parent: GalaxyArmCurve | undefined;
  readonly projection: DiscProjection;
  readonly number: number;
  readonly state: 'plain' | 'hover' | 'selected' | 'ghost';
  readonly band: boolean;
  readonly onHover: (id: string | null) => void;
  readonly onPick: (id: string, e: PointerEvent<SVGElement>) => void;
};

/** One curve of the structure: its band, its line, its ends and its number. */
function CurveShape(props: CurveShapeProps) {
  const { curve, parent, projection, state } = props;
  const { line, sure, doubt, band } = useMemo(
    () => curveOutline(sampleCurve(curve.nodes), projection),
    [curve, projection],
  );
  // Where a spur leaves its arm: the place on the arm nearest the spur's first point.
  const link = useMemo(() => {
    if (!parent) return null;
    const at = nearestOnCurve(parent.nodes, curve.nodes[0]!);
    return projection.toScreen(at.angle, at.radius);
  }, [curve, parent, projection]);
  if (state === 'ghost') {
    return (
      <TurnCopies wrap={projection.wrap}>
        <path
          d={line}
          fill="none"
          stroke="var(--structure-line)"
          opacity={0.55}
          strokeWidth={1}
          strokeDasharray="3 4"
          vectorEffect="non-scaling-stroke"
          pointerEvents="none"
        />
      </TurnCopies>
    );
  }
  const colour = `var(--structure-${curve.kind === 'barLane' ? 'bar-lane' : curve.kind})`;
  const lit = state !== 'plain';
  const first = curve.nodes[0]!;
  const last = curve.nodes.at(-1)!;
  const start = projection.toScreen(first.angle, first.radius);
  const end = projection.toScreen(last.angle, last.radius);

  return (
    <TurnCopies wrap={projection.wrap}>
      <g
        data-curve={props.number}
        data-curve-id={curve.id}
        opacity={lit ? 1 : 0.45 + 0.55 * curve.significance}
        pointerEvents="visiblePainted"
        onPointerEnter={() => props.onHover(curve.id)}
        onPointerLeave={() => props.onHover(null)}
        onPointerDown={(e) => props.onPick(curve.id, e)}
      >
        {props.band && <path d={band} fill={colour} opacity={lit ? 0.3 : 0.14} stroke="none" />}
        <path
          d={line}
          fill="none"
          stroke="var(--structure-shade)"
          opacity={0.6}
          strokeWidth={lit ? 6 : 4}
          vectorEffect="non-scaling-stroke"
        />
        {/* Faint curves are dashed throughout, sure ones only where a point says unsure. */}
        {[sure, doubt].map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={state === 'selected' ? 'var(--structure-line)' : colour}
            strokeWidth={lit ? 3 : 1.8}
            strokeDasharray={i === 1 || curve.significance < 0.5 ? '7 5' : undefined}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <path
          d={line}
          fill="none"
          stroke="transparent"
          strokeWidth={10}
          vectorEffect="non-scaling-stroke"
        />
        {link && start && (
          <line
            x1={start[0]}
            y1={start[1]}
            x2={link[0]}
            y2={link[1]}
            stroke={colour}
            strokeWidth={1.5}
            strokeDasharray="2 3"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {/* Start: ring. End: filled square. */}
        {start && (
          <circle
            className={styles.start}
            cx={start[0]}
            cy={start[1]}
            fill="var(--structure-shade)"
            stroke={colour}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        )}
        {end && (
          <g transform={`translate(${end[0]} ${end[1]})`}>
            <rect className={styles.end} fill={colour} />
            {/* Spurs crowd a galaxy's centre, so theirs shows only when pointed at. */}
            {(curve.kind !== 'spur' || lit) && (
              <text
                className={styles.number}
                fill="var(--structure-line)"
                stroke="var(--structure-shade)"
                paintOrder="stroke"
              >
                {props.number + 1}
              </text>
            )}
          </g>
        )}
      </g>
    </TurnCopies>
  );
}

export default memo(CurveShape);
