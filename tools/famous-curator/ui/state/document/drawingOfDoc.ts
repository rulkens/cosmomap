import type { StructureDrawing } from '../../../../../src/@types/galaxy/edit/StructureDrawing';
import type { TraceDoc } from '../../../@types/trace/TraceDoc';
import type { TraceDocBase } from '../../../@types/trace/TraceDocBase';

/** What the editor shows of a document: the owner's word over the tracer's. */
export function drawingOfDoc(doc: TraceDoc, base: TraceDocBase): StructureDrawing {
  return { arms: doc.arms ?? base.traceCurves, centre: doc.centre ?? base.tracedCentre };
}
