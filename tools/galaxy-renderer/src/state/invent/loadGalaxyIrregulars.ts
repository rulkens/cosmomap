import type { GalaxyLightGuide } from '../../../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import libraryUrl from '../../data/galaxyIrregulars.bin?url';

let library: Promise<GalaxyLightGuide[]> | null = null;

async function fetchLibrary(): Promise<GalaxyLightGuide[]> {
  const response = await fetch(libraryUrl);
  if (!response.ok) throw new Error(`galaxy irregular library: HTTP ${response.status}`);
  const unpacked = response.body!.pipeThrough(new DecompressionStream('gzip'));
  const packed = (await new Response(unpacked).json()) as { irregulars: GalaxyLightGuide[] };
  return packed.irregulars;
}

/**
 * The irregular library, fetched the first time an irregular or a spiral is invented and shared
 * after. The file is gzip under a `.bin` name so no server unpacks it on the way.
 */
export function loadGalaxyIrregulars(): Promise<GalaxyLightGuide[]> {
  // A failure is not kept: the next call fetches again.
  library ??= fetchLibrary().catch((error: unknown) => {
    library = null;
    throw error;
  });
  return library;
}
