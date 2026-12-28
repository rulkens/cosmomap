import type { GalaxyEngineHandle } from '../../@types/engine/GalaxyEngineHandle';
import type { GalaxyLook } from '../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import { parseGalaxyDocument } from '../../../../src/layers/milkyWay/document/utils/parseGalaxyDocument';
import { openViewLink } from '../../src/link/openViewLink';
import { createGalaxyStore } from '../../src/state/createStore';
import { openGalaxyDocument } from '../../src/state/document/openGalaxyDocument';

/**
 * Hands the engine the document Map draws: `json`'s, with the maps file it names in `packed`, else
 * the galaxy a bare workbench address opens. Map draws nothing without one, whatever loose settings
 * it has. Returns its look.
 */
export async function handBenchDocument(
  engine: Pick<GalaxyEngineHandle, 'setDocument'>,
  json: string | null,
  packed: Uint8Array | null = null,
): Promise<GalaxyLook> {
  const store = createGalaxyStore();
  if (json === null) await openViewLink('', store);
  else openGalaxyDocument(await parseGalaxyDocument(json, packed), store.dispatch);
  const { galaxy, look } = store.getState().document;
  engine.setDocument(galaxy!.now, look);
  return look;
}
