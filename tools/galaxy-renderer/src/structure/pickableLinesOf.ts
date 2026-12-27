import type { DiscMark } from '../../../galaxy-editor/@types/DiscMark';
import type { DiscProjection } from '../../../galaxy-editor/@types/DiscProjection';
import type { StructureDrawing } from '../../../galaxy-editor/@types/StructureDrawing';
import { centrePartName } from '../../../galaxy-editor/curves/centrePartName';
import { bandOutline } from '../../../../src/utils/galaxy/structure/curves/nodes/bandOutline';
import { sampleCurve } from '../../../../src/utils/galaxy/structure/curves/nodes/sampleCurve';
import { ellipsePoint } from '../../../galaxy-editor/curves/ellipsePoint';
import type { PickableLine } from '../../@types/structure/PickableLine';

const OUTLINE_STEPS = 96;

/** Every curve with its band's edge (the round caps past the end points are arm), and outline. */
export function pickableLinesOf(
  drawing: StructureDrawing,
  projection: DiscProjection,
): PickableLine[] {
  const place = (marks: readonly DiscMark[]) =>
    marks.map(({ angle, radius }) => projection.toScreen(angle, radius));
  const curves = drawing.arms.flatMap(({ id, nodes }) => {
    const pick = { type: 'curve', id, node: null } as const;
    const track = sampleCurve(nodes);
    const edge = bandOutline(track);
    return [
      { pick, points: place(track) },
      { pick, points: place([...edge, edge[0]!]) },
    ];
  });
  const outlines = drawing.centre.map((outline) => ({
    pick: { type: 'outline', part: centrePartName(drawing.centre, outline) } as const,
    points: place(
      Array.from({ length: OUTLINE_STEPS + 1 }, (_, i) => ellipsePoint(outline, i / OUTLINE_STEPS)),
    ),
  }));
  return [...curves, ...outlines];
}
