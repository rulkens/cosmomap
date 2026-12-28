import type { StructureMarkerBatch } from './StructureMarkerBatch';
import type { StructureMarkerRenderer } from './StructureMarkerRenderer';
import type { StructureShowKey } from './StructureShowKey';
import type { FrameContentPlanner } from '../../../../@types/engine/frame/FrameContentPlanner';
import type { StructureMarkerDescriptor } from './StructureMarkerDescriptor';

/**
 * what the two structure-marker passes (cosmic and
 * Milky Way scale) vary on: pass name, which show key's visibility bands gate it,
 * the renderer it drives, and the planner whose list it reads.
 */
export type StructureMarkersPassSpec = {
  readonly name: string;
  readonly fade: StructureShowKey;
  readonly renderer: StructureMarkerRenderer;
  /** What the renderer last packed: its draw writes it, its pick reads it. */
  readonly batch: StructureMarkerBatch;
  /** A read key only: results are filed by planner name, so a fresh
   * `structureMarkersPlanner(runtime)` reads what `createLayers` registered. */
  readonly planner: FrameContentPlanner<readonly StructureMarkerDescriptor[]>;
};
