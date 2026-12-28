import type { GalaxyDocument } from '../@types/GalaxyDocument';
import { galaxyMapsFileNameOf } from './maps/galaxyMapsFileNameOf';
import { parseGalaxyDocument } from './parseGalaxyDocument';

async function read(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: status ${response.status}`);
  return response;
}

/** The document at `url` with its maps file from beside it; `text` is the JSON as it was read. */
export async function fetchGalaxyDocument(
  url: string,
): Promise<{ document: GalaxyDocument; text: string }> {
  const text = await (await read(url)).text();
  const name = galaxyMapsFileNameOf(text);
  const packed =
    name === null
      ? null
      : new Uint8Array(await (await read(url.replace(/[^/]*$/, name))).arrayBuffer());
  return { document: await parseGalaxyDocument(text, packed), text };
}
