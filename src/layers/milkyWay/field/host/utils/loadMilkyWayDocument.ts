import { milkyWayPresetUrl } from '../../../../../utils/url/milkyWayPresetUrl';
import { fetchGalaxyDocument } from '../../../document/utils/fetchGalaxyDocument';
import type { GalaxyDocument } from '../../../document/@types/GalaxyDocument';

/** Dev only: the galaxy document named by `?milkyWayPreset=<url>`, or null for the shipped galaxy. */
export async function loadMilkyWayDocument(): Promise<GalaxyDocument | null> {
  const url = milkyWayPresetUrl();
  if (!url) return null;
  try {
    return (await fetchGalaxyDocument(url)).document;
  } catch (error) {
    console.warn(`milkyWayPreset: ${url} not loaded, drawing the shipped Milky Way.`, error);
    return null;
  }
}
