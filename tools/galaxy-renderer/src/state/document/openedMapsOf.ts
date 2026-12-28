import { galaxyMapsFileNameOf } from '../../../../../src/layers/milkyWay/document/utils/maps/galaxyMapsFileNameOf';
import { GALAXY_MAPS_FILES } from '../../data/galaxyMapsFiles';

/**
 * The maps a document opened from disk names, or null for none: the file of that name among those
 * `picked` with it, else among this checkout's documents.
 */
export async function openedMapsOf(
  json: string,
  picked: readonly File[],
): Promise<Uint8Array | null> {
  const name = galaxyMapsFileNameOf(json);
  if (name === null) return null;
  const chosen = picked.find((file) => file.name === name);
  if (chosen) return new Uint8Array(await chosen.arrayBuffer());
  const listed = Object.entries(GALAXY_MAPS_FILES).find(([path]) => path.endsWith(`/${name}`));
  const response = listed && (await fetch(await listed[1]()));
  if (!response?.ok) throw new Error(`needs ${name}: choose it together with the .json`);
  return new Uint8Array(await response.arrayBuffer());
}
