import type { DiscMark } from '../../@types/DiscMark';
import type { DiscProjection } from '../../@types/DiscProjection';
import { curveFromPoints } from '../../curves/curveFromPoints';
import { sampleCurve } from '../../../../src/utils/galaxy/structure/curves/nodes/sampleCurve';
import { svgPath } from '../../draw/svgPath';

export type DraftCurveProps = {
  readonly draft: readonly DiscMark[];
  readonly projection: DiscProjection;
  readonly px: number;
};

/** The curve being drawn: the points clicked so far and the line they make. */
function DraftCurve({ draft, projection, px }: DraftCurveProps) {
  if (draft.length === 0) return null;
  const place = (n: DiscMark) => projection.toScreen(n.angle, n.radius);
  return (
    <g pointerEvents="none">
      <path
        d={svgPath(sampleCurve(curveFromPoints(draft, 'draft').nodes).map(place))}
        fill="none"
        stroke="var(--structure-line)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      {draft.map((mark, i) => {
        const at = place(mark);
        return (
          at && <circle key={i} cx={at[0]} cy={at[1]} r={4 * px} fill="var(--structure-line)" />
        );
      })}
    </g>
  );
}

export default DraftCurve;
