import { milkyWayPresetUrl } from '../../../../../utils/url/milkyWayPresetUrl';
import type { GalaxyDocument } from '../../../document/@types/GalaxyDocument';

/** Dev only: the galaxy document named by `?milkyWayPreset=<url>`, or null for the shipped galaxy. */
export async function loadMilkyWayDocument(): Promise<GalaxyDocument | null> {
  const url = milkyWayPresetUrl();
  if (!url) return null;
  try {
    // The reader and its value checks load only with a document.
    const { fetchGalaxyDocument } = await import('../../../document/utils/fetchGalaxyDocument');
    return (await fetchGalaxyDocument(url)).document;
  } catch (error) {
    console.warn(`milkyWayPreset: ${url} not loaded, drawing the shipped Milky Way.`, error);
    return null;
  }
}
