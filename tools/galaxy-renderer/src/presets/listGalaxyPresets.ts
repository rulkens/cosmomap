import type { GalaxyPresetEntry } from '../../@types/data/GalaxyPresetEntry';
import { famousGalaxyOfStem } from './famousGalaxyOfStem';
import { galaxyPresetLabel } from './galaxyPresetLabel';

/**
 * Picker order from a glob of the documents folder: by name, numbers in natural order. A galaxy
 * filed twice (under its famous-seed id and its catalogue number) is listed once, as the latter:
 * that one is measured, the other only a photo rebuild.
 */
export function listGalaxyPresets(
  files: Readonly<Record<string, () => Promise<string>>>,
): GalaxyPresetEntry[] {
  const byGalaxy = new Map<string, { id: string; famous: boolean; url: () => Promise<string> }[]>();
  for (const [path, url] of Object.entries(files)) {
    const id = path.slice(path.lastIndexOf('/') + 1);
    const stem = id.replace(/(-dust-only)?\.json$/, '');
    const entry = famousGalaxyOfStem(stem);
    const galaxy = id.replace(stem, entry?.id ?? stem);
    const found = byGalaxy.get(galaxy) ?? [];
    byGalaxy.set(galaxy, [...found, { id, famous: stem === entry?.id, url }]);
  }
  return [...byGalaxy.values()]
    .map((filed): GalaxyPresetEntry => {
      const [kept, ...rest] = [...filed].sort((a, b) => Number(a.famous) - Number(b.famous));
      const { id, url } = kept!;
      return { id, label: galaxyPresetLabel(id), aliases: rest.map((other) => other.id), url };
    })
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
}
