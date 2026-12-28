import type { StructureSnapshot } from '../../../../galaxy-editor/@types/StructureSnapshot';
import type { TraceRootState } from '../../../@types/trace/TraceRootState';
import { drawingOfDoc } from '../../state/document/drawingOfDoc';

export function structureSnapshotOf({ document, selection }: TraceRootState): StructureSnapshot {
  return { drawing: drawingOfDoc(document.history.now, document.base), editing: selection };
}
