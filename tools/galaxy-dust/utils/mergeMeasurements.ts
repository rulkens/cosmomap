import type { GalaxyMeasurement } from '../@types/GalaxyMeasurement';
import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';

const RANK = { edited: 4, measured: 3, published: 2, typical: 1, invented: 0 } as const;

/**
 * Where one value trusts a source differently. Our fit of a bar runs up to three times too long,
 * S4G's published half-lengths agree with the owner's outlines. `youngLight.json` places the young
 * light with HST, so what it states replaces the ground picture's and the predicted line light.
 */
const rankOf = (name: string, kind: keyof typeof RANK, file: string): number =>
  (name === 'bar.length' && kind === 'published') ||
  (file === 'youngLight.json' && kind === 'measured')
    ? (RANK.measured + RANK.edited) / 2
    : RANK[kind];

/**
 * One measurement per name from the files of a galaxy, keyed by file name: the better kind of
 * source wins, the owner's edit over a measurement. Two of one kind stop the assembly.
 */
export function mergeMeasurements(
  files: Readonly<Record<string, GalaxyMeasurements>>,
): ReadonlyMap<string, GalaxyMeasurement> {
  const kept = new Map<string, GalaxyMeasurement & { readonly file: string }>();
  const clashes = new Map<string, string>();
  for (const [file, measurements] of Object.entries(files)) {
    for (const [name, measurement] of Object.entries(measurements)) {
      const held = kept.get(name);
      const better = held
        ? rankOf(name, measurement.source.kind, file) - rankOf(name, held.source.kind, held.file)
        : 1;
      if (better > 0) {
        kept.set(name, { ...measurement, file });
        clashes.delete(name);
      } else if (better === 0) {
        clashes.set(
          name,
          `${name}: ${measurement.source.kind} twice, in ${held!.file} and ${file}`,
        );
      }
    }
  }
  if (clashes.size > 0) throw new Error([...clashes.values()].join('; '));
  return kept;
}
