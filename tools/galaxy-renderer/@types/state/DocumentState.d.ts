import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyLook } from '../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import type { History } from '../../../../src/@types/history/History';

/** The open galaxy with its undo, and how it is drawn. `look.model` holds with no galaxy open. */
export type DocumentState = {
  readonly galaxy: History<Galaxy> | null;
  readonly look: GalaxyLook;
};
