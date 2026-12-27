import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';

/**
 * A bulge or bar the fit gave no light is a part nothing measured: its zeros are left out of
 * `centre.json`, so a published or typical size stands instead.
 */
export function withoutEmptyParts(
  files: Readonly<Record<string, GalaxyMeasurements>>,
): Readonly<Record<string, GalaxyMeasurements>> {
  const centre = files['centre.json'];
  if (!centre) return files;
  const empty = (['bulge', 'bar'] as const).filter((part) => centre[`${part}.light`]?.value === 0);
  const kept = Object.entries(centre).filter(
    ([name]) => !empty.some((part) => name.startsWith(`${part}.`)),
  );
  return { ...files, 'centre.json': Object.fromEntries(kept) };
}
