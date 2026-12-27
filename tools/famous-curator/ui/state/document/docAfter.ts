import type { StructureDrawing } from '../../../../../src/@types/galaxy/edit/StructureDrawing';
import type { TraceDoc } from '../../../@types/trace/TraceDoc';
import type { TraceDocBase } from '../../../@types/trace/TraceDocBase';
import { drawingOfDoc } from './drawingOfDoc';

/** `doc` saying what `drawing` now shows: only a changed field is written. */
export function docAfter(doc: TraceDoc, base: TraceDocBase, drawing: StructureDrawing): TraceDoc {
  const was = drawingOfDoc(doc, base);
  let next = doc;
  if (drawing.arms !== was.arms) next = { ...next, arms: drawing.arms };
  if (drawing.centre !== was.centre) {
    // With nothing of the tracer's to deny, deleting the last outline unsays it.
    const said = drawing.centre.length > 0 || base.tracedCentre.length > 0;
    next = { ...next, centre: said ? drawing.centre : undefined };
  }
  return next;
}
