import { useCallback, type ReactNode, memo } from 'react';
import { selectSettledCurves } from '../../state/document/selectSettledCurves';
import { hoverChanged } from '../../state/selection/selectionSlice';
import { structureCommanded } from '../../state/structure/structureCommanded';
import { useTraceDispatch, useTraceSelector } from '../../store/hooks';
import StructureArmList from '../../../../galaxy-editor/components/StructureArmList/StructureArmList';
import styles from './TraceArmListContainer.module.css';

function TraceArmListContainer(): ReactNode {
  const dispatch = useTraceDispatch();
  const curves = useTraceSelector(selectSettledCurves);
  const selected = useTraceSelector((s) =>
    s.selection.pick?.type === 'curve' ? s.selection.pick.id : null,
  );
  const hover = useTraceSelector((s) => s.selection.hover);
  const pick = useCallback(
    (id: string) =>
      void dispatch(
        structureCommanded({ command: { type: 'press', pick: { type: 'curve', id, node: null } } }),
      ),
    [dispatch],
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
