import type { Galaxy } from '../../@types/galaxy/Galaxy';
import type { GalaxyDocumentView } from './GalaxyDocumentView';
import type { GalaxyLook } from './look/GalaxyLook';

/** A galaxy and how to draw it: a JSON file, and beside it the maps file it names. */
export type GalaxyDocument = {
  readonly version: 7;
  readonly galaxy: Galaxy;
  readonly look: GalaxyLook;
  readonly view?: GalaxyDocumentView;
};
