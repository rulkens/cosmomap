import type { GalaxyDocument } from '../@types/GalaxyDocument';

/** A preset file's text; `parseGalaxyDocument` reads it back. */
export function serializeGalaxyDocument(document: GalaxyDocument): string {
  return `${JSON.stringify(document, null, 1)}\n`;
}
