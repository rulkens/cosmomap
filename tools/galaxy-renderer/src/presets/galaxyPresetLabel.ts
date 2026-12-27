import { famousGalaxyOfStem } from './famousGalaxyOfStem';
import { galaxyNameKey } from './galaxyNameKey';

/**
 * A preset's display name from its file name, so listing never reads the files: the famous-galaxy
 * seed's first two names (what the files themselves carry), else the catalogue number or the words.
 */
export function galaxyPresetLabel(fileName: string): string {
  const dustOnly = fileName.endsWith('-dust-only.json');
  const stem = fileName.replace(/(-dust-only)?\.json$/, '');
  const entry = famousGalaxyOfStem(stem);
  const name = entry
    ? entry.names.slice(0, 2).join(' · ')
    : !/\d/.test(stem)
      ? stem
          .split('-')
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ')
      : galaxyNameKey(stem)
          .toUpperCase()
          .replace(/^([A-Z]+)/, '$1 ');
  return dustOnly ? `${name} (dust only)` : name;
}
