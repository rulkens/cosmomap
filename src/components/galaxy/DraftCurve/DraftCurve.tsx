/** The curve being drawn: the points clicked so far and the line they make. */
import type { DiscMark } from '../../../@types/galaxy/edit/DiscMark';
import type { DiscProjection } from '../../../@types/galaxy/edit/DiscProjection';
import { curveFromPoints } from '../../../utils/galaxy/structure/curves/curveFromPoints';
import { sampleCurve } from '../../../utils/galaxy/structure/curves/nodes/sampleCurve';
import { svgPath } from '../../../utils/galaxy/structure/draw/svgPath';

export type DraftCurveProps = {
  readonly draft: readonly DiscMark[];
  readonly projection: DiscProjection;
  readonly px: number;
};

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
