import { useCallback, type ReactNode, memo } from 'react';
import type { TraceViewSettings } from '../../../@types/trace/TraceViewSettings';
import { settingsChanged } from '../../state/view/viewSlice';
import { useTraceDispatch, useTraceSelector } from '../../store/hooks';
import TraceViewSection from '../../trace/components/TraceViewSection/TraceViewSection';

export type TraceViewSectionContainerProps = {
  readonly hasDust: boolean;
};

function TraceViewSectionContainer({ hasDust }: TraceViewSectionContainerProps): ReactNode {
  const dispatch = useTraceDispatch();
  const view = useTraceSelector((s) => s.view.settings);
  const hasTrace = useTraceSelector((s) => s.document.base.traceCurves.length > 0);
  const change = useCallback(
    (patch: Partial<TraceViewSettings>) => void dispatch(settingsChanged(patch)),
    [dispatch],
  );
  return <TraceViewSection view={view} hasDust={hasDust} hasTrace={hasTrace} onView={change} />;
}

export default memo(TraceViewSectionContainer);
