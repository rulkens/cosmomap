import type { DiscMark } from '../../../../src/@types/galaxy/edit/DiscMark';
import type { DiscProjection } from '../../../../src/@types/galaxy/edit/DiscProjection';
import type { StructureDrawing } from '../../../../src/@types/galaxy/edit/StructureDrawing';
import { centrePartName } from '../../../../src/utils/galaxy/structure/centrePartName';
import { bandOutline } from '../../../../src/utils/galaxy/structure/curves/nodes/bandOutline';
import { sampleCurve } from '../../../../src/utils/galaxy/structure/curves/nodes/sampleCurve';
import { ellipsePoint } from '../../../../src/utils/galaxy/structure/ellipsePoint';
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
