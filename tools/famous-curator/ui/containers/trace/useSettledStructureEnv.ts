import { useMemo } from 'react';
import { shallowEqual } from 'react-redux';
import type { StructureEnv } from '../../../../../src/@types/galaxy/edit/StructureEnv';
import { selectSettledDoc } from '../../state/document/selectSettledDoc';
import { drawingOfDoc } from '../../state/document/drawingOfDoc';
import { useTraceSelector } from '../../store/hooks';
import { CURATOR_STRUCTURE_RULES } from '../../trace/data/curatorStructureRules.constant';

/**
 * What the strip and the status line read: nothing of it changes on a drag or a hover, so
 * neither renders them. A click reads the store afresh.
 */
export function useSettledStructureEnv(): StructureEnv {
  const doc = useTraceSelector(selectSettledDoc);
  const base = useTraceSelector((s) => s.document.base);
  const editing = useTraceSelector((s) => {
    const { pick, tool, draft, draftParent } = s.selection;
    return { pick, tool, draft, draftParent };
  }, shallowEqual);
  const hidden = useTraceSelector((s) => s.view.hidden);
  // A stroke in hand has already pushed the document it started from.
  const canUndo = useTraceSelector(
    ({ document }) => document.history.past.length > (document.stroke === null ? 0 : 1),
  );
  const canRedo = useTraceSelector((s) => s.document.history.future.length > 0);
  return useMemo(
    () => ({
      drawing: drawingOfDoc(doc, base),
      editing: { ...editing, hover: null, scrolled: null },
      canUndo,
      canRedo,
      hidden,
      // Stands for "the pointer has been somewhere": a click takes its real place.
      cursor: { angle: 0, radius: 0 },
      projection: null,
      rules: CURATOR_STRUCTURE_RULES,
    }),
    [doc, base, editing, canUndo, canRedo, hidden],
  );
}
