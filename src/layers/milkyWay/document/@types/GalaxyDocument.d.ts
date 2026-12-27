import type { Galaxy } from '../../@types/galaxy/Galaxy';
import type { GalaxyDocumentView } from './GalaxyDocumentView';
import type { GalaxyLook } from './look/GalaxyLook';

/** The one file that holds a galaxy and how to draw it. */
export type GalaxyDocument = {
  readonly version: 6;
  readonly galaxy: Galaxy;
  readonly look: GalaxyLook;
  readonly view?: GalaxyDocumentView;
};
