import { type ReactNode, memo } from 'react';
import StructureToolbar from '../../../../../src/components/galaxy/StructureToolbar/StructureToolbar';
import type { StructureAction } from '../../../../../src/@types/galaxy/edit/StructureAction';
import { selectDrawing } from '../../state/view/selectDrawing';
import { useTraceSelector } from '../../store/hooks';
import { useSettledStructureEnv } from './useSettledStructureEnv';

export type TraceToolStripContainerProps = {
  readonly onAction: (action: StructureAction) => void;
};

function TraceToolStripContainer({ onAction }: TraceToolStripContainerProps): ReactNode {
  const env = useSettledStructureEnv();
  const ready = useTraceSelector((s) => s.subject.subject !== null && !selectDrawing(s));
  return <StructureToolbar env={env} ready={ready} tipSide="right" onAction={onAction} />;
}

export default memo(TraceToolStripContainer);
