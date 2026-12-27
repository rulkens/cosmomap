import type { GalaxyPresetEntry } from '../../@types/data/GalaxyPresetEntry';

/** The listed galaxy a document's URL means, under whichever of its file names. */
export function galaxyPresetOfUrl(
  url: string,
  presets: readonly GalaxyPresetEntry[],
): GalaxyPresetEntry | undefined {
  return presets.find(({ id, aliases }) =>
    [id, ...aliases].some((file) => url.endsWith(`/documents/${file}`)),
  );
}
