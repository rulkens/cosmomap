import type { StructureDrawing } from '../../../galaxy-editor/@types/StructureDrawing';
import type { StructureEditing } from '../../../galaxy-editor/@types/StructureEditing';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';

/** The structure mode's own state, which the picture and the panel both read; none of it is saved. */
export type StructureState = {
  readonly editing: StructureEditing;
  /** The galaxy a drag in hand started from, which the toolbar and the panel hold meanwhile. */
  readonly strokeFrom: Galaxy | null;
  /** The outlines as a held handle shapes them: a round bulge cannot store what is dragged. */
  readonly heldCentre: StructureDrawing['centre'] | null;
  /** The disc is too near edge-on to read a place on it. */
  readonly tilted: boolean;
};
