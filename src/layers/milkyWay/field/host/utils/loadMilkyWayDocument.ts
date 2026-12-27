import { milkyWayPresetUrl } from '../../../../../utils/url/milkyWayPresetUrl';
import { parseGalaxyDocument } from '../../../document/utils/parseGalaxyDocument';
import type { GalaxyDocument } from '../../../document/@types/GalaxyDocument';

/** Dev only: the galaxy document named by `?milkyWayPreset=<url>`, or null for the shipped galaxy. */
export async function loadMilkyWayDocument(): Promise<GalaxyDocument | null> {
  const url = milkyWayPresetUrl();
  if (!url) return null;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseGalaxyDocument(await response.text());
  } catch (error) {
    console.warn(`milkyWayPreset: ${url} not loaded, drawing the shipped Milky Way.`, error);
    return null;
  }
}
