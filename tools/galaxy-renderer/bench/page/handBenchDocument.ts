import type { GalaxyEngineHandle } from '../../@types/engine/GalaxyEngineHandle';
import type { GalaxyLook } from '../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import { openViewLink } from '../../src/link/openViewLink';
import { createGalaxyStore } from '../../src/state/createStore';
import { openGalaxyFile } from '../../src/state/document/openGalaxyFile';

/**
 * Hands the engine the document Map draws: `json`'s, else the galaxy a bare workbench address
 * opens. Map draws nothing without one, whatever loose settings it has. Returns its look.
 */
export async function handBenchDocument(
  engine: Pick<GalaxyEngineHandle, 'setDocument'>,
  json: string | null,
): Promise<GalaxyLook> {
  const store = createGalaxyStore();
  if (json === null) await openViewLink('', store);
  else {
    const error = openGalaxyFile(json, store.dispatch);
    if (error) throw new Error(`not a galaxy document: ${error}`);
  }
  const { galaxy, look } = store.getState().document;
  engine.setDocument(galaxy!.now, look);
  return look;
}
