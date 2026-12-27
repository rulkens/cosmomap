import { useCallback, type ReactNode, memo } from 'react';
import { selectSettledCurves } from '../../state/document/selectSettledCurves';
import { hoverChanged } from '../../state/selection/selectionSlice';
import { useTraceDispatch, useTraceSelector, useTraceStore } from '../../store/hooks';
import { runStructureCommand } from '../../trace/utils/runStructureCommand';
import StructureArmList from '../../../../../src/components/galaxy/StructureArmList/StructureArmList';
import styles from './TraceArmListContainer.module.css';

function TraceArmListContainer(): ReactNode {
  const dispatch = useTraceDispatch();
  const curves = useTraceSelector(selectSettledCurves);
  const store = useTraceStore();
  const selected = useTraceSelector((s) =>
    s.selection.pick?.type === 'curve' ? s.selection.pick.id : null,
  );
  const hover = useTraceSelector((s) => s.selection.hover);
  const pick = useCallback(
    (id: string) =>
      runStructureCommand(store, { type: 'press', pick: { type: 'curve', id, node: null } }),
    [store],
  );
  const point = useCallback((id: string | null) => void dispatch(hoverChanged(id)), [dispatch]);
  return (
    <fieldset className={styles.root}>
      <legend>Arms {curves.filter((c) => c.kind !== 'spur').length}</legend>
      <div>
        <StructureArmList
          curves={curves}
          selected={selected}
          hover={hover}
          onSelect={pick}
          onHover={point}
        />
      </div>
    </fieldset>
  );
}

export default memo(TraceArmListContainer);
