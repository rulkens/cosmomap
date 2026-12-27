import { useMemo, type ReactNode } from 'react';
import ChevronLeftIcon from '../../../../../../packages/shared/src/components/icons/ChevronLeftIcon/ChevronLeftIcon';
import CloseIcon from '../../../../../../src/components/icons/CloseIcon/CloseIcon';
import StructureDrawing from '../../../../../../src/components/galaxy/StructureDrawing/StructureDrawing';
import type { StructureDrawing as Drawing } from '../../../../../../src/@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../../../src/@types/galaxy/edit/StructureEditing';
import type { GalaxyArmCurve } from '../../../../../../src/@types/galaxy/GalaxyArmCurve';
import type { DiscMark } from '../../../../../../src/@types/galaxy/edit/DiscMark';
import type { ProposedShape } from '../../../../@types/discFinder/ProposedShape';
import type { DiscGeometry } from '../../../../@types/trace/DiscGeometry';
import type { PanelFrame } from '../../../../@types/trace/PanelFrame';
import type { DiscAlignment } from '../../../../@types/trace/DiscAlignment';
import type { TraceImages } from '../../../../@types/trace/TraceImages';
import type { TraceViewSettings } from '../../../../@types/trace/TraceViewSettings';
import { useStableCallback } from '../../hooks/useStableCallback';
import { useTraceLayers } from '../../hooks/useTraceLayers';
import type { createTraceDrag } from '../../utils/createTraceDrag';
import { discBounds } from '../../utils/discBounds';
import { faceOnFrame } from '../../utils/faceOnFrame';
import { skyFrame } from '../../utils/skyFrame';
import { unwrappedFrame } from '../../utils/unwrappedFrame';
import TraceCursor from '../TraceCursor/TraceCursor';
import TraceProposalShape from '../TraceProposalShape/TraceProposalShape';
import TracePanel from '../TracePanel/TracePanel';
import styles from './TracePanels.module.css';
import { POLAR_HOME } from './data/polarHome.constant';
import { POLAR_HEIGHT } from './data/polarHeight.constant';
import Button from '../../../../../../packages/shared/src/components/common/Button/Button';

export type TracePanelsProps = {
  readonly images: TraceImages;
  readonly disc: DiscGeometry;
  readonly alignment: DiscAlignment;
  readonly view: TraceViewSettings;
  readonly drawing: Drawing;
  readonly ghosts: readonly GalaxyArmCurve[];
  readonly proposed: readonly ProposedShape[];
  readonly drag: ReturnType<typeof createTraceDrag>;
  readonly editing: StructureEditing;
  readonly hidden: boolean;
  readonly onWidthScroll: (curve: string, node: number, factor: number) => void;
  readonly resetKey: string;
  readonly onTogglePolar: () => void;
  readonly onHover: (id: string | null) => void;
  readonly onPick: (id: string) => void;
  readonly onClickAt: (at: DiscMark, on: string | null) => void;
};

/** The photo (or its face-on view) and, unless switched off, the same galaxy's polar view. */
function TracePanels(props: TracePanelsProps): ReactNode {
  const { images, disc, view, editing } = props;
  const { alignment } = props;
  const left = useMemo(
    () =>
      view.faceOn
        ? faceOnFrame(1000, 1.25)
        : skyFrame(disc, alignment, images.width, images.height),
    [images, disc, alignment, view.faceOn],
  );
  const right = useMemo(() => unwrappedFrame(1000, POLAR_HEIGHT, view.seamDeg), [view.seamDeg]);
  const leftLayers = useTraceLayers(left, images, disc, alignment, view, !view.faceOn);
  const rightLayers = useTraceLayers(
    view.polar ? right : null,
    images,
    disc,
    alignment,
    view,
    false,
  );
  const leftHome = useMemo(() => discBounds(left), [left]);

  const pickCurve = useStableCallback((id: string, e: React.PointerEvent): void => {
    // While drawing, a click on a curve is a point of the new one.
    if (editing.tool === 'draw') return;
    e.stopPropagation();
    props.onPick(id);
  });

  const { tool, pick } = editing;
  const held = props.drawing.arms.find((c) => pick?.type === 'curve' && c.id === pick.id);
  const takesPoints = !props.hidden && view.curves && (tool === 'select' || tool === 'move');
  const line = takesPoints && held ? held.nodes : null;

  const panel = (
    name: 'sky' | 'polar',
    title: string,
    frame: PanelFrame,
    layers: typeof leftLayers,
    home: typeof leftHome,
    button: ReactNode,
  ) => (
    <TracePanel
      name={name}
      title={title}
      button={button}
      frame={frame}
      home={home}
      photoUrl={layers.photo}
      dustUrl={layers.dust}
      dustOpacity={view.coverage && !view.dust ? 1 : view.dustOpacity}
      wipe={view.wipe}
      resetKey={`${props.resetKey}-${frame.width}`}
      drag={props.drag}
      onClickAt={props.onClickAt}
      line={line}
      hidden={props.hidden}
      onWidthScroll={props.onWidthScroll}
    >
      {(px) => (
        <StructureDrawing
          drawing={props.drawing}
          ghosts={props.ghosts}
          editing={editing}
          projection={frame}
          px={px}
          layers={view}
          under={props.proposed.map((shape) => (
            <TraceProposalShape key={shape.which} {...shape} frame={frame} px={px} />
          ))}
          onHover={props.onHover}
          onPick={pickCurve}
          onGrab={props.drag.grab}
        >
          <TraceCursor store={props.drag.cursor} frame={frame} px={px} />
        </StructureDrawing>
      )}
    </TracePanel>
  );

  return (
    <>
      {panel(
        'sky',
        view.faceOn ? 'Face-on' : 'Source image',
        left,
        leftLayers,
        leftHome,
        !view.polar && (
          <Button
            className={styles.paneButton}
            title="Show polar view (e)"
            onClick={props.onTogglePolar}
          >
            <ChevronLeftIcon size={14} /> Polar view
          </Button>
        ),
      )}
      {view.polar &&
        panel(
          'polar',
          'Polar view',
          right,
          rightLayers,
          POLAR_HOME,
          <Button
            className={styles.paneButton}
            title="Hide polar view (e)"
            aria-label="Hide polar view"
            onClick={props.onTogglePolar}
          >
            <CloseIcon size={14} />
          </Button>,
        )}
    </>
  );
}

export default TracePanels;
