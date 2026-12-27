import { memo, useMemo, type PointerEvent, type ReactNode } from 'react';
import type { DiscProjection } from '../../../@types/galaxy/edit/DiscProjection';
import type { StructureDrawing as Drawing } from '../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../@types/galaxy/edit/StructureEditing';
import type { StructureGrab } from '../../../@types/galaxy/edit/StructureGrab';
import type { GalaxyArmCurve } from '../../../@types/galaxy/GalaxyArmCurve';
import { centrePartName } from '../../../utils/galaxy/structure/centrePartName';
import { svgPath } from '../../../utils/galaxy/structure/draw/svgPath';
import CurveShape from '../CurveShape/CurveShape';
import DraftCurve from '../DraftCurve/DraftCurve';
import OutlineShape from '../OutlineShape/OutlineShape';
import PointHandles from '../PointHandles/PointHandles';
import TurnCopies from '../TurnCopies/TurnCopies';

export type StructureDrawingProps = {
  readonly drawing: Drawing;
  /** The lines the curves were corrected from, shown faint. */
  readonly ghosts: readonly GalaxyArmCurve[];
  readonly editing: StructureEditing;
  readonly projection: DiscProjection;
  /** Drawing units per screen pixel. */
  readonly px: number;
  readonly layers: {
    readonly curves: boolean;
    readonly bands: boolean;
    readonly ellipses: boolean;
    readonly disc: boolean;
  };
  /** Under the outlines, repeated across the turns. */
  readonly under?: ReactNode;
  readonly children?: ReactNode;
  readonly onHover: (id: string | null) => void;
  readonly onPick: (id: string, e: PointerEvent<SVGElement>) => void;
  readonly onGrab: (grab: StructureGrab, e: PointerEvent<SVGElement>) => void;
};

const ignore = (): void => {};

/**
 * The structure over one picture: disc ring, outlines, curves, the picked curve's handles and the
 * draft. The picture brings its own mapping, and its own layers as `under` and `children`.
 */
function StructureDrawing(props: StructureDrawingProps) {
  const { drawing, editing, projection, px, layers } = props;
  const { arms, centre } = drawing;
  const { pick, hover, scrolled, draft } = editing;
  const picked = pick?.type === 'curve' ? pick : null;
  const held = arms.find((c) => c.id === picked?.id);
  const disc = useMemo(
    () =>
      svgPath(
        Array.from({ length: 145 }, (_, i) => projection.toScreen((i / 144) * 2 * Math.PI, 1)),
      ),
    [projection],
  );
  return (
    <>
      {layers.disc && (
        <path
          d={disc}
          fill="none"
          stroke="var(--structure-edge)"
          strokeDasharray="8 6"
          vectorEffect="non-scaling-stroke"
          pointerEvents="none"
        />
      )}
      <TurnCopies wrap={projection.wrap}>
        {props.under}
        {layers.ellipses &&
          centre.map((outline, i) => {
            const part = centrePartName(centre, outline);
            return (
              <OutlineShape
                key={i}
                name={`outline-${i}`}
                outline={outline}
                toScreen={projection.toScreen}
                px={px}
                colour={`var(--structure-${part})`}
                shade="var(--structure-shade)"
                selected={pick?.type === 'outline' && pick.part === part}
                onGrab={(handle, e) => props.onGrab({ type: 'outline', part, handle }, e)}
              />
            );
          })}
      </TurnCopies>
      {layers.curves &&
        props.ghosts.map((curve, i) => (
          <CurveShape
            key={`ghost-${i}`}
            curve={curve}
            parent={undefined}
            projection={projection}
            number={i}
            state="ghost"
            band={false}
            onHover={ignore}
            onPick={ignore}
          />
        ))}
      {layers.curves &&
        arms.map((curve, i) => (
          <CurveShape
            key={i}
            curve={curve}
            parent={arms.find((c) => c.id === curve.parent)}
            projection={projection}
            number={i}
            state={picked?.id === curve.id ? 'selected' : hover === curve.id ? 'hover' : 'plain'}
            band={layers.bands || scrolled === curve.id}
            onHover={props.onHover}
            onPick={props.onPick}
          />
        ))}
      {/* While drawing, a press is a point of the new curve, never a hold on a point. */}
      {held && editing.tool !== 'draw' && (
        <PointHandles
          curve={held}
          node={picked!.node}
          projection={projection}
          px={px}
          onGrab={props.onGrab}
        />
      )}
      <DraftCurve draft={draft} projection={projection} px={px} />
      {props.children}
    </>
  );
}

export default memo(StructureDrawing);
