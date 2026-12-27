import { useCallback, useMemo, type ReactNode, memo } from 'react';
import type { DiscMark } from '../../../../galaxy-editor/@types/DiscMark';
import type { ProposedShape } from '../../../@types/discFinder/ProposedShape';
import type { TraceImages } from '../../../@types/trace/TraceImages';
import { selectCentre } from '../../state/document/selectCentre';
import { selectCurves } from '../../state/document/selectCurves';
import { selectDisc } from '../../state/document/selectDisc';
import { hoverChanged } from '../../state/selection/selectionSlice';
import { structureCommanded } from '../../state/structure/structureCommanded';
import { settingsChanged } from '../../state/view/viewSlice';
import { useTraceDispatch, useTraceSelector, useTraceStore } from '../../store/hooks';
import TracePanels from '../../trace/components/TracePanels/TracePanels';
import type { createTraceDrag } from '../../trace/utils/createTraceDrag';
import { NO_CURVES } from './data/noCurves.constant';

export type TracePanelsContainerProps = {
  readonly images: TraceImages;
  readonly drag: ReturnType<typeof createTraceDrag>;
  readonly proposed: readonly ProposedShape[];
};

function TracePanelsContainer({ images, drag, proposed }: TracePanelsContainerProps): ReactNode {
  const dispatch = useTraceDispatch();
  const store = useTraceStore();
  // The disc drawing stands in for the panels while there is no disc.
  const disc = useTraceSelector(selectDisc)!;
  const alignment = useTraceSelector((s) => s.document.history.now.alignment);
  const view = useTraceSelector((s) => s.view.settings);
  const hidden = useTraceSelector((s) => s.view.hidden);
  const curves = useTraceSelector(selectCurves);
  const ghosts = useTraceSelector((s) =>
    s.view.settings.auto && s.document.history.now.arms ? s.document.base.traceCurves : NO_CURVES,
  );
  const centre = useTraceSelector(selectCentre);
  const drawing = useMemo(() => ({ arms: curves, centre }), [curves, centre]);
  const editing = useTraceSelector((s) => s.selection);
  const resetKey = useTraceSelector((s) => `${s.list.activeId}-${s.view.zoomReset}`);

  const scrollWidth = useCallback(
    (curve: string, node: number, factor: number): void => {
      // A scroll begun before Tab is still on its point.
      if (!store.getState().view.hidden) drag.scrollWidth(curve, node, factor);
    },
    [store, drag],
  );
  const clickAt = useCallback(
    (at: DiscMark, on: string | null): void => {
      const { selection, view } = store.getState();
      if (selection.tool === 'draw' && !view.hidden) {
        dispatch(structureCommanded({ command: { type: 'draftPoint', at, on } }));
      }
    },
    [store, dispatch],
  );
  const togglePolar = useCallback(
    () => void dispatch(settingsChanged({ polar: !store.getState().view.settings.polar })),
    [store, dispatch],
  );
  const hover = useCallback((id: string | null) => void dispatch(hoverChanged(id)), [dispatch]);
  const pick = useCallback(
    (id: string) =>
      void dispatch(
        structureCommanded({ command: { type: 'press', pick: { type: 'curve', id, node: null } } }),
      ),
    [dispatch],
  );

  return (
    <TracePanels
      images={images}
      disc={disc}
      alignment={alignment}
      view={view}
      drawing={drawing}
      ghosts={ghosts}
      proposed={proposed}
      drag={drag}
      editing={editing}
      onWidthScroll={scrollWidth}
      hidden={hidden}
      resetKey={resetKey}
      onTogglePolar={togglePolar}
      onHover={hover}
      onPick={pick}
      onClickAt={clickAt}
    />
  );
}

export default memo(TracePanelsContainer);
