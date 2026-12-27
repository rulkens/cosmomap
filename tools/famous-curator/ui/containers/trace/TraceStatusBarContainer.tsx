import { useCallback, useMemo, type ReactNode, memo } from 'react';
import { STRUCTURE_ACTIONS } from '../../../../../src/components/galaxy/StructureToolbar/data/structureActions.constants';
import { keyHelpRows } from '../../../../../src/components/galaxy/StructureToolbar/utils/keyHelpRows';
import { statusOfEditing } from '../../../../../src/components/galaxy/StructureToolbar/utils/statusOfEditing';
import { selectDisc } from '../../state/document/selectDisc';
import { doneToggled } from '../../state/document/documentSlice';
import { selectSettledDoc } from '../../state/document/selectSettledDoc';
import { reloadRequested } from '../../state/list/listSlice';
import { retryRequested } from '../../state/save/saveSlice';
import { useTraceDispatch, useTraceSelector, useTraceStore } from '../../store/hooks';
import TraceStatusBar from '../../trace/components/TraceStatusBar/TraceStatusBar';
import { TRACE_KEY_HELP } from '../../trace/data/traceKeyHelp.constant';
import { useSettledStructureEnv } from './useSettledStructureEnv';
import { runStructureCommand } from '../../trace/utils/runStructureCommand';

function TraceStatusBarContainer(): ReactNode {
  const dispatch = useTraceDispatch();
  const store = useTraceStore();
  const env = useSettledStructureEnv();
  const save = useTraceSelector((s) =>
    s.save.failed ? 'failed' : s.save.waiting || s.save.outstanding ? 'saving' : 'saved',
  );
  const failed = useTraceSelector((s) => s.save.failed);
  const retry = useCallback(() => void dispatch(retryRequested()), [dispatch]);
  const reload = useCallback(() => void dispatch(reloadRequested()), [dispatch]);
  const done = useTraceSelector((s) => selectSettledDoc(s).done ?? false);
  const savable = useTraceSelector((s) => selectDisc(s) !== null);
  const toggleDone = useCallback(() => void dispatch(doneToggled()), [dispatch]);
  const finish = useCallback(() => runStructureCommand(store, { type: 'finishDraft' }), [store]);
  const keys = useMemo(() => [...keyHelpRows(STRUCTURE_ACTIONS, env), ...TRACE_KEY_HELP], [env]);
  return (
    <TraceStatusBar
      save={save}
      failed={failed}
      onRetry={retry}
      onReload={reload}
      done={done}
      savable={savable}
      hint={statusOfEditing(env)}
      canFinish={env.editing.draft.length > 1}
      keys={keys}
      onDone={toggleDone}
      onFinish={finish}
    />
  );
}

export default memo(TraceStatusBarContainer);
