import { useCallback, type ReactNode, memo } from 'react';
import PickedCurve from '../../../../galaxy-editor/components/PickedCurve/PickedCurve';
import { centreParts } from '../../../../../src/utils/galaxy/structure/centreParts';
import { meanWidth } from '../../../../galaxy-editor/curves/meanWidth';
import { strokeEnded } from '../../state/document/documentSlice';
import { selectCentre } from '../../state/document/selectCentre';
import { selectCurves } from '../../state/document/selectCurves';
import { selectSettledCurves } from '../../state/document/selectSettledCurves';
import { structureCommanded } from '../../state/structure/structureCommanded';
import { useTraceDispatch, useTraceSelector, useTraceStore } from '../../store/hooks';
import styles from './TraceSelectedContainer.module.css';

function TraceSelectedContainer(): ReactNode {
  const dispatch = useTraceDispatch();
  const store = useTraceStore();
  const curves = useTraceSelector(selectSettledCurves);
  const id = useTraceSelector((s) =>
    s.selection.pick?.type === 'curve' ? s.selection.pick.id : null,
  );
  const held = curves.find((c) => c.id === id);
  // The width slider's own stroke is the one the panel follows.
  const widened = useTraceSelector((s) =>
    s.document.stroke === 'width'
      ? selectCurves(s).find(
          (c) => s.selection.pick?.type === 'curve' && c.id === s.selection.pick.id,
        )
      : undefined,
  );
  const outline = useTraceSelector((s) => {
    const part = s.selection.pick?.type === 'outline' ? s.selection.pick.part : null;
    return part && centreParts(selectCentre(s))[part] ? part : null;
  });
  const setWidth = useCallback(
    (width: number): void => {
      if (store.getState().view.hidden) return;
      dispatch(structureCommanded({ command: { type: 'setMeanWidth', width }, step: 'width' }));
    },
    [store, dispatch],
  );
  const endWidth = useCallback(() => void dispatch(strokeEnded()), [dispatch]);
  const widthOf = widened ?? held;

  return (
    <fieldset className={styles.root}>
      <legend>{outline ? `Selected ${outline}` : 'Selected arm'}</legend>
      <PickedCurve
        width={widthOf ? meanWidth(widthOf) : null}
        onWidth={setWidth}
        onWidthEnd={endWidth}
      />
    </fieldset>
  );
}

export default memo(TraceSelectedContainer);
